const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendVerificationEmail, sendPasswordResetEmail } = require("../utils/emailService");

const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";

// ================= SIGNUP =================
exports.signup = (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ message: "All fields are required" });
  }

  // Guard against unauthorized admin registration
  if (role === "admin") {
    return res.status(403).json({ message: "Unauthorized role registration" });
  }

  // Enforce role-based email patterns to prevent cross-selection fault
  const emailLower = email.toLowerCase();
  if (role === "staff" && !emailLower.includes("staff")) {
    return res.status(400).json({ message: "Staff role requires a valid staff email (must contain 'staff')." });
  }
  if (role === "student" && !emailLower.includes("student")) {
    return res.status(400).json({ message: "Student role requires a valid student email (must contain 'student')." });
  }

  const hash = bcrypt.hashSync(password, 8);
  const token = crypto.randomBytes(32).toString("hex");

  const query = "INSERT INTO users (email, password, role, verification_token, is_verified) VALUES (?,?,?,?,?)";

  db.query(query, [email, hash, role, token, 0], async (err) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Email already exists" });
      }
      return res.status(500).json({ message: "Database error", error: err });
    }

    try {
      await sendVerificationEmail(email, token);
      res.status(201).json({ message: "User registered! Please check your email to verify your account." });
    } catch (mailErr) {
      console.error("Mail Error:", mailErr);
      res.status(201).json({ message: "Registered, but failed to send verification email. Please contact support." });
    }
  });
};

// ================= LOGIN =================
exports.login = (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password required" });
  }

  db.query(
    "SELECT * FROM users WHERE email=?",
    [email],
    (err, result) => {
      if (err)
        return res.status(500).json({ message: "Database error", error: err });

      if (!result.length)
        return res.status(404).json({ message: "User not found" });

      const user = result[0];

      const isValid = bcrypt.compareSync(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid password" });
      }

      if (user.is_verified === 0) {
        return res.status(403).json({ message: "Account not verified. Please check your email." });
      }

      const token = jwt.sign(
        { id: user.id, role: user.role },
        JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.status(200).json({
        message: "Login successful",
        token,
        role: user.role,
        avatar_url: user.avatar_url,
        serverVersion: "1.0.1-fixed-jwt"
      });
    }
  );
};

// ================= VERIFY EMAIL =================
exports.verifyEmail = (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ message: "Verification token is required" });
  }

  db.query(
    "SELECT * FROM users WHERE verification_token=?",
    [token],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      if (!result.length) return res.status(400).json({ message: "Invalid or expired token" });

      const user = result[0];
      db.query(
        "UPDATE users SET is_verified=1, verification_token=NULL WHERE id=?",
        [user.id],
        (err) => {
          if (err) return res.status(500).json({ message: "Update failed", error: err });

          const autoToken = jwt.sign(
            { id: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: "1d" }
          );

          res.status(200).json({
            message: "Email verified successfully! Logging you in...",
            token: autoToken,
            role: user.role,
            email: user.email,
            avatar_url: user.avatar_url
          });
        }
      );
    }
  );
};

// ================= FORGOT PASSWORD =================
exports.forgotPassword = (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, result) => {
    if (err) return res.status(500).json({ message: "Database error", error: err });
    if (!result.length) {
      // For security, don't reveal if user exists. Just say "If email exists..."
      return res.status(200).json({ message: "If an account with that email exists, we have sent a reset link." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 3600000); // 1 hour from now

    db.query(
      "UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?",
      [token, expiry, email],
      async (err) => {
        if (err) return res.status(500).json({ message: "Failed to set reset token", error: err });

        try {
          await sendPasswordResetEmail(email, token);
          res.status(200).json({ message: "Reset link sent to your email." });
        } catch (mailErr) {
          console.error("Mail Error:", mailErr);
          res.status(500).json({ message: "Failed to send reset email." });
        }
      }
    );
  });
};

// ================= RESET PASSWORD =================
exports.resetPassword = (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({ message: "Token and new password are required" });
  }

  db.query(
    "SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()",
    [token],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      if (!result.length) {
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      const user = result[0];
      const hash = bcrypt.hashSync(newPassword, 8);

      db.query(
        "UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?",
        [hash, user.id],
        (err) => {
          if (err) return res.status(500).json({ message: "Update failed", error: err });
          res.status(200).json({ message: "Password updated successfully! You can now login." });
        }
      );
    }
  );
};
