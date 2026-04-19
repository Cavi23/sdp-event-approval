const mysql = require('mysql2');

// Connect to MySQL server (without selecting database)
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: "NewPassword123",
  port: 3307
});

connection.connect((err) => {
  if (err) {
    console.error("❌ Connection to MySQL failed:", err);
    process.exit(1);
  }
  console.log("✅ Connected to MySQL server");

  // Create database if it doesn't exist
  connection.query(`CREATE DATABASE IF NOT EXISTS event_app`, (err) => {
    if (err) {
      console.error("❌ Error creating database:", err);
      process.exit(1);
    }
    console.log("✅ Database 'event_app' ready");

    // Select the database
    connection.query(`USE event_app`, (err) => {
      if (err) {
        console.error("❌ Error selecting database:", err);
        process.exit(1);
      }

      // Create users table
      const usersTable = `
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          role ENUM('admin', 'staff', 'student') NOT NULL DEFAULT 'student',
          avatar_url VARCHAR(255) NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `;

      connection.query(usersTable, (err) => {
        if (err) {
          console.error("❌ Error creating users table:", err);
          process.exit(1);
        }
        console.log("✅ Users table ready");

        // Create events table
        const eventsTable = `
          CREATE TABLE IF NOT EXISTS events (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            organizer_id INT NOT NULL,
            event_date DATE NOT NULL,
            event_time TIME,
            venue VARCHAR(255),
            status ENUM('pending', 'approved', 'rejected', 'payment_required', 'waitlisted', 'payment_uploaded', 'maintenance') DEFAULT 'pending',
            payment_status ENUM('unpaid', 'paid') DEFAULT 'unpaid',
            payment_method ENUM('online', 'pdf') NULL,
            payment_pdf_path VARCHAR(255) NULL,
            organization_approval_path VARCHAR(255) NULL,
            total_amount DECIMAL(10, 2) DEFAULT 0.00,
            audience_count INT DEFAULT 0,
            admin_feedback TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (organizer_id) REFERENCES users(id)
          )
        `;

        connection.query(eventsTable, (err) => {
          if (err) {
            console.error("❌ Error creating events table:", err);
            process.exit(1);
          }
          console.log("✅ Events table ready");

          // Create approvals table
          const approvalsTable = `
            CREATE TABLE IF NOT EXISTS approvals (
              id INT AUTO_INCREMENT PRIMARY KEY,
              event_id INT NOT NULL,
              approver_id INT NOT NULL,
              status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
              comments TEXT,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              FOREIGN KEY (event_id) REFERENCES events(id),
              FOREIGN KEY (approver_id) REFERENCES users(id)
            )
          `;

          connection.query(approvalsTable, (err) => {
            if (err) {
              console.error("❌ Error creating approvals table:", err);
              process.exit(1);
            }
            console.log("✅ Approvals table ready");

            // Create notifications table
            const notificationsTable = `
              CREATE TABLE IF NOT EXISTS notifications (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                message TEXT NOT NULL,
                is_read BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
              )
            `;

            connection.query(notificationsTable, (err) => {
              if (err) {
                console.error("❌ Error creating notifications table:", err);
                process.exit(1);
              }
              console.log("✅ Notifications table ready");

              // Create emergency_requests table
              const emergencyRequestsTable = `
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

              connection.query(emergencyRequestsTable, (err) => {
                if (err) {
                  console.error("❌ Error creating emergency_requests table:", err);
                  process.exit(1);
                }
                console.log("✅ Emergency Requests table ready");

                // Create audit_logs table
                const auditLogsTable = `
                CREATE TABLE IF NOT EXISTS audit_logs (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  user_id INT NOT NULL,
                  action VARCHAR(255) NOT NULL,
                  target_type VARCHAR(50) NOT NULL,
                  target_id INT NOT NULL,
                  old_values JSON,
                  new_values JSON,
                  details TEXT,
                  ip_address VARCHAR(45),
                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                  FOREIGN KEY (user_id) REFERENCES users(id)
                )
              `;

              connection.query(auditLogsTable, (err) => {
                if (err) {
                  console.error("❌ Error creating audit logs table:", err);
                  process.exit(1);
                }
                console.log("✅ Audit logs table ready");

                // Seed default users if they don't exist
                const bcrypt = require('bcryptjs');
                const adminPass = bcrypt.hashSync('admin123', 10);
                const staffPass = bcrypt.hashSync('staff123', 10);
                const studentPass = bcrypt.hashSync('student123', 10);

                const seedUsers = `
                  INSERT IGNORE INTO users (email, password, role) VALUES 
                  ('admin@event.com', '${adminPass}', 'admin'),
                  ('staff@event.com', '${staffPass}', 'staff'),
                  ('student@event.com', '${studentPass}', 'student')
                `;

                connection.query(seedUsers, (seedErr) => {
                  if (seedErr) console.error("❌ Error seeding users:", seedErr);
                  else console.log("✅ Default users seeded");
                  
                  console.log("\n✅ Database initialization complete!");
                  connection.end();
                });
                });
              });
            });
          });
        });
      });
    });
  });
});
