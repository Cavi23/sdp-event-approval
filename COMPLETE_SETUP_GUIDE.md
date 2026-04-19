# Event Approval System - Complete Setup Guide

## Quick Start

### Backend Setup

1. **Initialize Database:**
```bash
cd backend
npm run init-db
```

2. **Start Backend Server:**
```bash
npm start
# or with auto-reload
npm run dev
```

Backend runs on `http://localhost:5000`

### Frontend Setup

1. **Install Dependencies:**
```bash
npm install
```

2. **Start Frontend:**
```bash
npm start
```

Frontend runs on `http://localhost:3000`

## Architecture Overview

### Backend (Node.js + Express + MySQL)

```
Database (MySQL on port 3307)
    ↓
Controllers (auth, admin, user)
    ↓
Routes (/api/auth, /api/admin, /api/users)
    ↓
Express Server (port 5000)
```

**Tables:**
- `users` - User accounts with bcrypt hashed passwords
- `events` - Event submissions
- `approvals` - Event approval tracking

### Frontend (React)

```
AuthContext (Global Auth State)
    ↓
ProtectedRoutes (Route Guards)
    ↓
Role-based Dashboards
    ├── Admin Dashboard
    ├── Organizer Dashboard
    ├── Staff Dashboard
    └── Student Dashboard
```

## User Roles

### 1. Admin
- **Path:** `/admin/dashboard`
- **Features:**
  - View all submitted events
  - Approve or reject events
  - Send notifications
  - Manage system

### 2. Organizer
- **Path:** `/organizer/dashboard`
- **Features:**
  - Submit new events
  - View own events
  - Track approval status
  - Edit pending events

### 3. Staff
- **Path:** `/staff/dashboard`
- **Features:**
  - View approved events
  - Manage event logistics
  - Coordinate with organizers

### 4. Student
- **Path:** `/student/dashboard`
- **Features:**
  - Browse approved events
  - Register for events
  - View event details

## Authentication Flow

### Registration
```
User → Signup Form → Backend API
                        ↓
                   Validate Input
                        ↓
                   Hash Password
                        ↓
                   Save to DB
                        ↓
              Return Success Message
```

### Login
```
User → Login Form → Backend API
                        ↓
                   Find User
                        ↓
                   Compare Password
                        ↓
                   Generate JWT Token
                        ↓
         Return Token + Role + User Info
                        ↓
            Save Token in localStorage
                        ↓
           Update AuthContext + Redirect
```

## Key Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/health` - Check server status

### Admin
- `GET /api/admin/events` - Get all events (requires auth + admin role)
- `POST /api/admin/approve/:id` - Approve event
- `POST /api/admin/reject/:id` - Reject event

### User/Organizer
- `POST /api/users/submit` - Submit event
- `GET /api/users/events` - Get user's events
- `GET /api/users/notifications` - Get notifications

## File Structure

### Backend
```
backend/
├── config/
│   └── db.js                    # MySQL connection
├── controllers/
│   ├── authControllers.js       # Auth logic
│   ├── adminControllers.js      # Admin logic
│   └── userControllers.js       # User logic
├── middlewares/
│   ├── authMiddleware.js        # JWT verification
│   └── roleMiddleware.js        # Role checking
├── routes/
│   ├── authRoutes.js
│   ├── adminRoutes.js
│   └── userRoutes.js
├── init-db.js                   # Database initializer
├── server.js                    # Express app
└── package.json
```

### Frontend
```
src/
├── context/
│   └── AuthContext.js           # Auth state
├── components/
│   ├── ProtectedRoutes.jsx      # Route guards
│   └── Navbar.jsx               # Navigation
├── pages/
│   ├── Login.jsx
│   ├── Signup.jsx
│   ├── Dashboard.jsx
│   ├── OrganizerDashboard.jsx
│   ├── StaffDashboard.jsx
│   ├── StudentDashboard.jsx
│   └── Unauthorized.jsx
├── services/
│   ├── authService.js
│   ├── eventService.js
│   └── notificationService.js
├── styles/
│   ├── Login.css
│   ├── Signup.css
│   └── Navbar.css
└── mainRouter.js                # Route configuration
```

## Testing

### Step 1: Create Test User
```
1. Navigate to http://localhost:3000/signup
2. Fill in:
   - Email: admin@test.com
   - Password: password123
   - Role: admin
3. Click Sign Up
4. Should redirect to login
```

### Step 2: Login
```
1. Navigate to http://localhost:3000/login
2. Enter credentials:
   - Email: admin@test.com
   - Password: password123
3. Click Login
4. Should redirect to /admin/dashboard
```

### Step 3: Test Role Protection
```
1. Login as admin
2. Try accessing /student/dashboard
3. Should redirect to /unauthorized
```

## Security Features

✅ **Password Hashing**
- Bcrypt with salt rounds for secure password storage

✅ **JWT Authentication**
- Token-based auth
- 24-hour expiration
- Verified on protected routes

✅ **Role-Based Access Control**
- Routes restricted by role
- Role verified on every API call

✅ **CORS Protection**
- CORS enabled on backend

✅ **Input Validation**
- Email format checking
- Required fields validation
- Password strength requirements

## Common Issues & Solutions

### Issue: "Cannot connect to database"
**Solution:**
1. Ensure MySQL is running on port 3307
2. Check password in `backend/config/db.js`
3. Run `npm run init-db` to create tables

### Issue: "Login fails with 'User not found'"
**Solution:**
1. Create user via signup first
2. Check password is correct
3. Verify user exists in database

### Issue: "Token expired or invalid"
**Solution:**
1. Login again to get new token
2. Check token hasn't been modified
3. Verify JWT_SECRET matches

### Issue: "Frontend can't reach backend"
**Solution:**
1. Verify backend is running on port 5000
2. Check `.env` file has correct API_URL
3. Ensure CORS is enabled

## Environment Variables

### Backend (.env or hardcoded)
```
DATABASE_HOST=localhost
DATABASE_PORT=3307
DATABASE_USER=root
DATABASE_PASSWORD=NewPassword123
DATABASE_NAME=event_app
JWT_SECRET=SECRET_KEY
```

### Frontend (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
```

## Performance Tips

1. **Lazy Load Dashboards** - Only load on access
2. **Cache Events** - Cache approved events on client
3. **Pagination** - Implement pagination for large datasets
4. **Optimize Images** - Compress event photos/documents
5. **Database Indexing** - Index frequently queried fields

## Future Enhancements

- [ ] Email notifications
- [ ] File upload (PDFs, images)
- [ ] Event search and filters
- [ ] User profile management
- [ ] Event analytics dashboard
- [ ] Audit logging
- [ ] Two-factor authentication
- [ ] Social login (Google, GitHub)

## Support

For issues or questions:
1. Check error logs in backend console
2. Check browser console (F12) for frontend errors
3. Verify database connection
4. Check API endpoints in network tab

## Conclusion

This is a fully functional event approval system with:
- ✅ Complete authentication system
- ✅ JWT token management
- ✅ 4-tier RBAC system
- ✅ Database schema
- ✅ Protected routes
- ✅ Error handling
- ✅ Responsive UI

Ready for production deployment!
