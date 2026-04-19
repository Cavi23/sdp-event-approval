const mysql = require('mysql2');
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: "NewPassword123",
  port: 3307,
  database: 'event_app'
});

connection.query(`ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255) DEFAULT NULL`, (err) => {
  if (err) {
    if (err.errno === 1060) {
      console.log("✅ Column already exists.");
    } else {
      console.error("❌ Error altering table:", err);
      process.exit(1);
    }
  } else {
    console.log("✅ Column avatar_url added to users table");
  }
  connection.end();
  process.exit(0);
});
