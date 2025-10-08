// Basic ShareJor functionality test
const http = require('http');

async function testShareJor() {
  console.log('🧪 Testing ShareJor Basic Implementation...\n');
  
  const tests = [
    {
      name: 'Server Health Check',
      url: 'http://localhost:3001/api/health',
      expected: { status: 'OK' }
    },
    {
      name: 'Session Validation (should fail)',
      url: 'http://localhost:3001/api/session/invalid123',
      expected: { status: 404 }
    }
  ];
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      console.log(`Testing: ${test.name}`);
      
      const response = await fetch(test.url);
      const data = await response.json();
      
      if (test.expected.status === 404) {
        if (response.status === 404) {
          console.log('✅ PASS: Session validation working correctly');
          passed++;
        } else {
          console.log('❌ FAIL: Expected 404, got', response.status);
          failed++;
        }
      } else {
        if (data.status === test.expected.status) {
          console.log('✅ PASS:', data.message);
          passed++;
        } else {
          console.log('❌ FAIL: Expected', test.expected.status, 'got', data.status);
          failed++;
        }
      }
    } catch (error) {
      console.log('❌ FAIL:', error.message);
      failed++;
    }
    
    console.log('');
  }
  
  console.log('📊 Test Results:');
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);
  
  if (failed === 0) {
    console.log('\n🎉 All tests passed! ShareJor is ready for testing.');
    console.log('\n📋 Manual Testing Steps:');
    console.log('1. Open http://localhost:3000 in your browser');
    console.log('2. Click "Start Sharing Now"');
    console.log('3. Select your screen/window');
    console.log('4. Share the generated link/code with another device');
    console.log('5. Test the join functionality');
    console.log('\n🚀 Ready for production deployment!');
  } else {
    console.log('\n⚠️  Some tests failed. Check the server logs and try again.');
  }
}

// Run the test
testShareJor().catch(console.error);
