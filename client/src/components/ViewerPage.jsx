import React, { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { Maximize2, Volume2, VolumeX, RefreshCw } from 'lucide-react'
import io from 'socket.io-client'

const ViewerPage = () => {
  const { sessionId } = useParams()
  const [isConnected, setIsConnected] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [error, setError] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState('Connecting...')
  
  const socketRef = useRef(null)
  const peerConnectionRef = useRef(null)
  const remoteVideoRef = useRef(null)

  useEffect(() => {
    initializeWebRTC()
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [])

  const initializeWebRTC = async () => {
    try {
      // Initialize socket connection
      const socketBase = import.meta.env.VITE_SOCKET_URL || window.location.origin
      socketRef.current = io(socketBase)
      
      // Set up WebRTC peer connection
      peerConnectionRef.current = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      })

      // Handle incoming remote stream
      peerConnectionRef.current.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0]
          setIsConnected(true)
          setConnectionStatus('Connected')
        }
      }

      // Handle ICE candidates
      peerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          socketRef.current.emit('ice-candidate', {
            candidate: event.candidate,
            sessionId: sessionId
          })
        }
      }

      // Socket event handlers
      socketRef.current.on('offer', async (data) => {
        try {
          await peerConnectionRef.current.setRemoteDescription(data.offer)
          const answer = await peerConnectionRef.current.createAnswer()
          await peerConnectionRef.current.setLocalDescription(answer)
          
          socketRef.current.emit('answer', {
            answer: answer,
            sessionId: sessionId
          })
        } catch (error) {
          console.error('Error handling offer:', error)
          setError('Failed to establish connection')
        }
      })

      socketRef.current.on('ice-candidate', async (data) => {
        try {
          await peerConnectionRef.current.addIceCandidate(data.candidate)
        } catch (error) {
          console.error('Error adding ICE candidate:', error)
        }
      })

      socketRef.current.on('disconnect', () => {
        setIsConnected(false)
        setConnectionStatus('Disconnected')
      })

      socketRef.current.on('session-ended', (data) => {
        setError(data.reason || 'Session ended by host')
        setIsConnected(false)
        setConnectionStatus('Session Ended')
      })

      // Join the session
      socketRef.current.emit('join-session', {
        sessionId: sessionId,
        timestamp: Date.now()
      })

    } catch (error) {
      console.error('Error initializing WebRTC:', error)
      setError('Failed to initialize connection')
    }
  }

  const handleFullscreen = () => {
    if (remoteVideoRef.current) {
      if (remoteVideoRef.current.requestFullscreen) {
        remoteVideoRef.current.requestFullscreen()
      } else if (remoteVideoRef.current.webkitRequestFullscreen) {
        remoteVideoRef.current.webkitRequestFullscreen()
      } else if (remoteVideoRef.current.msRequestFullscreen) {
        remoteVideoRef.current.msRequestFullscreen()
      }
    }
  }

  const handleToggleMute = () => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = !remoteVideoRef.current.muted
      setIsMuted(remoteVideoRef.current.muted)
    }
  }

  const handleReconnect = () => {
    setError(null)
    setIsConnected(false)
    setConnectionStatus('Reconnecting...')
    initializeWebRTC()
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Video Container */}
      <div className="relative w-full h-screen">
        {error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-white">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold mb-2">Connection Error</h2>
              <p className="text-gray-300 mb-4">{error}</p>
              <button
                onClick={handleReconnect}
                className="btn-primary"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-contain bg-black"
              onLoadStart={() => setConnectionStatus('Loading...')}
              onCanPlay={() => setConnectionStatus('Playing')}
            />
            
            {!isConnected && (
              <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-75">
                <div className="text-center text-white">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                  <h2 className="text-xl font-semibold mb-2">Connecting to ShareJor</h2>
                  <p className="text-gray-300">{connectionStatus}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
        <div className="bg-black bg-opacity-50 rounded-lg px-4 py-2 flex items-center space-x-4">
          <button
            onClick={handleFullscreen}
            className="text-white hover:text-primary-400 transition-colors"
            title="Fullscreen"
          >
            <Maximize2 className="h-5 w-5" />
          </button>
          
          <button
            onClick={handleToggleMute}
            className="text-white hover:text-primary-400 transition-colors"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          
          <div className="text-white text-sm">
            Session: {sessionId}
          </div>
        </div>
      </div>

      {/* Connection Status */}
      <div className="absolute top-4 left-4">
        <div className="bg-black bg-opacity-50 rounded-lg px-3 py-2">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500' : 'bg-yellow-500'
            }`}></div>
            <span className="text-white text-sm">
              {isConnected ? 'Connected' : connectionStatus}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ViewerPage
