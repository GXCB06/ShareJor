const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const QRCode = require('qrcode');
// const MediaSoupService = require('./mediasoup-service'); // Temporarily disabled for testing
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// In-memory session storage (in production, use Redis/Database)
const sessions = new Map(); // sessionId -> session data
const shareCodes = new Map(); // shareCode -> sessionId

// Initialize MediaSoup service (temporarily disabled)
// const mediaSoupService = new MediaSoupService();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from React build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
}

// Basic routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'ShareJor server is running' });
});

// Catch-all handler: send back React's index.html file in production
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
  });
}

// MediaSoup RTP capabilities (temporarily disabled)
// app.get('/api/rtp-capabilities', (req, res) => {
//   res.json(mediaSoupService.getRtpCapabilities());
// });

// API endpoint to resolve share code to session info
app.get('/api/session/:identifier', (req, res) => {
  const { identifier } = req.params;
  
  // Check if it's a sessionId
  let sessionData = sessions.get(identifier);
  
  // If not found, check if it's a shareCode
  if (!sessionData) {
    const sessionId = shareCodes.get(identifier);
    if (sessionId) {
      sessionData = sessions.get(sessionId);
    }
  }
  
  if (!sessionData || sessionData.status !== 'active') {
    return res.status(404).json({ 
      error: 'Session not found or inactive',
      message: 'The session may have ended or the code is invalid'
    });
  }
  
  res.json({
    sessionId: sessionData.sessionId,
    shareCode: sessionData.shareCode,
    status: sessionData.status,
    viewerCount: sessionData.viewerCount,
    createdAt: sessionData.createdAt
  });
});

