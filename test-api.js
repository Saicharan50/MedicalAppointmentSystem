require('dotenv').config();

// Test the AI API endpoint
const http = require('http');

const postData = JSON.stringify({
  messages: [
    { role: 'user', content: 'Hello, can you help me?' }
  ]
});

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/debug',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(postData)
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  console.log(`Headers: ${JSON.stringify(res.headers)}`);
  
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
