require('dotenv').config();

// Test the AI booking recommendation endpoint without auth
const http = require('http');

const postData = JSON.stringify({
  symptoms: 'I have chest pain and difficulty breathing',
  urgency: 'urgent'
});

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/test-aiBooking/test-recommend',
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
