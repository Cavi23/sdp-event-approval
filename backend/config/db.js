const mysql = require('mysql2');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || 'NewPassword123',
  database: process.env.DB_NAME || 'event_app',
  port: process.env.DB_PORT || 3307,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test the connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error("❌ Database Connection Failed");
    console.error("Error code:", err.code);
    process.exit(1);
  } else {
    console.log("✅ Database Connected via Pool!");
    connection.release();
  }
});

module.exports = pool;













