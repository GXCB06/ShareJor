import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, QrCode, Monitor } from 'lucide-react'

const JoinModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate()
  const [joinCode, setJoinCode] = useState('')
  const [error, setError] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return

    setIsConnecting(true)
    setError(null)

    try {
      // Validate the session exists
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/session/${joinCode}`)
      
      if (!response.ok) {
        const errorData = await response.json()
        setError(errorData.message || 'Invalid code')
        setIsConnecting(false)
        return
      }

      // Close modal and navigate to join page
      onClose()
      navigate(`/join/${joinCode}`)

    } catch (error) {
      setError('Failed to validate code. Please try again.')
      setIsConnecting(false)
    }
  }

  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase().slice(0, 6)
    setJoinCode(value)
    setError(null)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-primary-100 w-10 h-10 rounded-full flex items-center justify-center">
              <Monitor className="h-5 w-5 text-primary-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Join Session</h2>
              <p className="text-sm text-gray-500">Enter the code to join</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="modalJoinCode" className="block text-sm font-medium text-gray-700 mb-2">
                Join Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  id="modalJoinCode"
                  value={joinCode}
                  onChange={handleCodeChange}
                  placeholder="ABC123"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-center text-lg font-mono tracking-wider"
                  maxLength="6"
                  disabled={isConnecting}
                  autoFocus
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <QrCode className="h-5 w-5 text-gray-400" />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1 text-center">
                Enter the 6-character code from the host
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 btn-secondary"
                disabled={isConnecting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isConnecting || !joinCode.trim()}
                className="flex-1 btn-primary"
              >
                {isConnecting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Joining...
                  </>
                ) : (
                  'Join Session'
                )}
              </button>
            </div>
          </form>

          {/* Quick access options */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-500 text-center mb-3">Other ways to join:</p>
            <div className="flex space-x-2">
              <button
                onClick={() => {
                  onClose()
                  navigate('/join')
                }}
                className="flex-1 text-sm text-primary-600 hover:text-primary-700 font-medium py-2"
              >
                Use Full Join Page
              </button>
              <button
                onClick={() => {
                  onClose()
                  // You could add clipboard paste functionality here
                }}
                className="flex-1 text-sm text-primary-600 hover:text-primary-700 font-medium py-2"
              >
                Paste from Clipboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default JoinModal
