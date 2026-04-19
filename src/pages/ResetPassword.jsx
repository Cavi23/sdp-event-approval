import React, { useState } from "react";
import axios from "axios";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useNotification } from "../context/NotificationContext";
import "../styles/Login.css";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const emailFromUrl = searchParams.get("email") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      showNotification("Passwords do not match", "warning");
      return;
    }

    if (newPassword.length < 6) {
      showNotification("Password must be at least 6 characters", "warning");
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post("http://localhost:5000/api/auth/reset-password", {
        token,
        newPassword
      });
      showNotification(response.data.message, "success");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      const errMsg = err.response?.data?.message || "Failed to reset password";
      showNotification(errMsg, "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h2>Invalid Link</h2>
          <p>This password reset link is invalid or has expired.</p>
          <Link to="/forgot-password" style={{ color: '#4f8cff' }}>Request a new link</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="login-box">
        <h2>Reset Password</h2>
        <p className="hint-text">Choose a new password for your account.</p>
        
        <form onSubmit={handleSubmit} autoComplete="off">
          <input
            type="email"
            value={emailFromUrl}
            readOnly
            disabled
            style={{ backgroundColor: '#f5f5f5', color: '#666', border: '1px solid #ddd' }}
            autoComplete="username"
            placeholder="Account Email"
          />
          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="new-password"
          />
          <input
            type="password"
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
            autoComplete="new-password"
          />
          <button type="submit" disabled={isLoading}>
            {isLoading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
