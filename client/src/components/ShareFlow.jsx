import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Monitor, Square, Copy, QrCode, Share2, X } from 'lucide-react'
import io from 'socket.io-client'

const ShareFlow = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [selectedSource, setSelectedSource] = useState(null)
  const [stream, setStream] = useState(null)
  const [sessionData, setSessionData] = useState(null)
  const [isSharing, setIsSharing] = useState(false)
  const [viewerCount, setViewerCount] = useState(0)
  const [qrCode, setQrCode] = useState(null)
  
  const socketRef = useRef(null)
  const peerConnectionRef = useRef(null)
  const localVideoRef = useRef(null)

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || window.location.origin
    const socketBase = import.meta.env.VITE_SOCKET_URL || window.location.origin
    // Initialize socket connection
    socketRef.current = io(socketBase)
    
    socketRef.current.on('session-created', async (data) => {
      setSessionData(data)
      setStep(3)
      
      // Generate QR code
      try {
        const response = await fetch(`${apiBase}/api/qr/${data.sessionId}`)
        if (response.ok) {
          const qrData = await response.json()
          setQrCode(qrData.qrCode)
        }
      } catch (error) {
        console.error('Failed to generate QR code:', error)
      }
    })

    socketRef.current.on('viewer-joined', (data) => {
      setViewerCount(data.viewerCount)
      // If a viewer just joined and we are sharing, ensure P2P offer is created
      if (isSharing && stream && sessionData && !peerConnectionRef.current) {
        void startP2PAsHost()
      }
    })

    socketRef.current.on('user-left', (data) => {
      setViewerCount(data.viewerCount)
    })

    // Handle WebRTC answer from viewer
    socketRef.current.on('answer', async (data) => {
      try {
        if (peerConnectionRef.current && data?.answer) {
          await peerConnectionRef.current.setRemoteDescription(data.answer)
        }
      } catch (err) {
        console.error('Error setting remote description (answer):', err)
      }
    })

    // Handle ICE candidates from viewer
    socketRef.current.on('ice-candidate', async (data) => {
      try {
        if (peerConnectionRef.current && data?.candidate) {
          await peerConnectionRef.current.addIceCandidate(data.candidate)
        }
      } catch (err) {
        console.error('Error adding ICE candidate (host):', err)
      }
    })

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
      if (peerConnectionRef.current) {
        try { peerConnectionRef.current.close() } catch (_) {}
        peerConnectionRef.current = null
      }
    }
  }, [])

  const handleSourceSelect = async (sourceType) => {
    try {
      const constraints = {
        video: {
          mediaSource: sourceType,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 }
        },
        audio: false
      }

      const mediaStream = await navigator.mediaDevices.getDisplayMedia(constraints)
      setStream(mediaStream)
      setSelectedSource(sourceType)
      
      // Show preview
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = mediaStream
      }
      
      setStep(2)
    } catch (error) {
      console.error('Error accessing screen:', error)
      alert('Unable to access screen. Please ensure you have the necessary permissions.')
    }
  }

  const handleConfirm = () => {
    if (stream) {
      socketRef.current.emit('create-session', {
        sourceType: selectedSource,
        timestamp: Date.now()
      })
      setIsSharing(true)
      // If viewers join immediately, be ready to start P2P
    }
  }

  const handleStopSharing = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
      setIsSharing(false)
      setStep(1)
      setSessionData(null)
      setViewerCount(0)
      
      // Notify server to end session
      if (socketRef.current && sessionData) {
        socketRef.current.emit('stop-session', { sessionId: sessionData.sessionId })
      }
      // Cleanup peer connection
      if (peerConnectionRef.current) {
        try { peerConnectionRef.current.close() } catch (_) {}
        peerConnectionRef.current = null
      }
    }
  }

  // Create and send P2P offer from host to viewers
  const startP2PAsHost = async () => {
    try {
      if (!stream || !socketRef.current || !sessionData) return

      // Create peer connection if not present
      if (!peerConnectionRef.current) {
        peerConnectionRef.current = new RTCPeerConnection({
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        })

        // Send local ICE candidates to viewer(s)
        peerConnectionRef.current.onicecandidate = (event) => {
          if (event.candidate && socketRef.current) {
            socketRef.current.emit('ice-candidate', {
              candidate: event.candidate,
              sessionId: sessionData.sessionId
            })
          }
        }

        // Optional: if host expects any remote tracks back (usually not for screen share), handle here
        peerConnectionRef.current.ontrack = () => {}

        // Add local tracks
        stream.getTracks().forEach(track => {
          peerConnectionRef.current.addTrack(track, stream)
        })
      }

      // Create and send SDP offer
      const offer = await peerConnectionRef.current.createOffer()
      await peerConnectionRef.current.setLocalDescription(offer)

      socketRef.current.emit('offer', {
        offer,
        sessionId: sessionData.sessionId
      })
    } catch (err) {
      console.error('Failed to start P2P as host:', err)
    }
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(sessionData.shareLink)
      // You could add a toast notification here
    } catch (error) {
      console.error('Failed to copy link:', error)
    }
  }

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionData.shareCode)
      // You could add a toast notification here
    } catch (error) {
      console.error('Failed to copy code:', error)
    }
  }

  const renderStep1 = () => (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Step 1: Select What to Share</h2>
        <p className="text-gray-600">Choose the screen, window, or tab you want to share</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <button
          onClick={() => handleSourceSelect('screen')}
          className="card hover:shadow-lg transition-shadow cursor-pointer group"
        >
          <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-200 transition-colors">
            <Monitor className="h-8 w-8 text-primary-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Entire Screen</h3>
          <p className="text-gray-600">Share your complete desktop screen</p>
        </button>

        <button
          onClick={() => handleSourceSelect('window')}
          className="card hover:shadow-lg transition-shadow cursor-pointer group"
        >
          <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary-200 transition-colors">
            <Square className="h-8 w-8 text-primary-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">Specific Window</h3>
          <p className="text-gray-600">Share a particular application window</p>
        </button>
      </div>
    </div>
  )

  const renderStep2 = () => (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Step 2: Confirm Your Selection</h2>
        <p className="text-gray-600">Preview your screen and confirm to start sharing</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Preview</h3>
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              className="w-full h-auto"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Sharing Options</h3>
            <div className="space-y-3">
              <label className="flex items-center">
                <input type="radio" name="mode" value="live" defaultChecked className="mr-3" />
                <span>Live Stream</span>
              </label>
              <label className="flex items-center">
                <input type="radio" name="mode" value="clone" className="mr-3" />
                <span>Clone to Device</span>
              </label>
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              onClick={handleConfirm}
              className="btn-primary flex-1"
            >
              Start Sharing
            </button>
            <button
              onClick={() => {
                if (stream) {
                  stream.getTracks().forEach(track => track.stop())
                  setStream(null)
                  setStep(1)
                }
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const renderStep3 = () => (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Step 3: Share Your Screen</h2>
        <p className="text-gray-600">Your screen is now being shared! Share the link, code, or QR code with others</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          {/* Share Link */}
          <div className="card">
            <div className="flex items-center mb-4">
              <Share2 className="h-5 w-5 text-primary-600 mr-2" />
              <h3 className="text-lg font-semibold">Share Link</h3>
            </div>
            <div className="flex">
              <input
                type="text"
                value={sessionData.shareLink}
                readOnly
                className="flex-1 px-3 py-2 border border-gray-300 rounded-l-lg bg-gray-50 text-sm"
              />
              <button
                onClick={handleCopyLink}
                className="px-4 py-2 bg-primary-600 text-white rounded-r-lg hover:bg-primary-700 transition-colors"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Share Code */}
          <div className="card">
            <div className="flex items-center mb-4">
              <QrCode className="h-5 w-5 text-primary-600 mr-2" />
              <h3 className="text-lg font-semibold">Join Code</h3>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-mono font-bold text-primary-600 bg-primary-50 px-4 py-2 rounded-lg">
                {sessionData.shareCode}
              </div>
              <button
                onClick={handleCopyCode}
                className="btn-secondary"
              >
                Copy Code
              </button>
            </div>
          </div>

          {/* QR Code */}
          <div className="card">
            <div className="flex items-center mb-4">
              <QrCode className="h-5 w-5 text-primary-600 mr-2" />
              <h3 className="text-lg font-semibold">QR Code</h3>
            </div>
            <div className="text-center">
              {qrCode ? (
                <div className="bg-white p-4 rounded-lg inline-block">
                  <img src={qrCode} alt="ShareJor QR Code" className="w-32 h-32" />
                </div>
              ) : (
                <div className="bg-gray-100 p-8 rounded-lg">
                  <QrCode className="h-16 w-16 text-gray-400 mx-auto" />
                  <p className="text-sm text-gray-500 mt-2">Generating QR code...</p>
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2">Scan with phone to join</p>
            </div>
          </div>

          {/* Session Controls */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Session Controls</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span>Viewers: {viewerCount}</span>
                <span className="text-sm text-gray-500">Session active</span>
              </div>
              <button
                onClick={handleStopSharing}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
              >
                Stop Sharing
              </button>
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Live Preview</h3>
          <div className="bg-gray-900 rounded-lg overflow-hidden">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              className="w-full h-auto"
            />
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-2">
            <Share2 className="h-6 w-6 text-primary-600" />
            <h1 className="text-xl font-bold">ShareJor</h1>
          </div>
          <button
            onClick={() => navigate('/')}
            className="text-gray-600 hover:text-gray-800"
          >
            <X className="h-6 w-6" />
          </button>
        </header>

        {/* Progress Indicator */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            {[1, 2, 3].map((stepNumber) => (
              <div key={stepNumber} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                  step >= stepNumber 
                    ? 'bg-primary-600 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {stepNumber}
                </div>
                {stepNumber < 3 && (
                  <div className={`w-16 h-1 mx-2 ${
                    step > stepNumber ? 'bg-primary-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </div>
    </div>
  )
}

export default ShareFlow
