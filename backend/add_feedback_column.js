const mysql = require('mysql2');
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: "NewPassword123",
  port: 3307,
  database: 'event_app'
});

connection.query(`ALTER TABLE events ADD COLUMN admin_feedback TEXT DEFAULT NULL`, (err) => {
  if (err) {
    if (err.errno === 1060) {
      console.log("✅ Column already exists.");
    } else {
      console.error("❌ Error altering table:", err);
      process.exit(1);
    }
  } else {
    console.log("✅ Column admin_feedback added to events table");
  }
  connection.end();
  process.exit(0);
});
