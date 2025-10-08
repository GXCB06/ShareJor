import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import LandingPage from './components/LandingPage'
import ShareFlow from './components/ShareFlow'
import JoinPage from './components/JoinPage'
import ViewerPage from './components/ViewerPage'
import JoinModal from './components/JoinModal'

function App() {
  const [showJoinModal, setShowJoinModal] = useState(false)

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/share" element={<ShareFlow />} />
          <Route path="/join/:sessionId" element={<JoinPage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/viewer/:sessionId" element={<ViewerPage />} />
        </Routes>

        {/* Floating Join Button */}
        <button
          onClick={() => setShowJoinModal(true)}
          className="fixed bottom-6 right-6 bg-primary-600 hover:bg-primary-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 z-40"
          title="Join with Code"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>

        {/* Join Modal */}
        <JoinModal 
          isOpen={showJoinModal} 
          onClose={() => setShowJoinModal(false)} 
        />
      </div>
    </Router>
  )
}

export default App
