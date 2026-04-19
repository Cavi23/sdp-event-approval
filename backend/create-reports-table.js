const mysql = require('mysql2');
require('dotenv').config({ path: './backend/.env' });

const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || 'NewPassword123',
  database: process.env.DB_NAME || 'event_app',
  port: process.env.DB_PORT || 3307
});

const createReportsTable = `
  CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    issue_type VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`;

connection.connect((err) => {
  if (err) {
    console.error("❌ Database Connection Failed:", err);
    process.exit(1);
  }
  
  connection.query(createReportsTable, (err) => {
    if (err) {
      console.error("❌ Error creating reports table:", err);
    } else {
      console.log("✅ Reports table ready");
    }
    connection.end();
  });
});
