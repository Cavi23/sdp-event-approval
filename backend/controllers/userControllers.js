const db = require("../config/db");

exports.submitEvent = (req, res) => {
  const { title, description, event_date, event_time, venue, audience_count } = req.body;
  const organizer_id = req.user.id;

  const organizationApprovalFile = req.files && req.files["organizationApproval"] ? req.files["organizationApproval"][0] : null;
  const organizationApprovalPath = organizationApprovalFile ? organizationApprovalFile.filename : null;

  // 1. Enforce 5-day lead time
  const today = new Date();
  const targetDate = new Date(event_date);
  const diffTime = targetDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  // Check if this user had an approved emergency request for this date
  const emergencyCheckQuery = `SELECT id FROM emergency_requests WHERE user_id = ? AND event_date = ? AND status = 'approved'`;
  
  db.query(emergencyCheckQuery, [organizer_id, event_date], (eErr, eResults) => {
    if (eErr) return res.status(500).json({ message: "Database Error", error: eErr });

    const hasEmergencyApproval = eResults.length > 0;

    if (diffDays < 5 && !hasEmergencyApproval) {
      return res.status(400).json({ 
        message: "Booking must be made at least 5 days in advance. For urgent needs, please submit an Emergency Request for approval." 
      });
    }

    // 2. Check if the venue is already taken on this date
    const checkQuery = `
      SELECT id, status FROM events 
      WHERE event_date = ? AND venue = ? 
      AND status IN ('pending', 'approved', 'payment_required', 'payment_uploaded')
      LIMIT 1
    `;

    db.query(checkQuery, [event_date, venue], (checkErr, results) => {
      if (checkErr) return res.status(500).json({ message: "Database Error", error: checkErr });

      if (results.length > 0) {
        return res.status(400).json({ message: "This date and venue are already booked. Please select a different slot." });
      }

      const initialStatus = 'pending';
      const message = "Event submitted successfully!";

      const insertQuery = `
        INSERT INTO events (
          title, description, organizer_id, event_date, event_time, venue, 
          organization_approval_path, payment_status, audience_count, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?)
      `;

      db.query(
        insertQuery,
        [title || '', description || '', organizer_id, event_date || null, event_time || null, venue || '', organizationApprovalPath, audience_count || 0, initialStatus],
        (err, result) => {
          if (err) {
            console.error("Error submitting event:", err);
            return res.status(500).json({ message: "Database error", error: err });
          }
          
          const adminMsg = `User ${req.user.email} (${req.user.role}) has submitted the "${title}" event on ${event_date} at ${venue}.`;
          db.query("SELECT id FROM users WHERE role = 'admin'", (aErr, admins) => {
              if (!aErr && admins.length > 0) {
                  const values = admins.map(a => [a.id, adminMsg]);
                  db.query("INSERT INTO notifications (user_id, message) VALUES ?", [values]);
              }
          });

          res.status(201).json({ message, eventId: result.insertId, status: initialStatus });
        }
      );
    });
  });
};

exports.myEvents = (req, res) => {
  db.query(
    "SELECT * FROM events WHERE organizer_id=? ORDER BY created_at DESC",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json(result);
    }
  );
};

exports.uploadPaymentPDF = (req, res) => {
  const eventId = req.params.eventId;
  const paymentPDFPath = req.file ? req.file.filename : null;

  if (!paymentPDFPath) {
    return res.status(400).json({ message: "No PDF file uploaded" });
  }

  db.query(
    "UPDATE events SET payment_pdf_path=?, payment_method='pdf', status='payment_uploaded', payment_status='paid' WHERE id=?",
    [paymentPDFPath, eventId],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });

      // Notify Admin about the payment submission for final review
      const adminMsg = `A payment receipt has been uploaded for the event (ID: ${eventId}). Please provide final approval.`;
      db.query("SELECT id FROM users WHERE role = 'admin'", (aErr, admins) => {
        if (!aErr && admins.length > 0) {
          const values = admins.map(a => [a.id, adminMsg]);
          db.query("INSERT INTO notifications (user_id, message) VALUES ?", [values]);
        }
      });

      res.json({ message: "Payment PDF uploaded successfully. Please wait for final Admin approval." });
    }
  );
};

