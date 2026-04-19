import React, { createContext, useContext, useState, useEffect } from "react";
import { login, signup, logout, getToken, getRole } from "../services/authService";

// Create Auth Context
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth from localStorage on mount
  useEffect(() => {
    const savedToken = getToken();
    const savedRole = getRole();
    const savedEmail = localStorage.getItem("email");
    const savedAvatar = localStorage.getItem("avatar_url");

    if (savedToken && savedRole && savedEmail) {
      setUser({ email: savedEmail, role: savedRole, avatar_url: savedAvatar });
      setToken(savedToken);
    }
    setLoading(false);
  }, []);

  const handleLogin = async (email, password) => {
    try {
      setError(null);
      const result = await login(email, password);

      if (result.success) {
        setUser({ email, role: result.role, avatar_url: result.avatar_url });
        setToken(result.token);
        localStorage.setItem("email", email);
        if (result.avatar_url) localStorage.setItem("avatar_url", result.avatar_url);
        else localStorage.removeItem("avatar_url");
        
        return { success: true, role: result.role };
      } else {
        setError(result.message || "Login failed");
        return { success: false, message: result.message };
      }
    } catch (err) {
      setError("Login error: " + err.message);
      return { success: false, message: err.message };
    }
  };

  const handleSignup = async (email, password, role) => {
    try {
      setError(null);
      const result = await signup(email, password, role);

      if (result.success) {
        return { success: true, message: result.message };
      } else {
        setError(result.message || "Signup failed");
        return { success: false, message: result.message };
      }
    } catch (err) {
      setError("Signup error: " + err.message);
      return { success: false, message: err.message };
    }
  };

  const handleLogout = () => {
    logout();
    setUser(null);
    setToken(null);
    setError(null);
  };

  const updateUser = (updates) => {
    setUser(prev => {
      const newUser = { ...prev, ...updates };
      if (updates.email) localStorage.setItem("email", updates.email);
      if (updates.avatar_url) localStorage.setItem("avatar_url", updates.avatar_url);
      return newUser;
    });
  };

  const isAuthenticated = !!token && !!user;
  const userRole = user?.role;

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated,
    userRole,
    login: handleLogin,
    signup: handleSignup,
    logout: handleLogout,
    updateUser: updateUser,
    completeVerificationLogin: (data) => {
        setUser({ email: data.email, role: data.role, avatar_url: data.avatar_url });
        setToken(data.token);
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("email", data.email);
        if (data.avatar_url) localStorage.setItem("avatar_url", data.avatar_url);
    }
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook to use Auth Context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
