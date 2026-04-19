const db = require("./config/db");
require("dotenv").config();

const VENUES = ["A4 Multimedia Room", "A8 Auditorium"];
const STATUSES = ["approved", "pending"];

const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const seedRandom = async () => {
    console.log("🎲 Randomizing calendar dates for the next 30 days...");

    try {
        // Find a valid user ID for randomization
        const users = await new Promise((resolve, reject) => {
            db.query("SELECT id FROM users LIMIT 1", (err, res) => {
                if (err) reject(err); else resolve(res);
            });
        });
        const validId = users.length > 0 ? users[0].id : 1;
        console.log(`Using organizer_id: ${validId} for mock events.`);

        // 1. Clear existing events for fresh randomization
        await new Promise((resolve, reject) => {
            db.query("DELETE FROM events WHERE description = 'Randomly generated for demo'", (err, res) => {
                if (err) reject(err);
                else resolve(res);
            });
        });
        console.log("🧹 Cleared old demo events.");

        const today = new Date();
        const eventPromises = [];

        // Generate 10 days with BOTH venues taken (Blocked/Red)
        for (let i = 0; i < 10; i++) {
            const randomDaysAhead = getRandomInt(0, 30);
            const eventDate = new Date();
            eventDate.setDate(today.getDate() + randomDaysAhead);
            const dateStr = eventDate.toISOString().split('T')[0];

            VENUES.forEach(venue => {
                const status = STATUSES[getRandomInt(0, 1)];
                eventPromises.push(insertEvent(`Blocked Demo (${status})`, dateStr, venue, status, validId));
            });
        }

        // Generate 10 days with ONLY ONE venue taken (Partially Available/Yellow)
        for (let i = 0; i < 10; i++) {
            const randomDaysAhead = getRandomInt(0, 30);
            const eventDate = new Date();
            eventDate.setDate(today.getDate() + randomDaysAhead);
            const dateStr = eventDate.toISOString().split('T')[0];

            const venue = VENUES[getRandomInt(0, 1)];
            const status = STATUSES[getRandomInt(0, 1)];
            eventPromises.push(insertEvent(`Partial Demo (${status})`, dateStr, venue, status, validId));
        }

        await Promise.all(eventPromises);
        console.log("✅ Randomization complete! Check your calendar.");
        process.exit(0);

    } catch (err) {
        console.error("❌ Error during randomization:", err);
        process.exit(1);
    }
};

const insertEvent = (title, date, venue, status, organizerId) => {
    return new Promise((resolve, reject) => {
        const query = `
            INSERT INTO events (title, description, organizer_id, event_date, event_time, venue, status, payment_status, audience_count, total_amount, organization_approval_path, payment_pdf_path)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?)
        `;
        const randomAmount = getRandomInt(100, 500) * 10;
        // Mock PDF filenames from uploads folder
        const mockApproval = "organizationApproval-1773292215046-273493632.pdf";
        const mockPayment = "payment-1773292215146-561515861.pdf";

        db.query(query, [
            title, 
            "Randomly generated for demo", 
            organizerId, 
            date, 
            "10:00:00", 
            venue, 
            status, 
            getRandomInt(50, 150), 
            randomAmount,
            mockApproval,
            mockPayment
        ], (err, res) => {
            if (err) reject(err);
            else {
                console.log(`Inserted: ${venue} on ${date} [${status}] with amount ${randomAmount}`);
                resolve(res);
            }
        });
    });
};

seedRandom();
