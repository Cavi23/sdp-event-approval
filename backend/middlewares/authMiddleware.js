const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";
console.log("Auth Middleware: JWT Secret initialized (using " + (process.env.JWT_SECRET ? "env" : "default") + ")");

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader)
    return res.status(401).json({ message: "Authorization header missing" });

  // Expected format: Bearer TOKEN
  const token = authHeader.split(" ")[1];

  if (!token) {
    console.error("Auth Middleware: Token missing from header");
    return res.status(401).json({ message: "Token missing" });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.error("Auth Middleware: JWT Verify Error:", err.message);
      return res.status(401).json({
        message: "DEBUG-V2: Invalid or expired token",
        error: err.message,
        tip: "If you see DEBUG-V2, you are on the new code. If not, your server is old."
      });
    }

    console.log("Auth Middleware: Token verified for user:", decoded.id);
    req.user = decoded; // { id, role }
    next();
  });
};

module.exports = verifyToken;

