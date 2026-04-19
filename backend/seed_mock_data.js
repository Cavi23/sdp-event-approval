const mysql = require('mysql2');
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'NewPassword123',
    database: 'event_app',
    port: 3307
});

const today = new Date();
const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);
const nextWeek = new Date(today);
nextWeek.setDate(today.getDate() + 7);

const formatDate = (d) => d.toISOString().split('T')[0];

const mockEvents = [
    // Two events on tomorrow -> Should be BLOCKED (Red)
    {
        organizer_id: 1,
        title: "Multimedia Workshop",
        description: "Training session",
        event_date: formatDate(tomorrow),
        venue: "A4 Multimedia Room",
        status: "approved"
    },
    {
        organizer_id: 1,
        title: "Large Scale Lecture",
        description: "Guest lecture",
        event_date: formatDate(tomorrow),
        venue: "A8 Auditorium",
        status: "pending"
    },
    // One event next week -> Should be PENDING (Yellow)
    {
        organizer_id: 1,
        title: "Faculty Meeting",
        description: "Monthly staff meeting",
        event_date: formatDate(nextWeek),
        venue: "A8 Auditorium",
        status: "approved"
    }
];

db.connect(err => {
    if (err) throw err;
    console.log("Connected to database.");

    // Clear existing events for a clean test
    db.query("DELETE FROM events", (err) => {
        if (err) throw err;
        console.log("Cleared old events.");

        let completed = 0;
        mockEvents.forEach(ev => {
            db.query("INSERT INTO events SET ?", ev, (err) => {
                if (err) throw err;
                completed++;
                if (completed === mockEvents.length) {
                    console.log("Mock data inserted successfully!");
                    db.end();
                    process.exit();
                }
            });
        });
    });
});
