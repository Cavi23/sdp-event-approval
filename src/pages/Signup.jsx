import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { useNotification } from "../context/NotificationContext";
import "../styles/Signup.css";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("student");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { signup } = useAuth();
  const { showNotification } = useNotification();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      showNotification("Passwords do not match", "warning");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      showNotification("Password must be at least 6 characters", "warning");
      return;
    }

    const emailLower = email.toLowerCase();
    if (role === "staff" && !emailLower.includes("staff")) {
      setError("Staff role requires a staff email (must contain 'staff')");
      showNotification("Staff role requires a staff email", "warning");
      return;
    }
    if (role === "student" && !emailLower.includes("student")) {
      setError("Student role requires a student email (must contain 'student')");
      showNotification("Student role requires a student email", "warning");
      return;
    }

    setIsLoading(true);

    try {
      const result = await signup(email, password, role);
      if (result.success) {
        setSuccess("Registration successful! Please check your email inbox to verify your account before logging in.");
        showNotification("Check your email for verification!", "success");
        // No automatic redirect, user must check email
      } else {
        setError(result.message || "Registration failed");
        showNotification(result.message || "Registration failed", "error");
      }
    } catch (err) {
      console.error("Signup Component Error:", err);
      setError(err.message);
      showNotification(err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="signup-container">
      <div className="signup-box">
        <h2>Sign Up</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
          <input
            type="password"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            disabled={isLoading}
          />
          <div className="role-selector-group">
            <label className="role-label">Registering as:</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={isLoading}
              className="role-select"
            >
              <option value="student">Student</option>
              <option value="staff">Staff</option>
            </select>
            <p className="role-hint">
              {role === 'staff' 
                ? "💡 Staff accounts require a staff email (must contain 'staff')." 
                : "💡 Student accounts require a student email (must contain 'student')."}
            </p>
          </div>
          <button type="submit" disabled={isLoading}>
            {isLoading ? "Signing up..." : "Sign Up"}
          </button>
        </form>
        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
