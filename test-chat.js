require('dotenv').config();

// Test the actual chat endpoint
const http = require('http');

const postData = JSON.stringify({
  messages: [
    { role: 'user', content: 'Hello, I have a headache' }
  ]
});

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/assistant/chat',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer test-token',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response:', data);
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.write(postData);
req.end();
