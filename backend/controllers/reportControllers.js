const db = require("../config/db");

exports.submitReport = (req, res) => {
  const { issue_type, description } = req.body;
  const user_id = req.user.id;

  if (!issue_type) {
    return res.status(400).json({ message: "Issue type is required" });
  }

  const query = "INSERT INTO reports (user_id, issue_type, description) VALUES (?, ?, ?)";
  db.query(query, [user_id, issue_type, description], (err, result) => {
    if (err) {
      console.error("Error submitting report:", err);
      return res.status(500).json({ message: "Database error", error: err });
    }
    res.status(201).json({ message: "Report submitted successfully", reportId: result.insertId });
  });
};

exports.getReports = (req, res) => {
  // Only admins should be able to see all reports
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: "Access denied" });
  }

  const query = `
    SELECT r.*, u.email as user_email 
    FROM reports r 
    JOIN users u ON r.user_id = u.id 
    ORDER BY r.created_at DESC
  `;
  db.query(query, (err, result) => {
    if (err) {
      console.error("Error fetching reports:", err);
      return res.status(500).json({ message: "Database error", error: err });
    }
    res.json(result);
  });
};

exports.markReportViewed = (req, res) => {
  const reportId = req.params.id;
  
  // First get the user_id for this report to send a notification
  db.query("SELECT user_id, issue_type FROM reports WHERE id = ?", [reportId], (err, results) => {
    if (err || results.length === 0) {
      return res.status(500).json({ message: "Report not found" });
    }
    
    const { user_id, issue_type } = results[0];
    
    db.query("UPDATE reports SET status = 'viewed', viewed_at = CURRENT_TIMESTAMP WHERE id = ?", [reportId], (err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to update report" });
      }
      
      // Add notification for the user
      db.query(
        "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
        [user_id, `Admin has viewed your report regarding: ${issue_type}`]
      );
      
      res.json({ message: "Report marked as viewed" });
    });
  });
};

exports.markAllReportsViewed = (req, res) => {
  // Update all 'pending' reports to 'viewed'
  const query = "UPDATE reports SET status = 'viewed', viewed_at = CURRENT_TIMESTAMP WHERE status = 'pending'";
  
  db.query(query, (err, result) => {
    if (err) {
      console.error("Error bulk marking reports:", err);
      return res.status(500).json({ message: "Database error" });
    }
    
    // Add notifications for all users whose reports were just viewed
    const notifyQuery = `
      INSERT INTO notifications (user_id, message)
      SELECT user_id, CONCAT('Admin has viewed your report regarding: ', issue_type)
      FROM reports 
      WHERE viewed_at >= DATE_SUB(NOW(), INTERVAL 10 SECOND)
    `;
    
    db.query(notifyQuery, (nErr) => {
      if (nErr) console.error("Error sending bulk report notifications:", nErr);
      res.json({ message: "All reports marked as viewed", affectedRows: result.affectedRows });
    });
  });
};

exports.getMyReports = (req, res) => {
  const user_id = req.user.id;
  
  db.query(
    "SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC",
    [user_id],
    (err, result) => {
      if (err) {
        return res.status(500).json({ message: "Database error", error: err });
      }
      res.json(result);
    }
  );
};
