const db = require("./config/db");
require("dotenv").config();

db.query("SELECT event_date, venue, status FROM events LIMIT 5", (err, res) => {
    if (err) {
        console.error(err);
        process.exit(1);
    }
    console.log("Database results:");
    res.forEach(row => {
        console.log(`Date: ${row.event_date} (Type: ${typeof row.event_date})`);
        if (row.event_date instanceof Date) {
            console.log(`  ISO: ${row.event_date.toISOString()}`);
            console.log(`  UTC: ${row.event_date.toUTCString()}`);
            console.log(`  Local: ${row.event_date.toString()}`);
        }
    });
    process.exit(0);
});
