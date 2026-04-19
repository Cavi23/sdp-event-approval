const db = require("../config/db");
const { logAction } = require("../utils/logger");
const { handleDeadlines } = require("../utils/eventLogic");

exports.allEvents = (req, res) => {
  // 1. Run automatic deadline checks to clean up dashboard
  handleDeadlines();

  const query = `
    SELECT e.*, u.email as userEmail, u.role as userRole
    FROM events e 
    JOIN users u ON e.organizer_id = u.id
    ORDER BY e.created_at DESC
  `;
  db.query(query, (err, result) => {
    if (err) {
      console.error("[ADMIN] Failed to fetch events:", err);
      return res.status(500).json({ message: "Database error", error: err.message });
    }
    res.json(result);
  });
};

exports.approve = (req, res) => {
  const eventId = req.params.id;
  const { message } = req.body;
  const feedback = message || "Congratulation! Your event request is approved.";
  const adminId = req.user?.id || 1; // Fallback to 1 if user object missing, though middleware should set it

  // 1. Fetch previous state for audit log
  db.query("SELECT status, admin_feedback FROM events WHERE id=?", [eventId], (fetchErr, results) => {
    if (fetchErr || results.length === 0) {
      console.error("[ADMIN] Pre-approval fetch failed:", fetchErr);
    }
    const oldState = results[0] || {};

    // 2. Update event status
    db.query("UPDATE events SET status='approved', admin_feedback=? WHERE id=?", [feedback, eventId], (err, result) => {
      if (err) {
        console.error("[ADMIN] Approval DB error:", err);
        return res.status(500).json({ message: "Database ERROR", error: err.message });
      }
      
      // 3. Log action
      logAction({
        userId: adminId,
        action: 'APPROVE_EVENT',
        targetType: 'event',
        targetId: eventId,
        oldValues: oldState,
        newValues: { status: 'approved', admin_feedback: feedback },
        details: `Event approved with message: ${feedback}`,
        ipAddress: req.ip
      });

      db.query(
        "INSERT INTO notifications (user_id, message) SELECT organizer_id, ? FROM events WHERE id=?",
        [`EVENT APPROVED: ${feedback}`, eventId],
        (nErr) => { if(nErr) console.error("[ADMIN] Notif failed:", nErr); }
      );
      res.json("approved");
    });
  });
};

exports.reject = (req, res) => {
  const eventId = req.params.id;
  const { message } = req.body;
  const feedback = message || "Event Rejected. Please review your documents and resubmit.";
  const adminId = req.user?.id || 1;

  // 1. Fetch previous state
  db.query("SELECT status, admin_feedback FROM events WHERE id=?", [eventId], (fetchErr, results) => {
    const oldState = results[0] || {};

    // 2. Update status
    db.query("UPDATE events SET status='rejected', admin_feedback=? WHERE id=?", [feedback, eventId], (err) => {
      if (err) {
        console.error("[ADMIN] Rejection DB error:", err);
        return res.status(500).json({ message: "Database error", error: err.message });
      }

      // 3. Log action
      logAction({
        userId: adminId,
        action: 'REJECT_EVENT',
        targetType: 'event',
        targetId: eventId,
        oldValues: oldState,
        newValues: { status: 'rejected', admin_feedback: feedback },
        details: `Event rejected with message: ${feedback}`,
        ipAddress: req.ip
      });

      // 4. If this event was an emergency booking, invalidate the bypass for this user/date
      // So if they want it again, they must re-apply for emergency approval.
      db.query("SELECT organizer_id, DATE_FORMAT(event_date, '%Y-%m-%d') as eventDate FROM events WHERE id=?", [eventId], (eErr, eRes) => {
        if (!eErr && eRes.length > 0) {
          const { organizer_id, eventDate } = eRes[0];
          db.query(
            "UPDATE emergency_requests SET status='rejected', admin_feedback='Bypass used and invalidated due to event rejection.' WHERE user_id=? AND event_date=? AND status='approved'",
            [organizer_id, eventDate]
          );
        }
      });

      db.query(
        "INSERT INTO notifications (user_id, message) SELECT organizer_id, ? FROM events WHERE id=?",
        [`EVENT REJECTED: ${feedback}`, eventId],
        (nErr) => { 
          if(nErr) console.error("[ADMIN] Notif failed:", nErr); 
        }
      );
      res.json("rejected");
    });
  });
};

