const http = require('http');

const signupData = JSON.stringify({
    email: 'test' + Date.now() + '@example.com',
    password: 'password123',
    role: 'student'
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/signup',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': signupData.length
    }
};

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        console.log('Signup Status:', res.statusCode);
        console.log('Signup Body:', data);
    });
});

req.on('error', (error) => {
    console.error('Signup Error:', error);
});

req.write(signupData);
req.end();
