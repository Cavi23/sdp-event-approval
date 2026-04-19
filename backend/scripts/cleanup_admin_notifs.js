const db = require('../config/db');

const cleanup = () => {
    console.log("🧹 Cleaning up old Admin notifications...");
    
    // Find admin IDs
    db.query("SELECT id FROM users WHERE role = 'admin'", (err, admins) => {
        if (err || admins.length === 0) {
            console.log("No admins found or error.");
            process.exit(0);
        }
        
        const adminIds = admins.map(a => a.id);
        
        // Delete all notifications for these IDs
        db.query("DELETE FROM notifications WHERE user_id IN (?)", [adminIds], (delErr, result) => {
            if (delErr) {
                console.error("❌ Cleanup failed:", delErr.message);
                process.exit(1);
            }
            console.log(`✅ Successfully removed ${result.affectedRows} legacy notifications for Administrative accounts.`);
            process.exit(0);
        });
    });
};

cleanup();
