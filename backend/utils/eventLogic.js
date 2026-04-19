const db = require('../config/db');

/**
 * Checks for the next waitlisted user for a specific slot and promotes them.
 */
const promoteWaitlisted = (eventDate, venue) => {
    // 1. Ensure date is in YYYY-MM-DD for consistency
    const formattedDate = new Date(eventDate).toISOString().split('T')[0];
    
    console.log(`🔍 Checking waitlist for ${venue} on ${formattedDate}...`);

    const findNextQuery = `
        SELECT id, organizer_id FROM events 
        WHERE event_date = ? AND venue = ? AND status = 'waitlisted'
        ORDER BY created_at ASC 
        LIMIT 1
    `;

    db.query(findNextQuery, [formattedDate, venue], (err, results) => {
        if (err || results.length === 0) return;

        const nextEvent = results[0];
        
        db.query("UPDATE events SET status = 'pending' WHERE id = ?", [nextEvent.id], (upErr) => {
            if (upErr) return;
            
            const msg = `Good news! A slot for ${venue} on ${formattedDate} just became available and you've been promoted from the waitlist. Please check your dashboard.`;
            db.query("INSERT INTO notifications (user_id, message) VALUES (?, ?)", [nextEvent.organizer_id, msg]);
            console.log(`✅ Promoted Event ID ${nextEvent.id} from waitlist.`);
        });
    });
};

/**
 * Automatically drops users who haven't paid within 48 hours.
 * Also sends hourly reminders for remaining time!
 */
const handleDeadlines = () => {
    // 1. Drop users PAST the 48-hour deadline
    const dropQuery = `
        SELECT id, DATE_FORMAT(event_date, '%Y-%m-%d') as eventDate, venue, organizer_id FROM events 
        WHERE status = 'payment_required' 
        AND updated_at < DATE_SUB(NOW(), INTERVAL 48 HOUR)
    `;

    db.query(dropQuery, (err, expiredEvents) => {
        if (!err && expiredEvents && expiredEvents.length > 0) {
            expiredEvents.forEach(ev => {
                console.log(`⏰ Event ID ${ev.id} missed the payment deadline. Dropping...`);
                db.query("UPDATE events SET status = 'rejected', admin_feedback = 'Canceled: Payment deadline missed.' WHERE id = ?", [ev.id], (upErr) => {
                    if (upErr) return;
                    
                    // Invalidate emergency bypass if this was an emergency booking
                    db.query(
                        "UPDATE emergency_requests SET status='rejected', admin_feedback='Bypass invalidated due to missed payment deadline.' WHERE user_id=? AND event_date=? AND status='approved'",
                        [ev.organizer_id, ev.eventDate]
                    );

                    db.query("INSERT INTO notifications (user_id, message) VALUES (?, ?)", [ev.organizer_id, "Your booking was canceled due to missing the 48-hour payment deadline."]);
                    
                    // Promote next user in waitlist
                    promoteWaitlisted(ev.eventDate, ev.venue);
                });
            });
        }

        // 2. Send HOURLY REMINDERS for those still within the window
        const reminderQuery = `
            SELECT id, organizer_id, updated_at, last_notified_at FROM events 
            WHERE status = 'payment_required' 
            AND (last_notified_at IS NULL OR last_notified_at < DATE_SUB(NOW(), INTERVAL 1 HOUR))
        `;

        db.query(reminderQuery, (err, pendingEvents) => {
            if (err || !pendingEvents || pendingEvents.length === 0) return;

            pendingEvents.forEach(ev => {
                const now = new Date();
                const startTime = new Date(ev.updated_at);
                const deadlineTime = new Date(startTime.getTime() + (48 * 60 * 60 * 1000));
                
                const diffMs = deadlineTime - now;
                const hoursLeft = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));

                if (hoursLeft > 0) {
                    const msg = `⏳ You have [ ${hoursLeft} ] more hours to submit your payment receipt for your booking.`;
                    db.query("INSERT INTO notifications (user_id, message) VALUES (?, ?)", [ev.organizer_id, msg], (nErr) => {
                        if (!nErr) {
                            db.query("UPDATE events SET last_notified_at = NOW() WHERE id = ?", [ev.id]);
                        }
                    });
                }
            });
        });
    });
};

module.exports = { handleDeadlines, promoteWaitlisted };
