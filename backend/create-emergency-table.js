const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: "NewPassword123",
  database: 'event_app',
  port: 3307
});

connection.connect((err) => {
  if (err) {
    console.error("Connection failed:", err);
    process.exit(1);
  }

  const emergencyTable = `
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
  `;

  connection.query(emergencyTable, (err) => {
    if (err) {
      console.error("Failed to create emergency table:", err);
    } else {
      console.log("✅ Emergency Requests table created.");
    }
    connection.end();
  });
});