exports.markAsPaidOnline = (req, res) => {
  const eventId = req.params.eventId;

  db.query(
    "UPDATE events SET payment_status='paid', payment_method='online', status='payment_uploaded' WHERE id=?",
    [eventId],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json({ message: "Payment successful (Online). Waiting for final Admin approval." });
    }
  );
};

const { promoteWaitlisted, handleDeadlines } = require("../utils/eventLogic");

exports.notifications = (req, res) => {
  // Ensure the system checks for deadlines and generates reminders when user checks notifications
  handleDeadlines();

  db.query(
    "SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json(result);
    }
  );
};

exports.markNotificationsRead = (req, res) => {
  db.query(
    "UPDATE notifications SET is_read=TRUE WHERE user_id=?",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json({ message: "All notifications marked as read" });
    }
  );
};

const { getDeterministicMockEvents } = require("../utils/calendarUtils");

exports.getCalendarData = (req, res) => {
  // 1. Fetch real events
  const eventsQuery = "SELECT id, DATE_FORMAT(event_date, '%Y-%m-%d') as event_date, venue, status, title FROM events WHERE status IN ('approved', 'pending', 'payment_required', 'maintenance', 'payment_uploaded')";
  
  db.query(eventsQuery, (err, eventsResults) => {
    if (err) return res.status(500).json({ message: "Database error", error: err });

    // 2. Fetch manually blocked dates
    const blockedQuery = "SELECT id, DATE_FORMAT(blocked_date, '%Y-%m-%d') as event_date, venue, reason as title FROM blocked_dates";
    db.query(blockedQuery, (bErr, blockedResults) => {
      if (bErr) return res.status(500).json({ message: "Database error", error: bErr });

      // Transform blocked dates to match event format
      const formattedBlocked = blockedResults.map(b => ({
        ...b,
        status: 'admin_blocked'
      }));

      // 3. Merge with mock events
      const mockEvents = getDeterministicMockEvents();
      res.json([...eventsResults, ...formattedBlocked, ...mockEvents]);
    });
  });
};

exports.getProfile = (req, res) => {
  db.query(
    "SELECT id, email, role, created_at, avatar_url FROM users WHERE id=?",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      if (result.length === 0) return res.status(404).json({ message: "User not found" });
      res.json(result[0]);
    }
  );
};

exports.updateProfilePicture = (req, res) => {
  const avatarPath = req.file ? req.file.filename : null;
  if (!avatarPath) return res.status(400).json({ message: "No file uploaded" });

  db.query(
    "UPDATE users SET avatar_url=? WHERE id=?",
    [avatarPath, req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      res.json({ message: "Profile picture updated", avatar_url: avatarPath });
    }
  );
};

// --- NEW CONTROLLERS ---

exports.submitEmergencyRequest = (req, res) => {
  const { event_date, reason } = req.body;
  const user_id = req.user.id;

  db.query(
    "INSERT INTO emergency_requests (user_id, event_date, reason) VALUES (?, ?, ?)",
    [user_id, event_date, reason],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Database error", error: err });
      
      // Notify Admin
      const adminMsg = `Emergency Request from ${req.user.email} for ${event_date}. Reason: ${reason}`;
      db.query("SELECT id FROM users WHERE role = 'admin'", (aErr, admins) => {
        if (!aErr && admins.length > 0) {
          const values = admins.map(a => [a.id, adminMsg]);
          db.query("INSERT INTO notifications (user_id, message) VALUES ?", [values]);
        }
      });

      res.json({ message: "Emergency request submitted. Admin will review and notify you shortly via 'My Reports'." });
    }
  );
};

exports.getEmergencyRequests = (req, res) => {
  db.query(
    "SELECT * FROM emergency_requests WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.id],
    (err, results) => {
      if (err) return res.status(500).json({ message: "Database Error", error: err });
      res.json(results);
    }
  );
};

exports.cancelEvent = (req, res) => {
  const eventId = req.params.id;
  const userId = req.user.id;

  // Organizers can cancel at any time
  db.query("UPDATE events SET status='rejected', admin_feedback='Cancelled by organizer' WHERE id=? AND organizer_id=?", [eventId, userId], (err, result) => {
    if (err) return res.status(500).json({ message: "Database Error", error: err });
    if (result.affectedRows === 0) return res.status(404).json({ message: "Event not found or unauthorized." });

    // Handle waitlist promotion if needed
    db.query("SELECT event_date, venue FROM events WHERE id=?", [eventId], (eErr, eRes) => {
        if(!eErr && eRes.length > 0) promoteWaitlisted(eRes[0].event_date, eRes[0].venue);
    });

    res.json({ message: "Event cancelled successfully." });
  });
};

