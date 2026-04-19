const fetch = require('node-fetch');

async function testAuth() {
    try {
        console.log("Testing Signup...");
        const signupRes = await fetch('http://localhost:5000/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'debug' + Date.now() + '@test.com',
                password: 'password123',
                role: 'student'
            })
        });
        const signupData = await signupRes.json();
        console.log("Signup Response:", signupData);

        console.log("\nTesting Login...");
        const loginRes = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'debug@test.com', // Assuming this exists or using the one above
                password: 'password123'
            })
        });
        const loginData = await loginRes.json();
        console.log("Login Response:", loginData);
    } catch (err) {
        console.error("Test Error:", err.message);
    }
}

testAuth();
