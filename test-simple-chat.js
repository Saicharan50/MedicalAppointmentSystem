require('dotenv').config();

// Test the simple chat endpoint without authentication
const http = require('http');

const postData = JSON.stringify({
  messages: [
    { role: 'user', content: 'Hello, I have chest pain' }
  ]
});

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/simple-chat',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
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
