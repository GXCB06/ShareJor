import io from 'socket.io-client';
import { SFUClient } from './sfu-client';

export class HybridClient {
  constructor(socketUrl, sessionId, isHost = false) {
    this.socketUrl = socketUrl;
    this.sessionId = sessionId;
    this.isHost = isHost;
    this.socket = null;
    this.sfuClient = null;
    this.peerConnection = null;
    this.mode = 'p2p'; // 'p2p' or 'sfu'
    this.viewerCount = 0;
    this.stream = null;
    this.localVideoRef = null;
    this.remoteVideoRef = null;
  }

  async initialize() {
    this.socket = io(this.socketUrl);
    this.setupEventHandlers();
    
    // For SFU mode, initialize the SFU client
    this.sfuClient = new SFUClient(this.socketUrl, this.sessionId);
    
    console.log('✅ Hybrid client initialized');
  }

  setupEventHandlers() {
    this.socket.on('viewer-joined', (data) => {
      this.viewerCount = data.viewerCount;
      console.log(`👥 Viewer count: ${this.viewerCount}`);
      
      // Switch to SFU mode if more than 2 viewers (host + 1 viewer = P2P, +2 more = SFU)
      if (this.viewerCount > 2 && this.mode === 'p2p') {
        this.switchToSFU();
      }
    });

    this.socket.on('user-left', (data) => {
      this.viewerCount = data.viewerCount;
      console.log(`👥 Viewer count: ${this.viewerCount}`);
      
      // Switch back to P2P if only 1 viewer
      if (this.viewerCount <= 2 && this.mode === 'sfu') {
        this.switchToP2P();
      }
    });

    // P2P event handlers
    this.socket.on('offer', async (data) => {
      if (this.mode === 'p2p') {
        await this.handleOffer(data);
      }
    });

    this.socket.on('answer', async (data) => {
      if (this.mode === 'p2p') {
        await this.handleAnswer(data);
      }
    });

    this.socket.on('ice-candidate', async (data) => {
      if (this.mode === 'p2p') {
        await this.handleIceCandidate(data);
      }
    });

    // SFU event handlers
    this.socket.on('new-producer', (data) => {
      if (this.mode === 'sfu') {
        this.sfuClient.handleNewProducer(data);
      }
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  }

  async switchToSFU() {
    console.log('🔄 Switching to SFU mode...');
    
    // Close P2P connection
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    
    // Initialize SFU client
    await this.sfuClient.initialize();
    
    this.mode = 'sfu';
    
    // If host, start producing
    if (this.isHost && this.stream) {
      await this.sfuClient.produce(this.stream);
    }
    
    console.log('✅ Switched to SFU mode');
  }

  async switchToP2P() {
    console.log('🔄 Switching to P2P mode...');
    
    // Clean up SFU
    if (this.sfuClient) {
      await this.sfuClient.cleanup();
    }
    
    this.mode = 'p2p';
    
    // Re-establish P2P connection if host
    if (this.isHost && this.stream) {
      await this.startP2PSharing();
    }
    
    console.log('✅ Switched to P2P mode');
  }

  async startSharing(stream) {
    this.stream = stream;
    
    if (this.isHost) {
      if (this.mode === 'p2p') {
        await this.startP2PSharing();
      } else {
        await this.sfuClient.produce(stream);
      }
    }
  }

  async startP2PSharing() {
    if (!this.stream) return;
    
    this.peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });

    // Add local stream
    this.stream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, this.stream);
    });

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      if (this.remoteVideoRef && event.streams[0]) {
        this.remoteVideoRef.srcObject = event.streams[0];
      }
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('ice-candidate', {
          candidate: event.candidate,
          sessionId: this.sessionId
        });
      }
    };

    // Create and send offer
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    
    this.socket.emit('offer', {
      offer: offer,
      sessionId: this.sessionId
    });
  }

  async handleOffer(data) {
    if (!this.peerConnection) {
      this.peerConnection = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      });

      this.peerConnection.ontrack = (event) => {
        if (this.remoteVideoRef && event.streams[0]) {
          this.remoteVideoRef.srcObject = event.streams[0];
        }
      };

      this.peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          this.socket.emit('ice-candidate', {
            candidate: event.candidate,
            sessionId: this.sessionId
          });
        }
      };
    }

    await this.peerConnection.setRemoteDescription(data.offer);
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    
    this.socket.emit('answer', {
      answer: answer,
      sessionId: this.sessionId
    });
  }

  async handleAnswer(data) {
    if (this.peerConnection) {
      await this.peerConnection.setRemoteDescription(data.answer);
    }
  }

  async handleIceCandidate(data) {
    if (this.peerConnection) {
      await this.peerConnection.addIceCandidate(data.candidate);
    }
  }

  setLocalVideoRef(ref) {
    this.localVideoRef = ref;
    if (this.stream && this.localVideoRef) {
      this.localVideoRef.srcObject = this.stream;
    }
  }

  setRemoteVideoRef(ref) {
    this.remoteVideoRef = ref;
  }

  async cleanup() {
    if (this.peerConnection) {
      this.peerConnection.close();
    }
    
    if (this.sfuClient) {
      await this.sfuClient.cleanup();
    }
    
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  getMode() {
    return this.mode;
  }

  getViewerCount() {
    return this.viewerCount;
  }
}