exports.editEvent = (req, res) => {
  const { title, description, event_date, venue, audience_count } = req.body;
  const eventId = req.params.id;
  const userId = req.user.id;

  // Check if they have already paid
  db.query("SELECT status, event_date as oldDate, venue as oldVenue FROM events WHERE id=? AND organizer_id=?", [eventId, userId], (err, results) => {
    if (err) return res.status(500).json({ message: "Database Error", error: err });
    if (results.length === 0) return res.status(404).json({ message: "Event not found." });

    const { status, oldDate, oldVenue } = results[0];
    
    // Convert dates to string for comparison
    const formattedOldDate = new Date(oldDate).toISOString().split('T')[0];
    const formattedNewDate = event_date ? new Date(event_date).toISOString().split('T')[0] : formattedOldDate;

    if (status === 'approved' || status === 'payment_uploaded') {
      return res.status(400).json({ message: "Events cannot be edited after payment or final approval." });
    }

    // Logic: 
    // 1. If date/venue changed, reset to pending.
    // 2. If ANY edit happened after 'payment_required', reset to pending.
    const majorChange = (formattedNewDate !== formattedOldDate) || (venue && venue !== oldVenue);
    let newStatus = status;

    if (majorChange || status === 'payment_required') {
      newStatus = 'pending'; 
    }

    // If date/venue changed, we should also check if the NEW slot is taken
    if (majorChange) {
      const checkQuery = "SELECT id FROM events WHERE event_date=? AND venue=? AND status IN ('pending', 'approved', 'payment_required', 'payment_uploaded') AND id != ?";
      db.query(checkQuery, [formattedNewDate, venue || oldVenue, eventId], (cErr, cResults) => {
        if (cErr) return res.status(500).json({ message: "Database Error during availability check", error: cErr });
        
        if (cResults.length > 0) {
          newStatus = 'waitlisted';
        }

        performUpdate(newStatus);
      });
    } else {
      performUpdate(newStatus);
    }

    function performUpdate(finalStatus) {
      const feedback = (majorChange || status === 'payment_required') 
        ? 'Modified by organizer - pending re-approval' 
        : 'Details updated';

      db.query(
        "UPDATE events SET title=?, description=?, event_date=?, venue=?, audience_count=?, status=?, admin_feedback=? WHERE id=?",
        [title, description, formattedNewDate, venue || oldVenue, audience_count, finalStatus, feedback, eventId],
        (uErr) => {
          if (uErr) return res.status(500).json({ message: "Database Error", error: uErr });
          
          if (majorChange) {
            promoteWaitlisted(formattedOldDate, oldVenue);
          }
          
          res.json({ message: finalStatus === 'waitlisted' ? "Event updated but moved to WAITLIST as the new slot is taken." : "Event details updated and reset for admin re-approval." });
        }
      );
    }
  });
};

exports.submitEmergencyRequest = (req, res) => {
  const { event_date, reason } = req.body;
  const userId = req.user.id;

  console.log(`[EMERGENCY] New request from User: ${userId}, Date: ${event_date}`);

  if (!event_date || !reason) {
    return res.status(400).json({ message: "Date and reason are required." });
  }

  const query = "INSERT INTO emergency_requests (user_id, event_date, reason, status) VALUES (?, ?, ?, 'pending')";
  db.query(query, [userId, event_date, reason], (err) => {
    if (err) {
      console.error("[USER] SubmitEmergency DB error:", err.message);
      return res.status(500).json({ message: "Database error", error: err.message });
    }
    res.json({ message: "Emergency booking request submitted successfully." });
  });
};

exports.getEmergencyRequests = (req, res) => {
  const userId = req.user.id;
  db.query("SELECT * FROM emergency_requests WHERE user_id=? ORDER BY created_at DESC", [userId], (err, results) => {
    if (err) return res.status(500).json({ message: "Database error", error: err.message });
    res.json(results);
  });
};

