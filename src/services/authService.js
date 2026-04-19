import { ROLES } from "../utils/roles";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const login = async (email, password) => {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok && data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("email", email);
      if (data.avatar_url) localStorage.setItem("avatar_url", data.avatar_url);
      return { success: true, role: data.role, token: data.token, avatar_url: data.avatar_url };
    } else {
      return { success: false, message: data.message || "Login failed" };
    }
  } catch (error) {
    console.error("Login service error:", error);
    return { success: false, message: `Network error: ${error.message}. Please check if the backend is running.` };
  }
};

export const signup = async (email, password, role) => {
  try {
    const response = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password, role }),
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, message: data.message };
    } else {
      return { success: false, message: data.message || "Signup failed" };
    }
  } catch (error) {
    console.error("Signup service error:", error);
    return { success: false, message: `Network error: ${error.message}. Please check if the backend is running.` };
  }
};

export const getRole = () => localStorage.getItem("role");

export const getToken = () => localStorage.getItem("token");

export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  localStorage.removeItem("email");
  localStorage.removeItem("avatar_url");
};

