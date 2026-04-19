import React from "react";
import { useAuth } from "../context/AuthContext";

export default function Unauthorized() {
  const { user } = useAuth();

  return (
    <div className="unauthorized-container">
      <h1>Access Denied</h1>
      <p>You don't have permission to access this page.</p>
      <p>Your role: <strong>{user?.role}</strong></p>
      <a href="/dashboard">Go to Dashboard</a>
    </div>
  );
}
