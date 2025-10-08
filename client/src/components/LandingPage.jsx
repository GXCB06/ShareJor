import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Share2, Smartphone, Monitor, Users } from 'lucide-react'

const LandingPage = () => {
  const navigate = useNavigate()

  const handleStartSharing = () => {
    navigate('/share')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Share2 className="h-8 w-8 text-primary-600" />
            <h1 className="text-2xl font-bold text-gray-900">ShareJor</h1>
          </div>
          <div className="hidden md:flex items-center space-x-6">
            <a href="#features" className="text-gray-600 hover:text-primary-600 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="text-gray-600 hover:text-primary-600 transition-colors">
              How it Works
            </a>
            <button 
              onClick={() => navigate('/join')}
              className="btn-secondary text-sm px-4 py-2"
            >
              Join with Code
            </button>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Share Your Screen in{' '}
            <span className="text-primary-600">3 Clicks</span>
          </h1>
          
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            No installations, no cables, no boundaries. Share your screen instantly to any device 
            with just a link, code, or QR code.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <button 
              onClick={handleStartSharing}
              className="btn-primary text-lg px-8 py-4"
            >
              Start Sharing Now
            </button>
            <button 
              onClick={() => navigate('/join')}
              className="btn-secondary text-lg px-8 py-4"
            >
              Join with Code
            </button>
          </div>

          {/* Feature Cards */}
          <div id="features" className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="card text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Smartphone className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No App Required</h3>
              <p className="text-gray-600">
                Works in any browser on any device. No downloads or installations needed.
              </p>
            </div>

            <div className="card text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Monitor className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Universal Compatibility</h3>
              <p className="text-gray-600">
                Share from Windows to Mac, phone to TV, tablet to projector - anywhere.
              </p>
            </div>

            <div className="card text-center">
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Multi-Viewer Support</h3>
              <p className="text-gray-600">
                Share with one person or many. Perfect for presentations and collaboration.
              </p>
            </div>
          </div>

          {/* How it Works */}
          <div id="how-it-works" className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-8">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-primary-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  1
                </div>
                <h3 className="text-lg font-semibold mb-2">Select Screen</h3>
                <p className="text-gray-600">Choose what to share - entire screen, window, or tab</p>
              </div>
              <div className="text-center">
                <div className="bg-primary-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  2
                </div>
                <h3 className="text-lg font-semibold mb-2">Confirm & Generate</h3>
                <p className="text-gray-600">Get your share link, code, and QR code instantly</p>
              </div>
              <div className="text-center">
                <div className="bg-primary-600 text-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  3
                </div>
                <h3 className="text-lg font-semibold mb-2">Share & Connect</h3>
                <p className="text-gray-600">Others join via link, code, or QR - that's it!</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-8">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>&copy; 2024 ShareJor. Built for seamless screen sharing.</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
