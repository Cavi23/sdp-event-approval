const mysql = require('mysql2/promise');
require('dotenv').config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || 'NewPassword123',
  port: process.env.DB_PORT || 3307,
  database: process.env.DB_NAME || 'event_app'
};

async function createAuditLogsTable() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    console.log('✅ Connected to MySQL');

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

    await connection.query(auditLogsTable);
    console.log('✅ Audit Logs table created successfully');

    await connection.end();
  } catch (error) {
    console.error('❌ Error creating audit logs table:', error);
    process.exit(1);
  }
}

createAuditLogsTable();
