const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', // default for XAMPP
  database: 'sdp_event'
});

const createTableQuery = `
CREATE TABLE IF NOT EXISTS blocked_dates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    blocked_date DATE NOT NULL,
    venue VARCHAR(50) NOT NULL, -- "Both", "A4 Multimedia Room", "A8 Auditorium"
    reason TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

db.query(createTableQuery, (err) => {
  if (err) {
    console.error("Error creating table:", err);
    process.exit(1);
  }
  console.log("Table 'blocked_dates' created or already exists.");
  process.exit(0);
});
