import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import { getAllEvents, updateEventStatus, uploadPaymentPDF, getCalendarData, getAllReports, updateEventFeedback } from "../services/eventService";
import AuditLogs from "./AuditLogs";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { formatDate, getCalendarState, isLastSundayOfMonth } from "../utils/calendarUtils";
import BookingReports from "./BookingReports";

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const { showNotification } = useNotification();
  const [events, setEvents] = useState([]);
  const [globalEvents, setGlobalEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("pending");
  const [uploading, setUploading] = useState(false);
  const [reports, setReports] = useState([]);
  const [showReports, setShowReports] = useState(false);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [emergencyRequests, setEmergencyRequests] = useState([]);
  const [localFeedback, setLocalFeedback] = useState({});
  const [reviewFeedback, setReviewFeedback] = useState({});
  const [showBookingReports, setShowBookingReports] = useState(false);
  const [showSystemAdmin, setShowSystemAdmin] = useState(false);
  const [blockedDates, setBlockedDates] = useState([]);
  const [blockFormData, setBlockFormData] = useState({ date: "", venue: "Both", reason: "" });
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [systemUsers, setSystemUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [selectedBlockDate, setSelectedBlockDate] = useState(null);
  const [editingBlockId, setEditingBlockId] = useState(null);

  const { isDarkMode, toggleTheme } = useTheme();
  const [reportSearch, setReportSearch] = useState("");
  const [reportTypeFilter, setReportTypeFilter] = useState("all");

  const fetchData = async () => {
    try {
      setLoading(true);
      const { getAllEvents, getCalendarData, getAllReports, getAllEmergencyRequests, getBlockedDates, getAllUsers } = await import("../services/eventService");
      const [allEvents, calData, allReports, allEmergency, resBlocked, resUsers] = await Promise.all([
        getAllEvents(token),
        getCalendarData(token),
        getAllReports(token),
        getAllEmergencyRequests(token),
        getBlockedDates(token),
        getAllUsers(token)
      ]);
      setEvents((allEvents || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      setGlobalEvents(calData || []);
      setReports((allReports || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      setEmergencyRequests((allEmergency || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
      setBlockedDates(resBlocked || []);
      setSystemUsers(resUsers || []);
    } catch (err) {
      showNotification("Failed to fetch admin data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchData();
  }, [token]);

  const handleBlockSubmit = async (e) => {
    e.preventDefault();
    if (!blockFormData.reason.trim()) {
        showNotification("Emergency reason is mandatory!", "warning");
        return;
    }
    const today = new Date().toISOString().split('T')[0];
    if (blockFormData.date < today) {
        showNotification("You cannot block past dates!", "error");
        return;
    }

    try {
        setSubmittingBlock(true);
        const { blockDate, updateBlockDate } = await import("../services/eventService");
        
        if (editingBlockId) {
            await updateBlockDate(editingBlockId, {
                blocked_date: blockFormData.date,
                venue: blockFormData.venue,
                reason: blockFormData.reason
            }, token);
            showNotification("Override updated successfully.", "success");
        } else {
            await blockDate({
                blocked_date: blockFormData.date,
                venue: blockFormData.venue,
                reason: blockFormData.reason
            }, token);
            showNotification(`Successfully blocked ${blockFormData.venue} on ${blockFormData.date}`, "success");
        }
        
        setBlockFormData({ date: "", venue: "Both", reason: "" });
        setEditingBlockId(null);
        setSelectedBlockDate(null);
        fetchData();
    } catch (err) {
        showNotification(err.message, "error");
    } finally {
        setSubmittingBlock(false);
    }
  };

  const handleUnblock = async (blockId) => {
    if (!window.confirm("Are you sure you want to remove this manual override?")) return;
    try {
        const { unblockDate } = await import("../services/eventService");
        await unblockDate(blockId, token);
        showNotification("Override removed. Venue is now available.", "success");
        fetchData();
        setEditingBlockId(null);
        setBlockFormData({ date: "", venue: "Both", reason: "" });
    } catch (err) {
        showNotification("Failed to unblock date", "error");
    }
  };


  const handleRoleUpdate = async (userId, newRole) => {
    try {
        const { updateUserRole } = await import("../services/eventService");
        await updateUserRole(userId, newRole, token);
        showNotification("User role updated.", "success");
        fetchData();
    } catch (err) {
        showNotification("Failed to update role", "error");
    }
  };

  const getAvailableVenuesForDate = (targetDate) => {
    if (!targetDate) return ["Both", "A4 Multimedia Room", "A8 Auditorium"];
    const formatted = formatDate(targetDate);
    // filter globalEvents for this date and not rejected
    const bookedOnDate = globalEvents.filter(e => formatDate(new Date(e.event_date)) === formatted && e.status !== 'rejected');
    const takenVenues = bookedOnDate.map(e => e.venue);
    
    // Check if "Both" is already blocked via an admin block specifically
    const isBothBlocked = bookedOnDate.some(e => e.venue === "Both");
    if (isBothBlocked) return [];

    const allVenues = ["A4 Multimedia Room", "A8 Auditorium"];
    const available = allVenues.filter(v => !takenVenues.includes(v));
    
    if (available.length === 2) return ["Both", ...allVenues];
    return available;
  };

  const approve = async (eventId) => {
    try {
      const msg = localFeedback[eventId] || "";
      await updateEventStatus(eventId, "approved", token, msg);
      showNotification("Event approved successfully!", "success");
      fetchData();
    } catch (err) {
      showNotification("Failed to approve event", "error");
    }
  };

  const acknowledgeReport = async (reportId) => {
    try {
      const { markReportViewed } = await import("../services/eventService");
      await markReportViewed(reportId, token);
      showNotification("Report acknowledged and user notified!", "success");
      fetchData();
    } catch (err) {
      showNotification("Failed to acknowledge report", "error");
    }
  };

  const reject = async (eventId) => {
    try {
      const msg = localFeedback[eventId];
      if (!msg) {
        showNotification("Please provide a reason for rejection in the Remark field.", "warning");
        return;
      }
      await updateEventStatus(eventId, "rejected", token, msg);
      showNotification("Event rejected.", "error");
      fetchData();
    } catch (err) {
      showNotification("Failed to reject event", "error");
    }
  };

  const requirePayment = async (eventId) => {
    try {
      const msg = localFeedback[eventId] || "Approval Letter accepted. Please upload your Payment PDF to finalize your booking.";
      await updateEventStatus(eventId, "payment_required", token, msg);
      showNotification("User notified to make payment.", "success");
      fetchData();
    } catch (err) {
      showNotification("Failed to update status", "error");
    }
  };

  const postRemark = async (eventId) => {
    try {
      const msg = localFeedback[eventId];
      if (!msg) return;
      await updateEventFeedback(eventId, msg, token);
      showNotification("Feedback sent to user.", "success");
      fetchData();
    } catch (err) {
      showNotification("Failed to send feedback", "error");
    }
  };

  const handleFileUpload = async (eventId, file) => {
    if (!file) return;
    try {
      setUploading(true);
      await uploadPaymentPDF(eventId, file, token);
      showNotification("Payment PDF uploaded successfully!", "success");
      fetchData();
    } catch (err) {
      showNotification("Failed to upload payment PDF", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleEmergencyReview = async (id, status) => {
    try {
      const { reviewEmergencyRequest } = await import("../services/eventService");
      const feedback = reviewFeedback[id] || (status === 'approved' ? "Emergency approved. You can now book for this date." : "Reason for rejection provided.");
      await reviewEmergencyRequest(id, status, feedback, token);
      showNotification(`Emergency request ${status}!`, status === 'approved' ? "success" : "error");
      fetchData();
    } catch (err) {
      showNotification("Failed to review emergency request", "error");
    }
  };

  const downloadPDF = (filename) => {
    if (!filename) {
      showNotification("No PDF file provided for this claim.", "warning");
      return;
    }
    // The filename might already contain the logic for where it is stored
    // We try the standard uploads endpoint
    const url = `http://localhost:5000/uploads/${filename}`;
    console.log(`Opening PDF: ${url}`);
    window.open(url, "_blank");
  };

  const filteredEvents = events.filter(e => {
    const status = e.status?.toLowerCase();
    if (filter === "pending") return status === "pending" || status === "payment_uploaded";
    if (filter === "approved") return status === "approved";
    if (filter === "rejected") return status === "rejected";
    return true;
  });

  const filteredReports = reports.filter(r => {
    const matchesSearch = r.description?.toLowerCase().includes(reportSearch.toLowerCase()) || 
                          r.user_email?.toLowerCase().includes(reportSearch.toLowerCase());
    const matchesType = reportTypeFilter === "all" || r.issue_type === reportTypeFilter;
    return matchesSearch && matchesType;
  });

  const handleDateClick = (date) => {
    const formatted = formatDate(date);
    const dayState = getCalendarState(globalEvents, date);

    if (dayState === 'holiday') {
      showNotification("🌴 Sinhala & Tamil New Year Holiday", 'warning');
    } else if (dayState === 'maintenance') {
      showNotification("🛠️ Date allocated for auditorium maintenance.", 'warning');
    } else if (dayState === 'blocked') {
      showNotification(`The date ${formatted} is fully booked! (Both venues occupied)`, 'error');
    } else if (dayState === 'pending') {
      const booked = globalEvents.filter(e => formatDate(e.event_date) === formatted && e.status !== 'rejected');
      showNotification(`Date ${formatted} has partial bookings: ${booked.map(e => e.venue).join(", ")} is taken.`, 'warning');
    } else {
      showNotification(`Date ${formatted} is fully available.`, 'success');
    }
  };

  const tileClassName = ({ date, view }) => {
    if (view === "month") {
      const state = getCalendarState(globalEvents, date);
      if (state === 'holiday' || state === 'maintenance') return "maintenance-date";
      if (state === 'blocked') return "blocked-date";
      if (state === 'pending') return "pending-date";
    }
  };

  if (loading && !events.length) return <div style={{ padding: "40px", textAlign: "center" }}>Loading Admin Dashboard...</div>;

  const totalRevenue = events
    .filter(e => e.status === 'approved')
    .reduce((acc, curr) => acc + (parseFloat(curr.total_amount) || 0), 0);

  const a4Count = events.filter(e => e.venue === "A4 Multimedia Room" && e.status === 'approved').length;
  const a8Count = events.filter(e => e.venue === "A8 Auditorium" && e.status === 'approved').length;
  const grandTotal = a4Count + a8Count || 1;
  const a4Usage = Math.round((a4Count / grandTotal) * 100);
  const a8Usage = Math.round((a8Count / grandTotal) * 100);

  const adminStats = [
    { label: "Total Requests", value: events.length, icon: "📊", color: "#4f8cff" },
    { label: "To Review", value: events.filter(e => ['pending', 'payment_uploaded'].includes(e.status)).length, icon: "⏳", color: "#f39c12" },
    { label: "Approved", value: events.filter(e => e.status === 'approved').length, icon: "✅", color: "#27ae60" },
    { label: "Rejected", value: events.filter(e => e.status === 'rejected').length, icon: "❌", color: "#e74c3c" },
    { label: "Revenue Flow", value: `₹${totalRevenue.toLocaleString()}`, icon: "💰", color: "#9b59b6" },
  ];

  return (
    <div className="admin-dashboard-container" style={{ padding: "30px", maxWidth: "1500px", margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
      <header style={{ marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h2 style={{ fontSize: "2.2rem", fontWeight: "800", color: "var(--header-text)", marginBottom: "8px" }}>Admin Command Center</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>System Overview & Event Approval Portal</p>
        </div>
        <div style={{ textAlign: "right", display: "flex", alignItems: "center", gap: "15px" }}>
          <button 
              onClick={toggleTheme} 
              style={{ background: "var(--card-bg)", border: "1px solid var(--border-color)", padding: "10px", borderRadius: "12px", cursor: "pointer", fontSize: "1.2rem", boxShadow: "0 4px 6px rgba(0,0,0,0.05)" }}
              title="Toggle Theme"
          >
              {isDarkMode ? "☀️" : "🌙"}
          </button>
          <button 
            onClick={async () => { 
              const opening = !showReports;
              setShowReports(opening); 
              setShowAuditLogs(false); 
              setShowEmergency(false);
              setShowBookingReports(false);
              if (opening) {
                try {
                  const { markAllReportsViewed } = await import("../services/eventService");
                  await markAllReportsViewed(token);
                  fetchData(); // Refresh UI
                } catch(e) {}
              }
            }}
            style={{ 
              padding: "10px 20px", 
              backgroundColor: showReports ? "#4f8cff" : "#e74c3c", 
              color: "white", 
              border: "none", 
              borderRadius: "10px", 
              cursor: "pointer", 
              fontWeight: "bold",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
              position: "relative"
            }}
          >
            {showReports ? "🔙 Back to Events" : "⚠️ View Reports"}
            {!showReports && reports.filter(r => r.status !== 'viewed').length > 0 && (
              <span style={{ position: "absolute", top: "-10px", right: "-10px", backgroundColor: "white", color: "#e74c3c", borderRadius: "50%", padding: "2px 8px", fontSize: "12px", border: "2px solid #e74c3c", fontWeight: "900" }}>
                {reports.filter(r => r.status !== 'viewed').length}
              </span>
            )}
          </button>
          <button 
            onClick={() => { setShowAuditLogs(!showAuditLogs); setShowReports(false); setShowEmergency(false); setShowBookingReports(false); }}
            style={{ 
              padding: "10px 20px", 
              backgroundColor: showAuditLogs ? "#4f8cff" : "#2d3436", 
              color: "white", 
              border: "none", 
              borderRadius: "10px", 
              cursor: "pointer", 
              fontWeight: "bold",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
            }}
          >
            {showAuditLogs ? "🔙 Back" : "📜 Audit Logs"}
          </button>
          <button 
            onClick={() => { setShowEmergency(!showEmergency); setShowReports(false); setShowAuditLogs(false); setShowBookingReports(false); }}
            style={{ 
              padding: "10px 20px", 
              backgroundColor: showEmergency ? "#4f8cff" : "#f39c12", 
              color: "white", 
              border: "none", 
              borderRadius: "10px", 
              cursor: "pointer", 
              fontWeight: "bold",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
            }}
          >
            {showEmergency ? "🔙 Back" : "🚨 Emergencies"}
          </button>
          <button 
            onClick={() => { setShowBookingReports(!showBookingReports); setShowReports(false); setShowAuditLogs(false); setShowEmergency(false); setShowSystemAdmin(false); }}
            style={{ 
              padding: "10px 20px", 
              backgroundColor: showBookingReports ? "#4f8cff" : "#9b59b6", 
              color: "white", 
              border: "none", 
              borderRadius: "10px", 
              cursor: "pointer", 
              fontWeight: "bold",
              boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
            }}
          >
            {showBookingReports ? "🔙 Back" : "📊 Booking Reports"}
          </button>
          <button 
            onClick={() => { 
                setShowSystemAdmin(!showSystemAdmin);
                setShowReports(false);
                setShowAuditLogs(false);
                setShowEmergency(false);
                setShowBookingReports(false);
            }} 
            style={{ 
                padding: "10px 20px", 
                backgroundColor: showSystemAdmin ? "#4f8cff" : "#2d3436", 
                color: "white", 
                border: "none", 
                borderRadius: "10px", 
                cursor: "pointer", 
                fontWeight: "bold",
                boxShadow: "0 4px 10px rgba(0,0,0,0.1)"
            }}
          >
            {showSystemAdmin ? "🔙 Back" : "⚙️ System Admin"}
          </button>
          <div>
            <span style={{ fontSize: "0.9rem", color: "#27ae60", fontWeight: "bold" }}>● System Online</span>
            <p style={{ margin: 0, fontSize: "0.8rem", color: "#b2bec3" }}>Last update: Just now</p>
          </div>
        </div>
      </header>

      <style>{`
        .selected-date { background: #2ecc71 !important; color: white !important; border-radius: 8px; }
        .blocked-date { background: #ff7675 !important; color: white !important; border-radius: 8px; opacity: 0.8; }
        .pending-date { background: #ffeaa7 !important; color: #d35400 !important; border-radius: 8px; }
        .maintenance-date { background: #b2bec3 !important; color: white !important; border-radius: 8px; }
        .react-calendar { border: none; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.05); padding: 10px; max-width: 400px; width: 100%; border: 1px solid var(--border-color); }
        .react-calendar__tile { font-weight: 600; padding: 12px !important; display: flex !important; align-items: center; justify-content: center; height: 50px; transition: all 0.2s; border-radius: 8px; }
        .react-calendar__tile:hover { background: #f1f2f6; transform: scale(1.05); }
        .react-calendar__month-view__days__tile { flex-basis: 14.2857% !important; max-width: 14.2857% !important; }
        .admin-table th { padding: 12px; font-size: 0.75rem; text-transform: uppercase; color: var(--text-secondary); background: var(--bg-color); border-bottom: 2px solid var(--border-color); }
        .admin-table td { padding: 12px; border-bottom: 1px solid rgba(0,0,0,0.02); }
        .dashboard-glass { backdrop-filter: blur(10px); background: rgba(var(--card-bg-rgb), 0.8) !important; }
      `}</style>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px", marginBottom: "40px" }}>
        {adminStats.map((stat, i) => (
          <div key={i} className="dashboard-glass" style={{ padding: "20px", borderRadius: "16px", boxShadow: "0 4px 15px rgba(0,0,0,0.05)", display: "flex", alignItems: "center", gap: "15px", borderLeft: `6px solid ${stat.color}`, color: "var(--text-primary)" }}>
            <span style={{ fontSize: "2.5rem", background: "rgba(var(--card-bg-rgb), 0.3)", padding: "10px", borderRadius: "12px" }}>{stat.icon}</span>
            <div>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontWeight: "600", fontSize: "0.8rem", textTransform: "uppercase" }}>{stat.label}</p>
              <h3 style={{ margin: 0, fontSize: "1.4rem", fontWeight: "800", color: "var(--header-text)" }}>{stat.value}</h3>
            </div>
          </div>
        ))}
      </section>

      {/* Analytics Section */}
      <section className="dashboard-glass" style={{ padding: "30px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "40px", color: "var(--text-primary)" }}>
        <h3 style={{ margin: "0 0 25px 0", fontSize: "1.4rem", color: "var(--header-text)" }}>Venue Utilization Analytics</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px", alignItems: "center" }}>
          <div>
            <div style={{ marginBottom: "25px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", fontWeight: "bold" }}>
                <span>A4 Multimedia Room</span>
                <span style={{ color: "#4f8cff" }}>{a4Usage}%</span>
              </div>
              <div style={{ height: "12px", background: "var(--bg-color)", borderRadius: "6px", overflow: "hidden" }}>
                <div style={{ width: `${a4Usage}%`, height: "100%", background: "linear-gradient(90deg, #4f8cff, #34dbeb)", borderRadius: "6px", transition: "width 1s ease-in-out" }}></div>
              </div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", fontWeight: "bold" }}>
                <span>A8 Auditorium</span>
                <span style={{ color: "#27ae60" }}>{a8Usage}%</span>
              </div>
              <div style={{ height: "12px", background: "var(--bg-color)", borderRadius: "6px", overflow: "hidden" }}>
                <div style={{ width: `${a8Usage}%`, height: "100%", background: "linear-gradient(90deg, #27ae60, #2ecc71)", borderRadius: "6px", transition: "width 1s ease-in-out" }}></div>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-around", textAlign: "center" }}>
            <div>
              <h4 style={{ margin: "0 0 5px 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>Total Approved</h4>
              <p style={{ margin: 0, fontSize: "2rem", fontWeight: "800" }}>{a4Count + a8Count}</p>
            </div>
            <div>
              <h4 style={{ margin: "0 0 5px 0", color: "var(--text-secondary)", fontSize: "0.9rem" }}>Peak Venue</h4>
              <p style={{ margin: 0, fontSize: "1.2rem", fontWeight: "800", color: "#e67e22" }}>{a4Count >= a8Count ? "A4 Room" : "A8 Hall"}</p>
            </div>
          </div>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: showSystemAdmin ? "1fr" : "1fr 400px", gap: "30px", alignItems: "start" }}>
        <main>
          <section style={{ background: "var(--card-bg)", padding: "30px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", color: "var(--text-primary)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
              <h3 style={{ margin: 0, fontSize: "1.4rem", color: "var(--header-text)" }}>
                {showReports ? "Issue Reports" : showAuditLogs ? "Audit Logs" : showEmergency ? "Emergency Requests" : showBookingReports ? "Booking Analytics" : showSystemAdmin ? "System Administration" : "Recent Requests"}
              </h3>
              {!showReports && !showAuditLogs && !showEmergency && !showSystemAdmin && !showBookingReports && (
                <div style={{ display: "flex", gap: "10px", backgroundColor: "var(--bg-color)", padding: "5px", borderRadius: "12px" }}>
                  {["pending", "approved", "rejected"].map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        padding: "8px 16px",
                        backgroundColor: filter === f ? "var(--card-bg)" : "transparent",
                        color: filter === f ? "var(--accent-color)" : "var(--text-secondary)",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontWeight: "700",
                        fontSize: "0.9rem",
                        boxShadow: filter === f ? "0 2px 8px rgba(0,0,0,0.1)" : "none",
                      }}
                    >
                      {f.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showAuditLogs ? (
               <AuditLogs />
            ) : showBookingReports ? (
               <BookingReports />
            ) : showSystemAdmin ? (
               <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.8fr", gap: "30px", animation: "fadeIn 0.5s ease-out" }}>
                   {/* LEFT PANEL: CALENDAR SELECTOR */}
                   <div className="dashboard-glass" style={{ background: "var(--card-bg)", padding: "20px", borderRadius: "20px", border: "1px solid var(--border-color)", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "15px" }}>
                            <span style={{ fontSize: "1.5rem" }}>📅</span>
                            <h4 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "800" }}>Select Date to Override</h4>
                        </div>
                        <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "20px" }}>Click a date below to automatically fill the blocking form.</p>
                        
                        <div style={{ display: "flex", justifyContent: "center" }}>
                            <Calendar 
                                tileClassName={tileClassName} 
                                onClickDay={(date) => {
                                    const fmtDate = formatDate(date);
                                    const existingBlock = globalEvents.find(e => formatDate(new Date(e.event_date)) === fmtDate && e.status === 'admin_blocked');

                                    if (existingBlock) {
                                        setEditingBlockId(existingBlock.id);
                                        setBlockFormData({ 
                                            date: fmtDate, 
                                            venue: existingBlock.venue, 
                                            reason: existingBlock.title || "" 
                                        });
                                        setSelectedBlockDate(date);
                                        showNotification("Editing active override.", "info");
                                        return;
                                    }

                                    const state = getCalendarState(globalEvents, date);
                                    if (state === 'blocked' || state === 'holiday' || state === 'maintenance') {
                                        showNotification("This date is fully occupied or reserved. No further overrides possible.", "warning");
                                        setSelectedBlockDate(null);
                                        setBlockFormData({...blockFormData, date: ""});
                                        return;
                                    }

                                    const y = date.getFullYear();
                                    const m = String(date.getMonth() + 1).padStart(2, '0');
                                    const d = String(date.getDate()).padStart(2, '0');
                                    const formatted = `${y}-${m}-${d}`;
                                    
                                    const available = getAvailableVenuesForDate(date);
                                    setEditingBlockId(null); 
                                    setBlockFormData({
                                       ...blockFormData, 
                                       date: formatted,
                                       venue: available.length > 0 ? available[0] : ""
                                    });
                                    setSelectedBlockDate(date);
                                }} 
                                minDate={new Date()} 
                                value={selectedBlockDate}
                            />
                        </div>
                        
                        <div style={{ marginTop: "20px", padding: "15px", background: "var(--bg-color)", borderRadius: "12px", fontSize: "0.8rem" }}>
                            <div style={{ fontWeight: "700", marginBottom: "10px", color: "var(--text-secondary)", textTransform: "uppercase" }}>Key Status Indicators:</div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div style={{ width: "10px", height: "10px", background: "#ff7675", borderRadius: "50%" }}></div> <span>Fully Booked</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div style={{ width: "10px", height: "10px", background: "#ffeaa7", borderRadius: "50%" }}></div> <span>Partial Booked</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div style={{ width: "10px", height: "10px", background: "#b2bec3", borderRadius: "50%" }}></div> <span>Maint./Holiday</span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <div style={{ width: "10px", height: "10px", background: "#2ecc71", borderRadius: "50%" }}></div> <span>Selected</span>
                                </div>
                            </div>
                        </div>
                   </div>

                   {/* RIGHT PANEL: OVERRIDE FORM & RECENT ACTIVITY */}
                   <div style={{ display: "grid", gap: "30px" }}>
                        {/* THE BLOCK FORM */}
                        <div className="dashboard-glass" style={{ background: "var(--card-bg)", padding: "25px", borderRadius: "20px", border: "1px solid var(--border-color)", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                                <h4 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "800", color: "#e74c3c" }}>🛠️ Manual Emergency Block</h4>
                                {blockFormData.date && <span style={{ padding: "4px 12px", background: "#ebf5fb", color: "#3498db", borderRadius: "20px", fontSize: "0.8rem", fontWeight: "bold" }}>Target: {formatDate(new Date(blockFormData.date))}</span>}
                            </div>
                            
                            <form onSubmit={handleBlockSubmit} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                                <div style={{ gridColumn: "span 2" }}>
                                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "700", marginBottom: "8px", color: "var(--text-secondary)" }}>Emergency Reason *</label>
                                    <textarea 
                                        required
                                        placeholder="Explain why this venue is being blocked (this will be visible to users)..."
                                        rows="3"
                                        value={blockFormData.reason}
                                        onChange={(e) => setBlockFormData({...blockFormData, reason: e.target.value})}
                                        style={{ width: "100%", padding: "12px", borderRadius: "12px", border: "1px solid var(--border-color)", background: "var(--bg-color)", color: "var(--text-primary)", resize: "none" }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: "700", marginBottom: "8px", color: "var(--text-secondary)" }}>Venue to Disable *</label>
                                    <select 
                                        required
                                        value={blockFormData.venue}
                                        onChange={(e) => setBlockFormData({...blockFormData, venue: e.target.value})}
                                        style={{ width: "100%", padding: "12px", borderRadius: "12px", border: "1px solid var(--border-color)", background: "var(--bg-color)", color: "var(--text-primary)", fontWeight: "bold" }}
                                    >
                                        {getAvailableVenuesForDate(selectedBlockDate).map(v => (
                                           <option key={v} value={v}>{v === "Both" ? "Block Remaining Venues" : v}</option>
                                        ))}
                                    </select>
                                </div>
                                <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                                    <button 
                                        type="submit" 
                                        disabled={submittingBlock || !blockFormData.date || getAvailableVenuesForDate(selectedBlockDate).length === 0}
                                        style={{ 
                                            flex: 2,
                                            padding: "12px", 
                                            background: blockFormData.date ? (editingBlockId ? "linear-gradient(135deg, #3498db, #2980b9)" : "linear-gradient(135deg, #e74c3c, #c0392b)") : "#ccc", 
                                            color: "white", 
                                            border: "none", 
                                            borderRadius: "12px", 
                                            fontWeight: "800", 
                                            cursor: blockFormData.date ? "pointer" : "not-allowed",
                                            boxShadow: blockFormData.date ? "0 4px 15px rgba(0,0,0,0.1)" : "none",
                                            transition: "all 0.3s ease"
                                        }}
                                    >
                                        {submittingBlock ? "Processing..." : editingBlockId ? "Update Override 🔄" : "Confirm Emergency Block 🚨"}
                                    </button>
                                    {editingBlockId && (
                                        <button 
                                            type="button"
                                            onClick={() => { setEditingBlockId(null); setBlockFormData({ date: "", venue: "Both", reason: "" }); setSelectedBlockDate(null); }}
                                            style={{ flex: 1, padding: "12px", background: "#ecf0f1", border: "1px solid #bdc3c7", borderRadius: "12px", fontWeight: "bold", cursor: "pointer" }}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>

                        {/* ACTIVE BLOCKS TRACKER */}
                        <div className="dashboard-glass" style={{ background: "var(--card-bg)", padding: "20px", borderRadius: "20px", border: "1px solid var(--border-color)" }}>
                            <h4 style={{ margin: "0 0 15px 0", fontSize: "1.1rem", fontWeight: "800" }}>📋 Active Overrides Management</h4>
                            <div style={{ maxHeight: "200px", overflowY: "auto", display: "grid", gap: "10px" }}>
                                {blockedDates.length === 0 ? (
                                    <div style={{ padding: "20px", textAlign: "center", color: "var(--text-secondary)", fontSize: "0.85rem", background: "var(--bg-color)", borderRadius: "12px" }}>No manual overrides currently active.</div>
                                ) : (
                                    blockedDates.map(b => (
                                        <div key={b.id} style={{ padding: "12px", borderRadius: "12px", border: `1px solid ${editingBlockId === b.id ? "#3498db" : "var(--border-color)"}`, background: editingBlockId === b.id ? "rgba(52, 152, 219, 0.05)" : "var(--bg-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                                                <div style={{ textAlign: "center", minWidth: "50px" }}>
                                                    <div style={{ fontWeight: "900", color: "#e74c3c", fontSize: "0.9rem" }}>{new Date(b.blocked_date).getDate()}</div>
                                                    <div style={{ fontSize: "0.6rem", textTransform: "uppercase", fontWeight: "bold" }}>{new Date(b.blocked_date).toLocaleString('default', { month: 'short' })}</div>
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: "0.85rem", fontWeight: "800" }}>{b.venue}</div>
                                                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontStyle: "italic" }}>{b.reason}</div>
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", gap: "8px" }}>
                                                <button onClick={() => { 
                                                    setEditingBlockId(b.id); 
                                                    setBlockFormData({ date: formatDate(new Date(b.blocked_date)), venue: b.venue, reason: b.reason });
                                                    setSelectedBlockDate(new Date(b.blocked_date));
                                                }} style={{ padding: "5px 10px", background: "transparent", border: "1px solid #3498db", color: "#3498db", borderRadius: "6px", fontSize: "0.7rem", fontWeight: "bold", cursor: "pointer" }}>Edit</button>
                                                <button onClick={() => handleUnblock(b.id)} style={{ padding: "5px 10px", background: "transparent", border: "1px solid #e74c3c", color: "#e74c3c", borderRadius: "6px", fontSize: "0.7rem", fontWeight: "bold", cursor: "pointer" }}>Cancel</button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* RECENT ACTIVITY (LAST 2 DAYS) */}
                        <div className="dashboard-glass" style={{ background: "var(--card-bg)", padding: "25px", borderRadius: "20px", border: "1px solid var(--border-color)", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                                <h4 style={{ margin: 0, fontSize: "1.1rem", fontWeight: "800" }}>🕒 Recent User Activities (Last 48h)</h4>
                                <span style={{ fontSize: "0.75rem", color: "#27ae60", fontWeight: "bold", background: "#eafaf1", padding: "4px 10px", borderRadius: "20px" }}>Live Sync</span>
                            </div>
                            <div style={{ maxHeight: "250px", overflowY: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                    <thead>
                                        <tr style={{ textAlign: "left", fontSize: "0.75rem", color: "var(--text-secondary)", borderBottom: "1px solid var(--border-color)" }}>
                                            <th style={{ padding: "10px" }}>Organizer Email</th>
                                            <th style={{ padding: "10px" }}>Role</th>
                                            <th style={{ padding: "10px" }}>Event Name</th>
                                            <th style={{ padding: "10px" }}>Time</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {events.filter(e => {
                                            const twoDaysAgo = new Date();
                                            twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
                                            return new Date(e.created_at) >= twoDaysAgo;
                                        }).length === 0 ? (
                                            <tr>
                                                <td colSpan="4" style={{ padding: "20px", textAlign: "center", color: "var(--text-secondary)", fontSize: "0.9rem", fontStyle: "italic" }}>No activity recorded in the last 48 hours.</td>
                                            </tr>
                                        ) : (
                                            events.filter(e => {
                                                const twoDaysAgo = new Date();
                                                twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
                                                return new Date(e.created_at) >= twoDaysAgo;
                                            }).map(e => (
                                                <tr key={e.id} style={{ borderBottom: "1px solid rgba(0,0,0,0.02)", fontSize: "0.85rem" }}>
                                                    <td style={{ padding: "12px", fontWeight: "bold" }}>{e.userEmail}</td>
                                                    <td style={{ padding: "12px" }}>
                                                        <span style={{ 
                                                            fontSize: "0.7rem", 
                                                            padding: "2px 8px", 
                                                            borderRadius: "4px", 
                                                            backgroundColor: e.userRole === 'staff' ? "#ebf5fb" : "#eafaf1", 
                                                            color: e.userRole === 'staff' ? "#3498db" : "#27ae60",
                                                            fontWeight: "bold"
                                                        }}>{e.userRole?.toUpperCase()}</span>
                                                    </td>
                                                    <td style={{ padding: "12px", color: "var(--text-primary)" }}>{e.title}</td>
                                                    <td style={{ padding: "12px", color: "var(--text-secondary)", fontSize: "0.75rem" }}>{new Date(e.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                   </div>

               </div>
            ) : showReports ? (
              <>
                <div style={{ display: "flex", gap: "10px", marginBottom: "20px", background: "var(--bg-color)", padding: "15px", borderRadius: "12px" }}>
                  <input 
                    type="text" 
                    placeholder="Search reports by email or description..." 
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    style={{ flex: 1, padding: "10px", borderRadius: "8px", border: "1px solid var(--border-color)", background: "var(--card-bg)", color: "var(--text-primary)" }}
                  />
                  <select 
                    value={reportTypeFilter}
                    onChange={(e) => setReportTypeFilter(e.target.value)}
                    style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border-color)", background: "var(--card-bg)", color: "var(--text-primary)" }}
                  >
                    <option value="all">All Issues</option>
                    <option value="Chair shortage">Chair shortage</option>
                    <option value="Electricity issue">Electricity issue</option>
                    <option value="Mic shortage">Mic shortage</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div style={{ display: "grid", gap: "25px" }}>
                  {filteredReports.length === 0 ? (
                    <div style={{ padding: "40px", textAlign: "center", border: "2px dashed var(--border-color)", borderRadius: "16px" }}>
                      <p style={{ color: "var(--text-secondary)" }}>No reports found matching your criteria.</p>
                    </div>
                  ) : (
                    filteredReports.map((report) => (
                      <div key={report.id} style={{ border: "1px solid var(--border-color)", borderRadius: "16px", padding: "20px", backgroundColor: isDarkMode ? "#3d2b2b" : "#fff5f5", color: "var(--text-primary)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                          <h4 style={{ margin: 0, color: "#e74c3c" }}>{report.issue_type}</h4>
                          <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{new Date(report.created_at).toLocaleString()}</span>
                        </div>
                        <p style={{ margin: "0 0 10px 0", fontSize: "14px", color: "var(--text-primary)" }}>{report.description || "No additional details provided."}</p>
                        <p style={{ margin: 0, fontSize: "12px", color: "var(--text-secondary)", fontWeight: "bold" }}>Reported by: {report.user_email}</p>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : showEmergency ? (
              <div style={{ display: "grid", gap: "25px" }}>
                {emergencyRequests.length === 0 ? (
                  <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "40px" }}>No emergency requests to review.</p>
                ) : (
                  emergencyRequests.map(req => (
                    <div key={req.id} style={{ border: "1px solid var(--border-color)", borderRadius: "16px", padding: "20px", background: "var(--bg-color)" }}>
                       <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
                          <div>
                            <h4 style={{ margin: 0 }}>Date: {new Date(req.event_date).toLocaleDateString()}</h4>
                            <p style={{ margin: "5px 0", fontSize: "12px", color: "var(--text-secondary)" }}>Requested by: {req.user_name} ({req.user_email})</p>
                          </div>
                          <span style={{ 
                            padding: "4px 12px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold",
                            backgroundColor: req.status === 'pending' ? "#f39c12" : req.status === 'approved' ? "#2ecc71" : "#e74c3c", color: "#fff"
                          }}>
                            {req.status.toUpperCase()}
                          </span>
                       </div>
                       <div style={{ background: "var(--card-bg)", padding: "15px", borderRadius: "10px", marginBottom: "15px", border: "1px solid var(--border-color)" }}>
                          <strong>Reason:</strong> {req.reason}
                       </div>
                       {req.status === 'pending' && (
                         <div style={{ display: "grid", gap: "10px" }}>
                            <textarea 
                              placeholder="Feedback for user (optional)..."
                              value={reviewFeedback[req.id] || ""}
                              onChange={(e) => setReviewFeedback({...reviewFeedback, [req.id]: e.target.value})}
                              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "13px", resize: "none" }}
                            />
                            <div style={{ display: "flex", gap: "10px" }}>
                              <button onClick={() => handleEmergencyReview(req.id, 'approved')} style={{ flex: 1, padding: "10px", background: "#2ecc71", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Approve Bypass ✅</button>
                              <button onClick={() => handleEmergencyReview(req.id, 'rejected')} style={{ flex: 1, padding: "10px", background: "#e74c3c", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}>Reject Request ❌</button>
                            </div>
                         </div>
                       )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: "grid", gap: "25px" }}>
                {filteredEvents.length === 0 ? (
                  <div style={{ padding: "60px", textAlign: "center", border: "2px dashed #eee", borderRadius: "16px" }}>
                    <p style={{ fontSize: "1.1rem", color: "#b2bec3" }}>No {filter} events found.</p>
                  </div>
                ) : (
                  filteredEvents.map((ev) => (
                    <div key={ev.id} style={{ border: "1px solid #f1f2f6", borderRadius: "16px", padding: "20px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "15px" }}>
                        <div>
                          <h4 style={{ margin: "0 0 5px 0", fontSize: "1.2rem" }}>{ev.title}</h4>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ 
                              fontSize: "10px", 
                              fontWeight: "800", 
                              padding: "2px 6px", 
                              borderRadius: "4px", 
                              backgroundColor: ev.userRole === 'staff' ? '#45b7d1' : '#4CAF50', 
                              color: "white" 
                            }}>
                              {ev.userRole?.toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <span style={{ 
                          padding: "6px 14px", 
                          borderRadius: "20px", 
                          fontWeight: "bold", 
                          fontSize: "11px", 
                          color: "#fff", 
                          backgroundColor: ev.status === "approved" ? "#2ecc71" : ev.status === "rejected" ? "#e74c3c" : ev.status === "waitlisted" ? "#9b59b6" : "#f39c12" 
                        }}>
                          {ev.status === 'waitlisted' ? "WAITLISTED (In Queue)" : ev.status.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "15px", fontSize: "14px", color: "#636e72", marginBottom: "20px" }}>
                        <span>📅 {new Date(ev.event_date).toLocaleDateString()}</span>
                        <span>📍 {ev.venue}</span>
                        <span>👥 {ev.audience_count} People</span>
                      </div>

                      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                        <button 
                          onClick={() => downloadPDF(ev.organization_approval_path)} 
                          disabled={!ev.organization_approval_path} 
                          style={{ 
                            flex: 1, 
                            padding: "8px", 
                            borderRadius: "8px", 
                            border: "1px solid #ddd", 
                            background: ev.userRole === 'staff' ? "#f8f9fa" : "#fff", 
                            cursor: ev.organization_approval_path ? "pointer" : "not-allowed", 
                            fontSize: "12px", 
                            fontWeight: "bold",
                            color: !ev.organization_approval_path ? "#95a5a6" : "inherit"
                          }}
                        >
                          {ev.userRole === 'staff' ? "🏛️ Internal (No Letter)" : "📄 Approval PDF"}
                        </button>
                        <button onClick={() => downloadPDF(ev.payment_pdf_path)} disabled={!ev.payment_pdf_path} style={{ flex: 1, padding: "8px", borderRadius: "8px", border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: "12px", fontWeight: "bold" }}>💰 Payment PDF</button>
                      </div>

                      {ev.description && (
                        <div style={{ marginBottom: "15px", padding: "15px", background: "rgba(79, 140, 255, 0.08)", borderRadius: "12px", border: "1px solid rgba(79, 140, 255, 0.2)" }}>
                          <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "bold", color: "#4f8cff", marginBottom: "8px", textTransform: "uppercase" }}>Organizer's Reason / Description</label>
                          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-primary)", whiteSpace: "pre-wrap" }}>{ev.description}</p>
                        </div>
                      )}

                      <div style={{ marginTop: "15px", padding: "15px", background: "var(--bg-color)", borderRadius: "12px", border: "1px dashed var(--border-color)" }}>
                        <label style={{ display: "block", fontSize: "0.75rem", fontWeight: "bold", color: "var(--text-secondary)", marginBottom: "8px", textTransform: "uppercase" }}>Admin Feedback / Rejection Reason</label>
                        {ev.admin_feedback && (
                          <div style={{ marginBottom: "10px", padding: "10px", background: "#fff", borderRadius: "8px", fontSize: "0.9rem", color: "#2d3436", borderLeft: "4px solid #4f8cff" }}>
                            💬 <strong>Previous:</strong> {ev.admin_feedback}
                          </div>
                        )}
                        <div style={{ display: "flex", gap: "10px" }}>
                          <textarea 
                            placeholder="Type feedback or rejection reason here..."
                            value={localFeedback[ev.id] || ""}
                            onChange={(e) => setLocalFeedback(prev => ({ ...prev, [ev.id]: e.target.value }))}
                            style={{ flex: 1, padding: "10px", borderRadius: "8px", border: "1px solid #ddd", fontSize: "0.85rem", resize: "none", height: "45px" }}
                          />
                          <button 
                            onClick={() => postRemark(ev.id)}
                            style={{ padding: "0 15px", background: "#4f8cff", color: "#fff", border: "none", borderRadius: "8px", fontSize: "0.75rem", fontWeight: "bold", cursor: "pointer" }}
                          >
                            Send Remark
                          </button>
                        </div>
                      </div>

                      {(ev.status === "pending" || ev.status === "waitlisted" || ev.status === "payment_uploaded") && (
                        <div style={{ display: "flex", gap: "10px", marginTop: "15px" }}>
                          {(ev.status === "pending" || ev.status === "waitlisted") && !ev.payment_pdf_path && (
                            <button onClick={() => requirePayment(ev.id)} style={{ flex: 1, padding: "12px", background: "#f39c12", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>Require Payment</button>
                          )}
                          {ev.status === "payment_uploaded" && (
                             <button onClick={() => approve(ev.id)} style={{ flex: 1, padding: "12px", background: "#2ecc71", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>Final Approve ✅</button>
                          )}
                          <button onClick={() => reject(ev.id)} style={{ flex: 1, padding: "12px", background: isDarkMode ? "#333" : "#f8f9fa", color: "#e74c3c", border: `1px solid #e74c3c`, borderRadius: "10px", fontWeight: "bold", cursor: "pointer" }}>Reject Request</button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </main>

        {!showSystemAdmin && (
          <aside>
            <section style={{ background: "var(--card-bg)", padding: "20px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "30px", color: "var(--text-primary)" }}>
              <h3 style={{ fontSize: "1.1rem", marginBottom: "20px", color: "var(--header-text)" }}>Global Calendar</h3>
              <Calendar tileClassName={tileClassName} onClickDay={handleDateClick} minDate={new Date()} />
              <div style={{ marginTop: "15px", display: "flex", gap: "10px", flexWrap: "wrap", fontSize: "11px", color: "var(--text-secondary)", fontWeight: "600" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <div style={{ width: "12px", height: "12px", background: "#ff7675", borderRadius: "3px" }}></div> Unavailable
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <div style={{ width: "12px", height: "12px", background: "#ffeaa7", borderRadius: "3px" }}></div> Partially available
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <div style={{ width: "12px", height: "12px", background: "#b2bec3", borderRadius: "3px" }}></div> Holiday/Maintenance
                </div>
              </div>
            </section>

            <div style={{ background: "#2d3436", padding: "25px", borderRadius: "20px", color: "#fff" }}>
              <h4 style={{ margin: "0 0 10px 0" }}>System Monitor</h4>
              <p style={{ fontSize: "12px", opacity: 0.8, marginBottom: "15px" }}>Real-time logs for all administrative actions.</p>
              <div style={{ fontSize: "11px", fontFamily: "monospace", color: "#00b894" }}>
                <div>[SEC] LOGIN ATTEMPT: OK</div>
                <div>[API] CALENDAR_SYNC: 20ms</div>
                <div>[DB] BACKUP_READY: 02:00</div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