// API endpoint to generate QR code
app.get('/api/qr/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const sessionData = sessions.get(sessionId);
    
    if (!sessionData || sessionData.status !== 'active') {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    const qrData = {
      type: 'sharejor',
      sessionId: sessionData.sessionId,
      shareCode: sessionData.shareCode,
      joinUrl: `${process.env.CLIENT_URL || 'http://localhost:3000'}/join/${sessionData.sessionId}`
    };
    
    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(qrData), {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    res.json({ qrCode: qrCodeDataURL });
  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle session creation
  socket.on('create-session', (data) => {
    const sessionId = generateSessionId();
    const shareCode = generateShareCode();
    
    // Store session data
    const sessionData = {
      sessionId,
      shareCode,
      hostId: socket.id,
      createdAt: Date.now(),
      status: 'active',
      viewerCount: 0
    };
    
    sessions.set(sessionId, sessionData);
    shareCodes.set(shareCode, sessionId);
    
    socket.join(sessionId);
    socket.sessionId = sessionId;
    
    socket.emit('session-created', {
      sessionId,
      shareCode,
      shareLink: `${process.env.CLIENT_URL || 'http://localhost:3000'}/join/${sessionId}`,
      qrData: `sharejor://join/${sessionId}`,
      joinCode: shareCode // Also provide the join code
    });
    
    console.log(`Session created: ${sessionId} (Code: ${shareCode}) by ${socket.id}`);
  });

  // Handle joining session
  socket.on('join-session', (data) => {
    const { sessionId, shareCode } = data;
    let targetSessionId = sessionId;
    
    // If shareCode is provided, resolve it to sessionId
    if (shareCode && !sessionId) {
      targetSessionId = shareCodes.get(shareCode);
      if (!targetSessionId) {
        socket.emit('join-error', { message: 'Invalid join code' });
        return;
      }
    }
    
    // Validate session exists and is active
    const sessionData = sessions.get(targetSessionId);
    if (!sessionData || sessionData.status !== 'active') {
      socket.emit('join-error', { message: 'Session not found or inactive' });
      return;
    }
    
    // Join the session
    socket.join(targetSessionId);
    socket.sessionId = targetSessionId;
    
    // Update viewer count
    sessionData.viewerCount++;
    sessions.set(targetSessionId, sessionData);
    
    // Notify host about new viewer
    socket.to(targetSessionId).emit('viewer-joined', {
      viewerId: socket.id,
      viewerCount: sessionData.viewerCount
    });
    
    socket.emit('session-joined', { 
      sessionId: targetSessionId,
      shareCode: sessionData.shareCode
    });
    
    console.log(`Viewer ${socket.id} joined session ${targetSessionId} (Code: ${sessionData.shareCode})`);
  });

  // Handle WebRTC signaling (P2P fallback)
  socket.on('offer', (data) => {
    socket.to(data.sessionId).emit('offer', {
      offer: data.offer,
      senderId: socket.id
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.sessionId).emit('answer', {
      answer: data.answer,
      senderId: socket.id
    });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.sessionId).emit('ice-candidate', {
      candidate: data.candidate,
      senderId: socket.id
    });
  });

  // MediaSoup SFU handlers (temporarily disabled for testing)
  /*
  socket.on('create-transport', async (data) => {
    try {
      const { sessionId, direction } = data;
      const transportInfo = await mediaSoupService.createWebRtcTransport(socket.id, sessionId, direction);
      socket.emit('transport-created', { direction, transportInfo });
    } catch (error) {
      console.error('Error creating transport:', error);
      socket.emit('error', { message: 'Failed to create transport' });
    }
  });

  socket.on('connect-transport', async (data) => {
    try {
      const { direction, dtlsParameters } = data;
      await mediaSoupService.connectTransport(socket.id, direction, dtlsParameters);
      socket.emit('transport-connected', { direction });
    } catch (error) {
      console.error('Error connecting transport:', error);
      socket.emit('error', { message: 'Failed to connect transport' });
    }
  });

  socket.on('produce', async (data) => {
    try {
      const { sessionId, rtpParameters, kind } = data;
      const producerInfo = await mediaSoupService.produce(socket.id, sessionId, rtpParameters, kind);
      socket.emit('produced', { producerInfo });
      
      // Notify other participants in the session
      socket.to(sessionId).emit('new-producer', { 
        producerId: producerInfo.id,
        kind,
        socketId: socket.id 
      });
    } catch (error) {
      console.error('Error producing:', error);
      socket.emit('error', { message: 'Failed to start producing' });
    }
  });

  socket.on('consume', async (data) => {
    try {
      const { sessionId, producerId, rtpCapabilities } = data;
      const consumerInfo = await mediaSoupService.consume(socket.id, sessionId, producerId, rtpCapabilities);
      socket.emit('consumed', { consumerInfo });
    } catch (error) {
      console.error('Error consuming:', error);
      socket.emit('error', { message: 'Failed to start consuming' });
    }
  });

  socket.on('resume-consumer', async (data) => {
    try {
      const { consumerId } = data;
      const consumer = mediaSoupService.consumers.get(socket.id)?.get(consumerId);
      if (consumer) {
        await consumer.resume();
        socket.emit('consumer-resumed', { consumerId });
      }
    } catch (error) {
      console.error('Error resuming consumer:', error);
      socket.emit('error', { message: 'Failed to resume consumer' });
    }
  });
  */

  // Handle session control (stop/revoke)
  socket.on('stop-session', async (data) => {
    const { sessionId } = data;
    const sessionData = sessions.get(sessionId);
    
    if (sessionData && sessionData.hostId === socket.id) {
      // Mark session as inactive
      sessionData.status = 'inactive';
      sessions.set(sessionId, sessionData);
      
      // Notify all viewers
      io.to(sessionId).emit('session-ended', { reason: 'Host stopped sharing' });
      
      // Clean up MediaSoup resources (temporarily disabled)
      // await mediaSoupService.closeSession(sessionId);
      
      // Clean up
      shareCodes.delete(sessionData.shareCode);
      sessions.delete(sessionId);
      
      console.log(`Session ${sessionId} ended by host ${socket.id}`);
    }
  });

  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
    
    // Clean up MediaSoup resources (temporarily disabled)
    // await mediaSoupService.closeSocket(socket.id);
    
    if (socket.sessionId) {
      const sessionData = sessions.get(socket.sessionId);
      if (sessionData) {
        // Update viewer count
        if (sessionData.viewerCount > 0) {
          sessionData.viewerCount--;
          sessions.set(socket.sessionId, sessionData);
        }
        
        // Notify others in the session
        socket.to(socket.sessionId).emit('user-left', {
          userId: socket.id,
          viewerCount: sessionData.viewerCount
        });
      }
    }
  });
});

// Utility functions
function generateSessionId() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

function generateShareCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Start server (MediaSoup temporarily disabled for testing)
async function startServer() {
  try {
    // await mediaSoupService.initialize(); // Temporarily disabled
    
    server.listen(PORT, () => {
      console.log(`🚀 ShareJor server running on port ${PORT}`);
      console.log(`📱 WebSocket server ready for connections`);
      console.log(`🎯 P2P mode active (SFU disabled for testing)`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
