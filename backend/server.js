const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

console.log("==========================================");
console.log("🚀 SERVER STARTING - VERSION 1.0.2-LOUD");
console.log("==========================================");
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const db = require("./config/db");

// Self-correction for status ENUM
db.query(`
  ALTER TABLE events MODIFY COLUMN status ENUM(
    'pending', 'approved', 'rejected', 'payment_required', 'waitlisted', 'payment_uploaded', 'maintenance'
  ) DEFAULT 'pending'
`, (err) => {
  if (err) console.log("ℹ️ Event status update skipped.");
  else console.log("✅ Event status ENUM verified/updated.");
});

// Safe Column Migration for Users Table
db.query("DESCRIBE users", (err, rows) => {
  if (err) return console.error("❌ Error checking users table:", err.message);
  
  const columns = rows.map(r => r.Field);
  
  if (!columns.includes('is_verified')) {
    db.query("ALTER TABLE users ADD COLUMN is_verified TINYINT(1) DEFAULT 0", (err) => {
      if (err) console.error("❌ Failed to add is_verified:", err.message);
      else console.log("✅ Added is_verified column.");
    });
  }
  
  if (!columns.includes('verification_token')) {
    db.query("ALTER TABLE users ADD COLUMN verification_token VARCHAR(255)", (err) => {
      if (err) console.error("❌ Failed to add verification_token:", err.message);
      else {
        console.log("✅ Added verification_token column.");
        // One-time update: Verify existing users
        db.query("UPDATE users SET is_verified = 1 WHERE verification_token IS NULL", () => {
          console.log("✅ Existing accounts have been pre-verified.");
        });
      }
    });
  } else {
     // Migration for cases where column existed but users weren't updated
     db.query("UPDATE users SET is_verified = 1 WHERE verification_token IS NULL AND is_verified = 0", () => {
        console.log("✅ System check: Existing accounts are verified.");
     });
  }
});

// Ensure emergency_requests table exists
db.query(`
  CREATE TABLE IF NOT EXISTS emergency_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    event_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    admin_feedback TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`, (err) => {
  if (err) console.error("❌ Error ensuring emergency_requests table:", err.message);
  else console.log("✅ Emergency Requests table verified.");
});

// Ensure blocked_dates table exists
db.query(`
  CREATE TABLE IF NOT EXISTS blocked_dates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    blocked_date DATE NOT NULL,
    venue VARCHAR(50) NOT NULL,
    reason TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) console.error("❌ Error ensuring blocked_dates table:", err.message);
  else console.log("✅ Blocked Dates table verified.");
});

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const userRoutes = require("./routes/userRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reports", reportRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ message: "Server is running 🚀", version: "1.0.1-fixed-jwt" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  res.status(500).json({ message: "Internal server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
});

