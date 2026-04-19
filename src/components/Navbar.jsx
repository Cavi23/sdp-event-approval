import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getRoleColor = (role) => {
    const colors = {
      admin: "#ff6b6b",
      staff: "#45b7d1",
      student: "#4CAF50",
    };
    return colors[role] || "#333";
  };

  return (
    <nav className="navbar" style={{
      padding: "20px 40px",
      background: "rgba(255, 255, 255, 0.8)",
      backdropFilter: "blur(10px)",
      color: "var(--text-dark)",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      position: "sticky",
      top: 0,
      zIndex: 1000,
      borderBottom: "1px solid var(--glass-border)"
    }}>
      <div>
        <Link to="/" style={{ color: "var(--primary)", textDecoration: "none", fontSize: "22px", fontWeight: "800" }}>
          UOK IM Department Event Portal
        </Link>
      </div>

      {isAuthenticated && user ? (
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <Link
            to="/dashboard"
            style={{
              color: "var(--text-dark)",
              textDecoration: "none",
              fontWeight: "600",
              fontSize: "15px"
            }}
          >
            Dashboard
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <NotificationBell />
            <Link to="/profile" style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-dark)", textDecoration: "none", fontWeight: "600", fontSize: "15px", marginRight: "10px" }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: getRoleColor(user.role),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '14px',
                overflow: 'hidden'
              }}>
                {user.avatar_url ? (
                  <img src={`http://localhost:5000/uploads/${user.avatar_url}`} alt="PFP" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  user.email.charAt(0).toUpperCase()
                )}
              </div>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {user.email.split('@')[0]}
                {user.role === 'admin' && (
                  <span title="Verified Administrator" style={{ color: '#1DA1F2', fontSize: '14px' }}>
                    ✔
                  </span>
                )}
              </span>
            </Link>
            <span
              style={{
                backgroundColor: getRoleColor(user.role),
                padding: "5px 10px",
                borderRadius: "5px",
                fontSize: "12px",
                fontWeight: "bold",
              }}
            >
              {user.role.toUpperCase()}
            </span>
            <button
              onClick={handleLogout}
              style={{
                padding: "8px 15px",
                backgroundColor: "#ff6b6b",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: "15px" }}>
          <button
            onClick={() => navigate("/login")}
            style={{
              padding: "10px 24px",
              backgroundColor: "transparent",
              color: "var(--primary)",
              border: "2px solid var(--primary)",
              borderRadius: "50px",
              fontWeight: "600",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            Login
          </button>
          <button
            onClick={() => navigate("/signup")}
            style={{
              padding: "10px 24px",
              backgroundColor: "var(--primary)",
              color: "white",
              border: "none",
              borderRadius: "50px",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 4px 15px rgba(79, 140, 255, 0.3)",
              transition: "all 0.2s"
            }}
          >
            Sign Up
          </button>
        </div>
      )}
    </nav>
  );
}