exports.requirePayment = (req, res) => {
  const eventId = req.params.id;
  const { message } = req.body;
  const feedback = message || "Approval Letter accepted. Please upload your Payment PDF to finalize your booking.";
  const adminId = req.user?.id || 1;

  db.query("SELECT status, admin_feedback FROM events WHERE id=?", [eventId], (fetchErr, results) => {
    const oldState = results[0] || {};

    db.query("UPDATE events SET status='payment_required', admin_feedback=? WHERE id=?", [feedback, eventId], (err) => {
      if (err) {
        console.error("[ADMIN] RequirePayment DB error:", err);
        return res.status(500).json({ message: "Database error", error: err.message });
      }

      logAction({
        userId: adminId,
        action: 'REQUIRE_PAYMENT',
        targetType: 'event',
        targetId: eventId,
        oldValues: oldState,
        newValues: { status: 'payment_required', admin_feedback: feedback },
        details: `Admin requested payment for event: ${feedback}`,
        ipAddress: req.ip
      });

      db.query(
        "INSERT INTO notifications (user_id, message) SELECT organizer_id, ? FROM events WHERE id=?",
        [`PAYMENT REQUIRED: ${feedback}`, eventId],
        (nErr) => { if(nErr) console.error("[ADMIN] Notif failed:", nErr); }
      );
      res.json("payment_required");
    });
  });
};

exports.updateFeedback = (req, res) => {
  const eventId = req.params.id;
  const { message } = req.body;
  const adminId = req.user?.id || 1;

  // 1. Fetch previous state
  db.query("SELECT admin_feedback FROM events WHERE id=?", [eventId], (fetchErr, results) => {
    const oldState = results[0] || {};

    // 2. Update feedback
    db.query("UPDATE events SET admin_feedback=? WHERE id=?", [message, eventId], (err) => {
      if (err) {
        console.error("[ADMIN] UpdateFeedback DB error:", err);
        return res.status(500).json({ message: "Database error", error: err.message });
      }

      // 3. Log action
      logAction({
        userId: adminId,
        action: 'UPDATE_FEEDBACK',
        targetType: 'event',
        targetId: eventId,
        oldValues: oldState,
        newValues: { admin_feedback: message },
        details: `Admin updated feedback for event: ${message}`,
        ipAddress: req.ip
      });

      db.query(
        "INSERT INTO notifications (user_id, message) SELECT organizer_id, ? FROM events WHERE id=?",
        [`ADMIN REMARK: ${message}`, eventId],
        (nErr) => { if(nErr) console.error("[ADMIN] Notif failed:", nErr); }
      );
      res.json("feedback-updated");
    });
  });
};

exports.getAuditLogs = (req, res) => {
  const query = `
    SELECT al.*, u.email as userEmail, u.role as userRole
    FROM audit_logs al
    JOIN users u ON al.user_id = u.id
    ORDER BY al.created_at DESC
    LIMIT 100
  `;
  db.query(query, (err, results) => {
    if (err) {
      console.error("[ADMIN] Failed to fetch audit logs:", err);
      return res.status(500).json({ message: "Database ERROR", error: err.message });
    }
    res.json(results);
  });
};

exports.allEmergencyRequests = (req, res) => {
  const query = `
    SELECT er.*, u.email as userEmail, u.role as userRole
    FROM emergency_requests er
    JOIN users u ON er.user_id = u.id
    ORDER BY er.created_at DESC
  `;
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ message: "Database Error", error: err.message });
    res.json(results);
  });
};

exports.reviewEmergencyRequest = (req, res) => {
  const { id } = req.params;
  const { status, feedback } = req.body; // status: 'approved' or 'rejected'

  db.query("UPDATE emergency_requests SET status=?, admin_feedback=? WHERE id=?", [status, feedback, id], (err) => {
    if (err) return res.status(500).json({ message: "Database Error", error: err.message });

    // Notify User
    db.query("SELECT user_id, DATE_FORMAT(event_date, '%Y-%m-%d') as eventDate FROM emergency_requests WHERE id=?", [id], (fErr, fRes) => {
      if (!fErr && fRes.length > 0) {
        const userId = fRes[0].user_id;
        const d = fRes[0].eventDate;
        const msg = `EMERGENCY REQUEST ${status.toUpperCase()}: For date ${d}. Admin said: ${feedback}`;
        db.query("INSERT INTO notifications (user_id, message) VALUES (?, ?)", [userId, msg]);
      }
    });

    res.json({ message: `Emergency request ${status} successfully.` });
  });
};

