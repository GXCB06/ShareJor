import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowRight, QrCode, Monitor } from 'lucide-react'
import io from 'socket.io-client'

const JoinPage = () => {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState(null)
  
  const socketRef = useRef(null)

  useEffect(() => {
    if (sessionId) {
      // Auto-join if sessionId is provided
      handleJoin(sessionId)
    }
  }, [sessionId])

  const handleJoin = async (identifier) => {
    setIsConnecting(true)
    setError(null)

    try {
      const apiBase = import.meta.env.VITE_API_URL || window.location.origin
      // First, try to resolve the identifier (could be sessionId or shareCode)
      const response = await fetch(`${apiBase}/api/session/${identifier}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        setError(errorData.message || 'Session not found')
        setIsConnecting(false)
        return
      }

      const sessionInfo = await response.json()
      
      // Initialize socket connection
      const socketBase = import.meta.env.VITE_SOCKET_URL || window.location.origin
      socketRef.current = io(socketBase)
      
      socketRef.current.on('session-joined', (data) => {
        // Redirect to viewer page
        navigate(`/viewer/${data.sessionId}`)
      })

      socketRef.current.on('join-error', (error) => {
        setError(error.message)
        setIsConnecting(false)
      })

      // Join the session using the resolved sessionId
      socketRef.current.emit('join-session', {
        sessionId: sessionInfo.sessionId,
        timestamp: Date.now()
      })

    } catch (error) {
      console.error('Join error:', error)
      setError('Failed to connect. Please try again.')
      setIsConnecting(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const joinCode = e.target.joinCode.value.trim()
    if (joinCode) {
      handleJoin(joinCode)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="card text-center">
          <div className="mb-8">
            <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Monitor className="h-10 w-10 text-primary-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Join ShareJor Session</h1>
            <p className="text-gray-600 mb-4">
              Enter the 6-character code provided by the host to view their screen
            </p>
            
            {/* Example code display */}
            <div className="bg-gray-100 rounded-lg p-3 mb-4">
              <p className="text-sm text-gray-500 mb-1">Example code:</p>
              <div className="text-lg font-mono font-bold text-primary-600">
                A7B2X9
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="joinCode" className="block text-sm font-medium text-gray-700 mb-2">
                Enter Join Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="joinCode"
                  name="joinCode"
                  placeholder="ABC123"
                  className="w-full px-4 py-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-center text-xl font-mono tracking-wider"
                  maxLength="6"
                  disabled={isConnecting}
                  style={{ textTransform: 'uppercase' }}
                  onChange={(e) => {
                    // Auto-uppercase and limit to 6 characters
                    e.target.value = e.target.value.toUpperCase().slice(0, 6);
                  }}
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <QrCode className="h-5 w-5 text-gray-400" />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                Enter the 6-character code exactly as shown by the host
              </p>
            </div>

            <button
              type="submit"
              disabled={isConnecting}
              className="btn-primary w-full flex items-center justify-center"
            >
              {isConnecting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Connecting...
                </>
              ) : (
                <>
                  Join Session
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-medium text-gray-700 mb-4">Join Methods:</h3>
            <div className="space-y-3 text-sm text-gray-600">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-primary-500 rounded-full mr-3"></div>
                <span>Enter the 6-character code above</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-primary-500 rounded-full mr-3"></div>
                <span>Click a share link from the host</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-primary-500 rounded-full mr-3"></div>
                <span>Scan the host's QR code</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-6">
          <button
            onClick={() => navigate('/')}
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}

export default JoinPage
