const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || 'NewPassword123',
    database: process.env.DB_NAME || 'event_app',
    port: process.env.DB_PORT || 3307
});

connection.connect((err) => {
    if (err) {
        console.error("❌ Connection failed:", err);
        process.exit(1);
    }
    connection.query('SELECT id, email, role, avatar_url FROM users', (err, results) => {
        if (err) {
            console.error("❌ Query failed:", err);
            process.exit(1);
        }
        console.log("Users in database:", JSON.stringify(results, null, 2));
        connection.end();
    });
});
