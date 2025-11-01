// Direct test of the API
const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/branches/list',
  method: 'GET'
};

console.log('Testing: http://localhost:5000/api/branches/list\n');

const req = http.request(options, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log(`Headers: ${JSON.stringify(res.headers)}\n`);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response Body:');
    console.log(data);
    console.log('\n---');
    
    try {
      const parsed = JSON.parse(data);
      console.log('Parsed JSON:');
      console.log(JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log('Could not parse as JSON');
    }
  });
});

req.on('error', (error) => {
  console.error('Request Error:', error);
});

req.end();
