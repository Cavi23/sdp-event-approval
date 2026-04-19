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

  const alterQuery = `
    ALTER TABLE events MODIFY COLUMN status ENUM(
      'pending', 'approved', 'rejected', 'payment_required', 'waitlisted', 'payment_uploaded', 'maintenance'
    ) DEFAULT 'pending';
  `;

  connection.query(alterQuery, (err, result) => {
    if (err) {
      console.error("Failed to alter table:", err);
    } else {
      console.log("✅ Successfully updated event status ENUM to include new workflow states.");
    }
    connection.end();
  });
});
