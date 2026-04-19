const mysql = require('mysql2');
const bcrypt = require('bcryptjs');

// Connect to MySQL
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'NewPassword123',
  port: 3307,
  database: 'event_app'
});

connection.connect((err) => {
  if (err) {
    console.error("❌ Connection failed:", err);
    process.exit(1);
  }
  console.log("✅ Connected to MySQL");

  // Test user data
  const testUsers = [
    { email: 'admin@test.com', password: 'Admin@123', role: 'admin' },
    // Staff users
    { email: 'staff@test.com', password: 'Staff@123', role: 'staff' },
    { email: 'staff2@test.com', password: 'Staff2@123', role: 'staff' },
    { email: 'staff3@test.com', password: 'Staff3@123', role: 'staff' },
    // Student users
    { email: 'student@test.com', password: 'Student@123', role: 'student' },
    { email: 'student2@test.com', password: 'Student2@123', role: 'student' },
    { email: 'student3@test.com', password: 'Student3@123', role: 'student' }
  ];

  let completed = 0;

  testUsers.forEach((user) => {
    // Hash password
    bcrypt.hash(user.password, 8, (err, hashedPassword) => {
      if (err) {
        console.error(`❌ Error hashing password for ${user.email}:`, err);
        return;
      }

      // Insert user
      const query = 'INSERT INTO users (email, password, role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE password=VALUES(password), role=VALUES(role)';
      connection.query(query, [user.email, hashedPassword, user.role], (err) => {
        if (err) {
          console.error(`❌ Error inserting ${user.email}:`, err);
          return;
        }
        console.log(`✅ ${user.role.toUpperCase()} - Email: ${user.email}, Password: ${user.password}`);
        completed++;

        if (completed === testUsers.length) {
          console.log("\n✅ All test users seeded successfully!");
          connection.end();
        }
      });
    });
  });
});
