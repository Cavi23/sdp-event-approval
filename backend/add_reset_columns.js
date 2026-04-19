const mysql = require('mysql2');
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: "NewPassword123",
  port: 3307,
  database: 'event_app'
});

async function run() {
  const columns = [
    "ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) DEFAULT NULL",
    "ALTER TABLE users ADD COLUMN reset_token_expiry DATETIME DEFAULT NULL"
  ];

  for (const query of columns) {
    try {
      await connection.promise().query(query);
      console.log(`✅ Success: ${query}`);
    } catch (err) {
      if (err.errno === 1060) {
        console.log(`ℹ️ Column already exists for: ${query}`);
      } else {
        console.error(`❌ Errors:`, err);
      }
    }
  }
  connection.end();
}

run();
