const db = require('../config/db');

const migrate = () => {
    console.log("🚀 Starting Notification migration...");

    // 1. Add waitlisted/payment_required to enum (re-running just in case)
    const alterEnum = "ALTER TABLE events MODIFY COLUMN status ENUM('pending', 'approved', 'rejected', 'payment_required', 'waitlisted') DEFAULT 'pending'";
    
    // 2. Add last_notified_at to events to track hourly reminders
    const addLastNotified = "ALTER TABLE events ADD COLUMN last_notified_at TIMESTAMP NULL DEFAULT NULL";
    
    // 3. Mark notifications as read column (re-check)
    const alterNotif = "ALTER TABLE notifications MODIFY COLUMN is_read BOOLEAN DEFAULT FALSE";

    db.query(alterEnum, () => {
        db.query(addLastNotified, (err) => {
            if (err) console.error("⚠️ Column last_notified_at likely already exists or error:", err.message);
            
            db.query(alterNotif, (err) => {
                if (err) console.error("❌ Notification migration failed:", err.message);
                else console.log("✅ Database schema updated for notifications.");
                process.exit(0);
            });
        });
    });
};

migrate();
