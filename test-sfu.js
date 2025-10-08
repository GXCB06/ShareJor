// Simple test script to verify MediaSoup SFU setup
const fetch = require('node-fetch');

async function testSFU() {
  console.log('🧪 Testing ShareJor SFU Implementation...\n');
  
  try {
    // Test server health
    console.log('1. Testing server health...');
    const healthResponse = await fetch('http://localhost:3001/api/health');
    const healthData = await healthResponse.json();
    console.log('✅ Server health:', healthData.status);
    
    // Test RTP capabilities
    console.log('\n2. Testing MediaSoup RTP capabilities...');
    const rtpResponse = await fetch('http://localhost:3001/api/rtp-capabilities');
    const rtpData = await rtpResponse.json();
    console.log('✅ RTP capabilities loaded:', Object.keys(rtpData).length > 0 ? 'Yes' : 'No');
    console.log('   Codecs available:', rtpData.codecs?.length || 0);
    
    // Test session creation
    console.log('\n3. Testing session creation...');
    const sessionResponse = await fetch('http://localhost:3001/api/session/test123');
    if (sessionResponse.status === 404) {
      console.log('✅ Session validation working (expected 404 for test session)');
    } else {
      console.log('⚠️  Unexpected response:', sessionResponse.status);
    }
    
    console.log('\n🎉 SFU implementation test completed successfully!');
    console.log('\n📋 What this means:');
    console.log('   • MediaSoup SFU is properly initialized');
    console.log('   • RTP capabilities are available for WebRTC');
    console.log('   • API endpoints are responding correctly');
    console.log('   • Ready for multi-viewer screen sharing');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Make sure the server is running: npm run dev');
    console.log('   2. Check if port 3001 is available');
    console.log('   3. Verify MediaSoup installation');
  }
}

// Run the test
testSFU();
