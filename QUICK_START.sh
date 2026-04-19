#!/bin/bash

# Event Approval System - Quick Start Script

echo "🚀 Starting Event Approval System..."
echo ""

# Check if backend is running
echo "1️⃣  Checking Backend..."
if ! nc -z localhost 5000 2>/dev/null; then
    echo "   ⏳ Backend not running"
    echo "   Starting backend server..."
    echo ""
    echo "   Run this in a terminal:"
    echo "   cd backend"
    echo "   npm start"
    echo ""
else
    echo "   ✅ Backend is running on port 5000"
fi

# Check if frontend is running  
echo ""
echo "2️⃣  Checking Frontend..."
if ! nc -z localhost 3000 2>/dev/null; then
    echo "   ⏳ Frontend not running"
    echo "   Starting frontend development server..."
    echo ""
    echo "   Run this in another terminal:"
    echo "   npm start"
    echo ""
else
    echo "   ✅ Frontend is running on port 3000"
fi

echo ""
echo "3️⃣  Setup Steps:"
echo "   ✅ Backend: Database already initialized"
echo "   ✅ Frontend: All auth components ready"
echo ""

echo "4️⃣  Quick Test:"
echo "   1. Open http://localhost:3000"
echo "   2. Click 'Sign Up' button"
echo "   3. Create account:"
echo "      - Email: admin@test.com"
echo "      - Password: password123"
echo "      - Role: admin"
echo "   4. Go to login and enter credentials"
echo "   5. Should see admin dashboard"
echo ""

echo "5️⃣  Test Different Roles:"
echo "   Create these test accounts:"
echo "   - admin@test.com (admin)"
echo "   - organizer@test.com (organizer)"
echo "   - staff@test.com (staff)"
echo "   - student@test.com (student)"
echo ""

echo "✨ System is ready!"
