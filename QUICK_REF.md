# 🚀 Quick Reference Guide

## Start Development

### Terminal 1 - Backend
```bash
cd backend
npm start
# Server runs on http://localhost:5000
```

### Terminal 2 - Frontend
```bash
npm start
# App runs on http://localhost:3000
```

## Build for Production

```bash
npm run build
# Creates optimized build in ./build/ folder
```

## Login Test Users

```
Email: admin@test.com
Password: password123
Role: admin
→ Access: /admin/dashboard

Email: organizer@test.com
Password: password123
Role: organizer
→ Access: /organizer/dashboard

Email: staff@test.com
Password: password123
Role: staff
→ Access: /staff/dashboard

Email: student@test.com
Password: password123
Role: student
→ Access: /student/dashboard
```

## API Endpoints

### Auth
- `POST /api/auth/login` - Login user
- `POST /api/auth/signup` - Register user
- `GET /api/health` - Health check

### Admin (requires admin role)
- `GET /api/admin/events` - Get all events
- `POST /api/admin/approve/:id` - Approve event
- `POST /api/admin/reject/:id` - Reject event

### Organizer/User (requires auth)
- `POST /api/users/submit` - Submit event
- `GET /api/users/events` - Get user's events
- `GET /api/users/notifications` - Get notifications

## Project Structure

```
root/
├── frontend (React + Auth + RBAC)
│   ├── src/
│   │   ├── context/ (Auth state)
│   │   ├── pages/ (Login, Signup, Dashboards)
│   │   ├── components/ (Protected routes, Navbar)
│   │   ├── services/ (API calls)
│   │   └── mainRouter.js
│   └── build/ (Production build)
│
└── backend (Node.js + Express + MySQL)
    ├── config/ (Database connection)
    ├── controllers/ (Business logic)
    ├── routes/ (API routes)
    ├── middlewares/ (Auth, role check)
    ├── server.js
    └── init-db.js
```

## Key Features

✅ User Registration & Login
✅ JWT Token Authentication
✅ 4-Role Based Access Control
✅ Protected Routes (UI & API)
✅ Event Submission & Approval
✅ Responsive UI
✅ Error Handling

## Database

MySQL running on **port 3307**

Tables:
- `users` - User accounts
- `events` - Event submissions
- `approvals` - Approval tracking

## Environment Variables

**.env** (Frontend)
```
REACT_APP_API_URL=http://localhost:5000/api
```

**backend/config/db.js** (Backend)
```
host: localhost
user: root
password: NewPassword123
database: event_app
port: 3307
```

## Useful Commands

```bash
# Frontend
npm install               # Install dependencies
npm start                # Development server
npm run build            # Production build
npm test                 # Run tests

# Backend
cd backend
npm install              # Install dependencies
npm start                # Start server
npm run dev              # With nodemon
npm run init-db          # Initialize database
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Can't login | Check backend is running on :5000 |
| 404 on API calls | Verify .env API_URL is correct |
| Blank frontend | Clear browser cache, check console |
| "User not found" | Create account via signup first |
| Token expired | Login again to get new token |

## Deploy to Production

1. Build frontend: `npm run build`
2. Copy `build/` folder to hosting
3. Deploy backend to server
4. Update `.env` with production API URL
5. Start backend service
6. Test all features

## Documentation Files

- `STATUS_REPORT.md` - Build & deployment status
- `BUILD_SUMMARY.md` - Build details
- `COMPLETE_SETUP_GUIDE.md` - Full system guide
- `FRONTEND_AUTH_RBAC.md` - Frontend architecture
- `IMPLEMENTATION_SUMMARY.md` - Implementation details
- `AUTHENTICATION_SETUP.md` - Backend auth guide

---

**System Status:** ✅ **PRODUCTION READY**

Last Updated: January 26, 2026
