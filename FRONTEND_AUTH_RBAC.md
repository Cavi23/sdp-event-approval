# Frontend Authentication & RBAC Implementation

## Overview
The frontend has been fully refactored with:
- **Centralized Authentication Context** using React Context API
- **JWT Token Management** with localStorage persistence
- **Role-Based Access Control (RBAC)** for 4 user roles
- **Protected Routes** with automatic redirects
- **Comprehensive UI Components** for each role

## Architecture

### 1. Authentication Context (`src/context/AuthContext.js`)
Central state management for authentication using React Context API.

**Key Features:**
- Global auth state (user, token, loading, error)
- `useAuth()` hook for easy access across components
- Async login/signup/logout methods
- Automatic token and role persistence

```javascript
const { 
  user,           // { email, role }
  token,          // JWT token
  isAuthenticated,// boolean
  userRole,       // "admin", "organizer", "staff", "student"
  login,          // async login function
  signup,         // async signup function
  logout          // logout function
} = useAuth();
```

### 2. Protected Route Components (`src/components/ProtectedRoutes.jsx`)

**ProtectedRoute:** Requires authentication
```javascript
<ProtectedRoute>
  <Dashboard />
</ProtectedRoute>
```

**RoleProtectedRoute:** Requires specific role(s)
```javascript
<RoleProtectedRoute allowedRoles={["admin", "organizer"]}>
  <AdminDashboard />
</RoleProtectedRoute>
```

**PublicRoute:** Redirects authenticated users away
```javascript
<PublicRoute>
  <Login />
</PublicRoute>
```

### 3. User Roles & Permissions

| Role | Path | Features |
|------|------|----------|
| **Admin** | `/admin/dashboard` | View all events, Approve/Reject events, Manage users |
| **Organizer** | `/organizer/dashboard` | Submit events, View own events, Track approvals |
| **Staff** | `/staff/dashboard` | View approved events, Manage logistics |
| **Student** | `/student/dashboard` | Browse approved events |

### 4. Service Layer

All services now use JWT tokens in Authorization headers:

```javascript
const headers = {
  "Authorization": `Bearer ${token}`,
  "Content-Type": "application/json"
};
```

**Services:**
- `authService.js` - Login, signup, logout
- `eventService.js` - Event CRUD operations
- `notificationService.js` - Send/receive notifications

## File Structure

```
src/
├── context/
│   └── AuthContext.js              # Auth state management
├── components/
│   ├── ProtectedRoutes.jsx         # Route protection logic
│   ├── Navbar.jsx                  # Navigation with auth state
│   ├── StatusBadge.jsx
│   └── Calender.jsx
├── pages/
│   ├── Login.jsx                   # Login page
│   ├── Signup.jsx                  # Registration page
│   ├── Dashboard.jsx               # Main dashboard with role-based links
│   ├── Home.jsx
│   ├── OrganizerDashboard.jsx      # Organizer-only dashboard
│   ├── StaffDashboard.jsx          # Staff-only dashboard
│   ├── StudentDashboard.jsx        # Student-only dashboard
│   └── Unauthorized.jsx            # Access denied page
├── admin/
│   ├── AdminLogin.js               # Admin login
│   └── AdminDashboard.js           # Admin dashboard with event management
├── services/
│   ├── authService.js              # Backend API calls for auth
│   ├── eventService.js             # Backend API calls for events
│   └── notificationService.js      # Backend API calls for notifications
├── styles/
│   ├── Login.css
│   ├── Signup.css
│   └── Navbar.css
└── utils/
    └── roles.js                    # Role constants and permissions
```

## Usage Examples

### Login Flow
```javascript
import { useAuth } from "../context/AuthContext";

function LoginForm() {
  const { login } = useAuth();
  
  const handleSubmit = async (email, password) => {
    const result = await login(email, password);
    if (result.success) {
      navigate(`/${result.role}/dashboard`);
    }
  };
}
```

### Protecting Routes
```javascript
import { RoleProtectedRoute } from "./components/ProtectedRoutes";

<Routes>
  <Route
    path="/admin/dashboard"
    element={
      <RoleProtectedRoute allowedRoles={["admin"]}>
        <AdminDashboard />
      </RoleProtectedRoute>
    }
  />
</Routes>
```

### Using Auth Context in Components
```javascript
function UserInfo() {
  const { user, userRole, logout } = useAuth();
  
  return (
    <div>
      <p>{user?.email}</p>
      <p>Role: {userRole}</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### API Calls with Token
```javascript
const { token } = useAuth();

const response = await fetch(`${API_URL}/admin/events`, {
  method: "GET",
  headers: {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json"
  }
});
```

## Environment Variables

Create `.env` file in project root:
```
REACT_APP_API_URL=http://localhost:5000/api
```

## Flow Diagrams

### Authentication Flow
```
1. User visits app → Check localStorage for token
2. If token exists → Restore user state, show authenticated UI
3. If no token → Show login/signup pages
4. User logs in → Backend validates & returns JWT
5. Store token & role in localStorage + Context
6. Redirect to role-based dashboard
```

### Protected Route Flow
```
Route Accessed
    ↓
Check is Authenticated
    ├→ Yes → Check role matches
    │         ├→ Yes → Render component
    │         └→ No → Redirect to /unauthorized
    └→ No → Redirect to /login
```

## Key Features

✅ **Persistent Authentication**
- Token saved in localStorage
- Automatically restored on page refresh

✅ **Global Auth State**
- useAuth() hook available in any component
- No prop drilling needed

✅ **Automatic Redirects**
- Unauthenticated users → /login
- Wrong role → /unauthorized
- Authenticated users on /login → /dashboard

✅ **Role-Based Dashboards**
- Each role has its own dashboard
- Different features and permissions per role

✅ **Error Handling**
- Failed login shows error message
- API errors are caught and displayed
- Loading states during async operations

✅ **Responsive Design**
- Mobile-friendly login/signup forms
- Responsive navbar

## Testing

### Create Test Users
1. Go to `/signup`
2. Register with:
   - Email: `admin@test.com`, Role: `admin`
   - Email: `organizer@test.com`, Role: `organizer`
   - Email: `staff@test.com`, Role: `staff`
   - Email: `student@test.com`, Role: `student`

### Test Access Control
1. Login as different roles
2. Try accessing routes you don't have access to
3. Should redirect to `/unauthorized`

## Troubleshooting

**Issue:** "useAuth must be used within AuthProvider"
- **Solution:** Ensure AuthProvider wraps your app in mainRouter.js

**Issue:** Token not persisting after refresh
- **Solution:** Check localStorage - should have `token` and `role` keys

**Issue:** API calls returning 401 Unauthorized
- **Solution:** Check backend JWT_SECRET matches between backend and token verification

**Issue:** Redirecting to login even when logged in
- **Solution:** Check if token is expired (24 hours)

## Next Steps

1. ✅ Implement role-based dashboards
2. ✅ Add protected API routes
3. Add file upload for event documents
4. Add event filtering and search
5. Add email notifications
6. Add user profile management