exports.getMonthlyReport = (req, res) => {
  const query = `
    SELECT 
      DATE_FORMAT(event_date, '%Y-%m') AS month,
      COUNT(*) AS total_bookings,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_bookings,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_bookings,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_bookings,
      SUM(total_amount) AS total_revenue
    FROM events
    GROUP BY month
    ORDER BY month DESC
  `;
  db.query(query, (err, results) => {
    if (err) {
      console.error("[ADMIN] Monthly report error:", err);
      return res.status(500).json({ message: "Database Error", error: err.message });
    }
    res.json(results);
  });
};

exports.getYearlyReport = (req, res) => {
  const query = `
    SELECT 
      DATE_FORMAT(event_date, '%Y') AS year,
      COUNT(*) AS total_bookings,
      SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_bookings,
      SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_bookings,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_bookings,
      SUM(total_amount) AS total_revenue
    FROM events
    GROUP BY year
    ORDER BY year DESC
  `;
  db.query(query, (err, results) => {
    if (err) {
      console.error("[ADMIN] Yearly report error:", err);
      return res.status(500).json({ message: "Database Error", error: err.message });
    }
    res.json(results);
  });
};

exports.getBlockedDates = (req, res) => {
    db.query("SELECT * FROM blocked_dates ORDER BY blocked_date ASC", (err, results) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        res.json(results);
    });
};

exports.blockDate = (req, res) => {
    const { blocked_date, venue, reason } = req.body;
    
    if (!blocked_date || !venue || !reason) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    // Prevents past dates
    const today = new Date().toISOString().split('T')[0];
    if (blocked_date < today) {
        return res.status(400).json({ message: "You cannot block past dates!" });
    }

    const query = "INSERT INTO blocked_dates (blocked_date, venue, reason) VALUES (?, ?, ?)";
    db.query(query, [blocked_date, venue, reason], (err) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        
        logAction({
            userId: req.user.id,
            action: 'BLOCK_DATE',
            targetType: 'system',
            targetId: 0,
            oldValues: {},
            newValues: { blocked_date, venue, reason },
            details: `Admin blocked ${venue} on ${blocked_date} for reason: ${reason}`,
            ipAddress: req.ip
        });

        res.json({ message: `Date ${blocked_date} successfully blocked for ${venue}.` });
    });
};

exports.unblockDate = (req, res) => {
    const { id } = req.params;
    db.query("DELETE FROM blocked_dates WHERE id = ?", [id], (err) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        res.json({ message: "Date unblocked successfully." });
    });
};

exports.updateBlockDate = (req, res) => {
    const { id } = req.params;
    const { blocked_date, venue, reason } = req.body;
    
    if (!blocked_date || !venue || !reason) {
        return res.status(400).json({ message: "Missing required fields" });
    }

    const query = "UPDATE blocked_dates SET blocked_date = ?, venue = ?, reason = ? WHERE id = ?";
    db.query(query, [blocked_date, venue, reason, id], (err) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        
        logAction({
            userId: req.user.id,
            action: 'UPDATE_BLOCK_DATE',
            targetType: 'system',
            targetId: id,
            oldValues: {},
            newValues: { blocked_date, venue, reason },
            details: `Admin updated block ID ${id} to ${venue} on ${blocked_date}`,
            ipAddress: req.ip
        });

        res.json({ message: "Block updated successfully." });
    });
};

exports.getAllUsers = (req, res) => {
    db.query("SELECT id, email, role, created_at FROM users ORDER BY created_at DESC", (err, results) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        res.json(results);
    });
};

exports.updateUserRole = (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    
    if (!['student', 'staff', 'admin'].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    db.query("UPDATE users SET role = ? WHERE id = ?", [role, id], (err) => {
        if (err) return res.status(500).json({ message: "Database Error", error: err });
        
        logAction({
            userId: req.user.id,
            action: 'UPDATE_USER_ROLE',
            targetType: 'user',
            targetId: id,
            oldValues: {},
            newValues: { role },
            details: `Admin changed role of user ID ${id} to ${role}`,
            ipAddress: req.ip
        });

        res.json({ message: "User role updated successfully" });
    });
};
