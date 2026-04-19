import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import { getMyEvents, submitEvent, payOnline, getCalendarData, submitReport, getMyReports } from "../services/eventService";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { formatDate, getCalendarState, isVenueAvailable, VENUES, isLastSundayOfMonth } from "../utils/calendarUtils";
import ReceiptModal from "../components/ReceiptModal";
import { cancelEvent, updateEvent, submitEmergencyRequest, getMyEmergencyRequests } from "../services/eventService";

const getMinBookingDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d;
};


const MAX_DATE = new Date("2026-12-31");

export default function StudentDashboard() {
    const { user, token } = useAuth();
    const { showNotification } = useNotification();
    const MIN_DATE = getMinBookingDate();
    const CALENDAR_MIN = new Date();
    const [events, setEvents] = useState([]); // Personal events
    const [globalEvents, setGlobalEvents] = useState([]); // All events for calendar
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [dayInfo, setDayInfo] = useState(null);
    const [myReports, setMyReports] = useState([]);

    const [selectedEventForReceipt, setSelectedEventForReceipt] = useState(null);
    const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

    const handleDownloadReceipt = (event) => {
        setSelectedEventForReceipt(event);
        setIsReceiptModalOpen(true);
    };

    const { isDarkMode, toggleTheme } = useTheme();
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [venueFilter, setVenueFilter] = useState("all");

    const [selectedDate, setSelectedDate] = useState(null);
    const [formData, setFormData] = useState({
        eventName: "",
        venue: "",
        details: "",
        audienceCount: "",
        organizationApproval: null,
        payment: null,
    });

    const [showReportModal, setShowReportModal] = useState(false);
    const [reportData, setReportData] = useState({
        issueType: "",
        otherIssue: "",
        description: "",
    });
    const [submittingReport, setSubmittingReport] = useState(false);

    // Emergency Booking States
    const [showEmergencyModal, setShowEmergencyModal] = useState(false);
    const [emergencyData, setEmergencyData] = useState({ event_date: "", reason: "" });
    const [emergencyRequests, setEmergencyRequests] = useState([]);

    // Edit Event States
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [editFormData, setEditFormData] = useState({ title: "", description: "", event_time: "", audience_count: "" });

    const fetchData = async () => {
        try {
            setLoading(true);
            const [personalData, calendarData, reportHistory, emergencyHistory] = await Promise.all([
                getMyEvents(token),
                getCalendarData(token),
                getMyReports(token),
                getMyEmergencyRequests(token)
            ]);
            setEvents((personalData || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
            setGlobalEvents(calendarData || []);
            setMyReports((reportHistory || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
            setEmergencyRequests((emergencyHistory || []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
        } catch (err) {
            showNotification("Failed to fetch dashboard data", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token) fetchData();
    }, [token]);

    const handleDateClick = (date) => {
        const formatted = formatDate(date);
        
        // 5-Day Lead Time Check
        const today = new Date();
        today.setHours(0,0,0,0);
        const diffDays = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) {
            showNotification("You cannot select past dates!", "error");
            setSelectedDate(null);
            return;
        }

        if (diffDays < 5) {
            // Check if there is an APPROVED emergency request for this specific date
            const hasEmergency = emergencyRequests.some(req => 
                formatDate(new Date(req.event_date)) === formatted && req.status === 'approved'
            );
            
            if (!hasEmergency) {
                showNotification(`Bookings must be made 5 days in advance. For emergencies, use the "🚨 Emergency Booking" button.`, 'error');
                setSelectedDate(null);
                setDayInfo(`🚫 This date is within the 5-day lead time. (Emergency Approval Required)`);
                return;
            } else {
                showNotification(`Emergency bypass active for ${formatted}!`, 'success');
            }
        }

        const dayState = getCalendarState(globalEvents, date);

        if (dayState === 'holiday') {
            showNotification("Sinhala & Tamil New Year Holiday. The auditoriums are unavailable.", 'warning');
            setDayInfo("🌴 Sinhala & Tamil New Year Holiday: Auditoriums are unavailable.");
            setSelectedDate(null);
            return;
        }

        if (dayState === 'blocked') {
            showNotification(`The date ${formatted} is fully booked!`, 'error');
            setDayInfo(`❌ NO AUDITORIUMS AVAILABLE on ${formatted}`);
            setSelectedDate(null);
            return;
        }

        // If pending, identify which venue is available
        if (dayState === 'pending') {
            const availableVenues = VENUES.filter(v => isVenueAvailable(globalEvents, date, v));
            const bookedVenues = VENUES.filter(v => !isVenueAvailable(globalEvents, date, v));
            setDayInfo(`⚠️ Partial Availability: ${availableVenues.join(", ")} is AVAILABLE. (Note: ${bookedVenues.join(", ")} is already taken)`);
        } else {
            setDayInfo(`✅ Both auditoriums are available on ${formatted}.`);
        }

        // Check venue-specific availability
        if (formData.venue) {
            const available = isVenueAvailable(globalEvents, date, formData.venue);
            if (!available) {
                showNotification(`${formData.venue} is already booked on this date! Please choose another slot.`, 'error');
                setSelectedDate(null);
                return;
            }
        }

        setSelectedDate(formatted);
    };

    const handleFormChange = (e) => {
        const { name, value, files } = e.target;
        if (files) {
            if (files[0] && files[0].type !== "application/pdf") {
                showNotification("Only PDF files are allowed!", "error");
                return;
            }
            setFormData({ ...formData, [name]: files[0] });
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
            // If venue changes, re-check current date
            if (name === 'venue' && selectedDate) {
                const available = isVenueAvailable(globalEvents, new Date(selectedDate), value);
                if (!available) {
                    showNotification(`${value} is already booked on this date!`, 'error');
                    setDayInfo(`❌ ${value} is booked on ${selectedDate}`);
                    setSelectedDate(null);
                } else {
                    setDayInfo(`✅ ${value} is available on ${selectedDate}`);
                }
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedDate || !formData.eventName || !formData.venue || !formData.organizationApproval) {
            showNotification("Please fill in all fields and select an available date!", 'warning');
            return;
        }

        const submitData = new FormData();
        submitData.append("title", formData.eventName);
        submitData.append("description", formData.details);
        submitData.append("event_date", selectedDate);
        submitData.append("venue", formData.venue);
        submitData.append("audience_count", formData.audienceCount);
        submitData.append("organizationApproval", formData.organizationApproval);

        try {
            setLoading(true);
            await submitEvent(submitData, token);
            showNotification("Event submitted successfully!", 'success');
            setFormData({ eventName: "", venue: "", details: "", organizationApproval: null, payment: null });
            setSelectedDate(null);
            setShowForm(false);
            fetchData();
        } catch (err) {
            showNotification("Failed to submit event", "error");
        } finally {
            setLoading(false);
        }
    };

    // --- NEW HANDLERS ---

    const handleEmergencySubmit = async (e) => {
        e.preventDefault();
        try {
            await submitEmergencyRequest(emergencyData, token);
            showNotification("Emergency Request sent to Admin!", "success");
            setShowEmergencyModal(false);
            setEmergencyData({ event_date: "", reason: "" });
            fetchData();
        } catch (err) {
            showNotification("Failed to send request", "error");
        }
    };

    const handleCancelEvent = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this booking?")) return;
        try {
            await cancelEvent(id, token);
            showNotification("Booking cancelled", "info");
            fetchData();
        } catch (err) {
            showNotification(err.message, "error");
        }
    };

    const handleOpenEdit = (event) => {
        setEditingEvent(event);
        setEditFormData({
            title: event.title,
            description: event.description || "",
            event_date: event.event_date,
            venue: event.venue,
            audience_count: event.audience_count
        });
        setShowEditModal(true);
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        try {
            await updateEvent(editingEvent.id, editFormData, token);
            showNotification("Event updated!", "success");
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            showNotification(err.message, "error");
        }
    };

    const handlePaymentUpload = async (eventId, file) => {
        try {
            setLoading(true);
            const { uploadPaymentPDF } = await import("../services/eventService");
            await uploadPaymentPDF(eventId, file, token);
            showNotification("Payment receipt uploaded successfully! Now awaiting final approval.", "success");
            fetchData();
        } catch (err) {
            showNotification("Failed to upload payment receipt", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleReportSubmit = async (e) => {
        e.preventDefault();
        const issue = reportData.issueType === "Other" ? reportData.otherIssue : reportData.issueType;
        if (!issue) {
            showNotification("Please select or type an issue type", "warning");
            return;
        }

        try {
            setSubmittingReport(true);
            await submitReport({ issue_type: issue, description: reportData.description }, token);
            showNotification("Issue reported successfully!", "success");
            setShowReportModal(false);
            setReportData({ issueType: "", otherIssue: "", description: "" });
        } catch (err) {
            showNotification("Failed to submit report", "error");
        } finally {
            setSubmittingReport(false);
        }
    };


    const tileClassName = ({ date, view }) => {
        if (view === "month") {
            const formatted = formatDate(date);
            if (selectedDate === formatted) return "selected-date";

            const state = getCalendarState(globalEvents, date);
            if (state === 'holiday' || state === 'maintenance') return "maintenance-date";
            if (state === 'blocked') return "blocked-date";
            if (state === 'pending') return "pending-date";
        }
    };

    if (loading && !events.length) return <div style={{ padding: "40px", textAlign: "center" }}>Loading your dashboard...</div>;

    const dashboardStats = [
        { label: "My Bookings", value: events.length, icon: "📅", color: "#4f8cff" },
        { label: "Approved", value: events.filter(e => e.status === 'approved').length, icon: "✅", color: "#27ae60" },
        { label: "Pending", value: events.filter(e => e.status === 'pending').length, icon: "⏳", color: "#f39c12" },
        { label: "Rejected", value: events.filter(e => e.status === 'rejected').length, icon: "❌", color: "#e74c3c" },
    ];

    const confirmedBookings = (events || []).filter(event => {
        const matchesSearch = (event?.title || "").toLowerCase().includes((searchTerm || "").toLowerCase());
        const matchesStatus = statusFilter === "all" || event?.status === statusFilter;
        const matchesVenue = venueFilter === "all" || event?.venue === venueFilter;
        const isConfirmedType = ['approved', 'rejected', 'payment_required', 'payment_uploaded'].includes(event?.status);
        return matchesSearch && matchesStatus && matchesVenue && isConfirmedType;
    });

    const pendingRequests = (events || []).filter(event => {
        const isPendingType = event?.status === 'pending';
        return isPendingType;
    });

    return (
        <div className="student-dashboard-container" style={{ padding: "30px", maxWidth: "1200px", margin: "0 auto", fontFamily: "Inter, sans-serif" }}>
            <header style={{ marginBottom: "40px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                    <h2 style={{ fontSize: "2.2rem", fontWeight: "800", color: "var(--header-text)", marginBottom: "8px" }}>Student Dashboard</h2>
                    <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>Welcome back, <strong>STUDENT</strong>. Manage your campus event bookings here.</p>
                </div>
                <button 
                    onClick={toggleTheme} 
                    style={{ background: "var(--card-bg)", border: "1px solid var(--border-color)", padding: "10px", borderRadius: "12px", cursor: "pointer", fontSize: "1.5rem", boxShadow: "0 4px 6px rgba(0,0,0,0.05)" }}
                    title="Toggle Theme"
                >
                    {isDarkMode ? "☀️" : "🌙"}
                </button>
            </header>

            {/* Inject custom calendar styles */}
            <style>{`
        .selected-date { background: #2ecc71 !important; color: white !important; border-radius: 8px; }
        .blocked-date { background: #ff7675 !important; color: white !important; border-radius: 8px; opacity: 0.8; }
        .pending-date { background: #ffeaa7 !important; color: #d35400 !important; border-radius: 8px; }
        .maintenance-date { background: #b2bec3 !important; color: white !important; border-radius: 8px; }
        .react-calendar { border: none; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.05); padding: 10px; max-width: 400px; width: 100%; }
        .react-calendar__tile { font-weight: 600; padding: 12px !important; display: flex !important; align-items: center; justify-content: center; height: 50px; }
        .react-calendar__month-view__days__tile { flex-basis: 14.2857% !important; max-width: 14.2857% !important; }
        .emergency-calendar { background: #fff; border: 1px solid #ff7675; }
        .emergency-calendar .react-calendar__tile:disabled { background-color: #f1f2f6 !important; color: #ced6e0 !important; cursor: not-allowed; }
        .emergency-calendar .react-calendar__tile--active { background: #f39c12 !important; color: white !important; }
      `}</style>

            <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px", marginBottom: "40px" }}>
                {dashboardStats.map((stat, i) => (
                    <div key={i} className="dashboard-glass" style={{ padding: "20px", borderRadius: "16px", boxShadow: "0 4px 15px rgba(0,0,0,0.05)", display: "flex", alignItems: "center", gap: "15px", borderLeft: `6px solid ${stat.color}`, color: "var(--text-primary)" }}>
                        <span style={{ fontSize: "2.5rem" }}>{stat.icon}</span>
                        <div>
                            <h3 style={{ margin: 0, fontSize: "1.8rem", fontWeight: "800", color: "var(--header-text)" }}>{stat.value}</h3>
                            <p style={{ margin: 0, color: "var(--text-secondary)", fontWeight: "600", fontSize: "0.9rem", textTransform: "uppercase" }}>{stat.label}</p>
                        </div>
                    </div>
                ))}
            </section>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 350px", gap: "30px", alignItems: "start" }}>
                <main>
                    <section style={{ marginBottom: "40px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h3 style={{ fontSize: "1.5rem", color: "var(--header-text)" }}>Your Event Bookings</h3>
                            <div style={{ display: "flex", gap: "10px" }}>
                                {!showForm && (
                                    <div style={{ display: "flex", gap: "10px" }}>
                                        <button
                                            onClick={() => setShowForm(true)}
                                            style={{ padding: "10px 20px", backgroundColor: "#4f8cff", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", boxShadow: "0 4px 10px rgba(79, 140, 255, 0.3)" }}
                                        >
                                            + Book New Event
                                        </button>
                                        <button
                                            onClick={() => setShowEmergencyModal(true)}
                                            style={{ padding: "10px 20px", backgroundColor: "#f39c12", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", boxShadow: "0 4px 10px rgba(243, 156, 18, 0.3)" }}
                                        >
                                            🚨 Emergency Booking
                                        </button>
                                    </div>
                                )}
                                <button
                                    onClick={() => setShowReportModal(true)}
                                    style={{ padding: "10px 20px", backgroundColor: "#e74c3c", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", boxShadow: "0 4px 10px rgba(231, 76, 60, 0.3)" }}
                                >
                                    ⚠️ Report Issue
                                </button>
                            </div>
                        </div>

                        {/* Search and Filters */}
                        <div style={{ display: "flex", gap: "15px", marginBottom: "25px", flexWrap: "wrap", background: "var(--card-bg)", padding: "15px", borderRadius: "12px", border: "1px solid var(--border-color)" }}>
                            <input 
                                type="text" 
                                placeholder="Search events..." 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ flex: 1, minWidth: "200px", padding: "10px", borderRadius: "8px", border: "1px solid var(--border-color)", background: "var(--bg-color)", color: "var(--text-primary)" }}
                            />
                            <select 
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border-color)", background: "var(--bg-color)", color: "var(--text-primary)" }}
                            >
                                <option value="all">All Status</option>
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="rejected">Rejected</option>
                            </select>
                            <select 
                                value={venueFilter}
                                onChange={(e) => setVenueFilter(e.target.value)}
                                style={{ padding: "10px", borderRadius: "8px", border: "1px solid var(--border-color)", background: "var(--bg-color)", color: "var(--text-primary)" }}
                            >
                                <option value="all">All Venues</option>
                                {VENUES.map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>

                        {showForm && (
                            <div style={{ border: "1px solid #e0e0e0", padding: "30px", borderRadius: "16px", marginBottom: "30px", backgroundColor: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                                    <h3 style={{ margin: 0 }}>Event Booking Form</h3>
                                    <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", color: "#e74c3c", cursor: "pointer", fontWeight: "bold" }}>Cancel</button>
                                </div>
                                <form onSubmit={handleSubmit}>
                                    <div style={{ marginBottom: "20px" }}>
                                        <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Event Name *</label>
                                        <input type="text" name="eventName" value={formData.eventName} onChange={handleFormChange} required style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "8px", boxSizing: "border-box" }} placeholder="e.g. Annual Tech Symposium" />
                                    </div>

                                    <div style={{ marginBottom: "20px" }}>
                                        <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Expected Audience Count *</label>
                                        <input 
                                            type="number" 
                                            name="audienceCount" 
                                            value={formData.audienceCount} 
                                            onChange={handleFormChange} 
                                            required 
                                            min="1"
                                            style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "8px", boxSizing: "border-box" }} 
                                            placeholder="e.g. 150" 
                                        />
                                        {formData.audienceCount > 100 && (
                                            <div style={{ marginTop: "10px", padding: "12px", backgroundColor: "#fff3e0", borderRadius: "8px", color: "#e65100", fontWeight: "600", border: "1px solid #ffe0b2" }}>
                                                💡 Since your audience is over 100, we recommend selecting **A8 auditorium** for better capacity.
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ marginBottom: "20px" }}>
                                        <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Venue *</label>
                                        <select name="venue" value={formData.venue} onChange={handleFormChange} required style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "8px" }}>
                                            <option value="">Select Venue</option>
                                            {VENUES.map(v => <option key={v} value={v}>{v}</option>)}
                                        </select>
                                    </div>

                                    <div style={{ marginBottom: "20px" }}>
                                        <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Select Date *</label>
                                        <div style={{ display: "flex", justifyContent: "center", background: "#f9f9f9", padding: "10px", borderRadius: "8px", flexDirection: "column", alignItems: "center" }}>
                                            <Calendar onChange={handleDateClick} value={selectedDate ? new Date(selectedDate) : CALENDAR_MIN} minDate={CALENDAR_MIN} maxDate={MAX_DATE} tileClassName={tileClassName} />

                                            {/* Calendar Legend */}
                                            <div style={{ marginTop: "15px", display: "flex", gap: "15px", fontSize: "12px", color: "#636e72", fontWeight: "600" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                                    <div style={{ width: "12px", height: "12px", background: "#2ecc71", borderRadius: "3px" }}></div> Selected
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                                    <div style={{ width: "12px", height: "12px", background: "#ffeaa7", borderRadius: "3px" }}></div> Partially available
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                                    <div style={{ width: "12px", height: "12px", background: "#ff7675", borderRadius: "3px" }}></div> Unavailable
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                                    <div style={{ width: "12px", height: "12px", background: "#b2bec3", borderRadius: "3px" }}></div> Holiday/Maintenance
                                                </div>
                                            </div>
                                        </div>
                                        {dayInfo && <div style={{ marginTop: "10px", padding: "12px", backgroundColor: "#e3f2fd", borderRadius: "8px", color: "#1976d2", fontWeight: "600" }}>{dayInfo}</div>}
                                    </div>

                                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "20px", marginBottom: "25px" }}>
                                        <div>
                                            <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Approval Letter (PDF) *</label>
                                            <input type="file" name="organizationApproval" accept=".pdf" onChange={handleFormChange} required style={{ width: "100%" }} />
                                        </div>
                                    </div>

                                    <button type="submit" disabled={loading} style={{ width: "100%", padding: "14px", backgroundColor: "#2ecc71", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", fontSize: "1rem" }}>
                                        {loading ? "Processing..." : "Confirm & Submit Booking"}
                                    </button>
                                </form>
                            </div>
                        )}

                        <div style={{ display: "grid", gap: "20px", marginBottom: "40px" }}>
                            {confirmedBookings.length === 0 ? (
                                <div style={{ padding: "50px", textAlign: "center", background: "var(--card-bg)", borderRadius: "16px", border: "2px dashed var(--border-color)", color: "var(--text-secondary)" }}>
                                    <p>No confirmed bookings found matching your search.</p>
                                </div>
                            ) : (
                                confirmedBookings.map(event => (
                                    <div key={event.id} style={{ border: "1px solid var(--border-color)", padding: "20px", borderRadius: "16px", backgroundColor: "var(--card-bg)", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 4px 6px rgba(0,0,0,0.05)", transition: "transform 0.2s", color: "var(--text-primary)" }}>
                                        <div style={{ flex: 1 }}>
                                            <h4 style={{ margin: "0 0 10px 0", fontSize: "1.2rem", color: "var(--header-text)" }}>{event.title}</h4>
                                            <div style={{ display: "grid", gridTemplateColumns: "auto auto", gap: "15px", marginBottom: "12px" }}>
                                                <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>📅 {new Date(event.event_date).toLocaleDateString()}</span>
                                                <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>📍 {event.venue}</span>
                                            </div>
                                            
                                            {event.admin_feedback && (
                                                <div style={{ margin: "10px 0", padding: "12px", background: "#f1f2f6", borderRadius: "10px", fontSize: "0.9rem", borderLeft: "4px solid #4f8cff", color: "var(--text-primary)" }}>
                                                    💬 <strong>Admin Remark:</strong> {event.admin_feedback}
                                                </div>
                                            )}

                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                                                    <span style={{ padding: "6px 12px", borderRadius: "20px", fontSize: "11px", fontWeight: "bold", color: "#fff", backgroundColor: event.status === 'approved' ? "#2ecc71" : event.status === 'rejected' ? "#e74c3c" : "#f39c12" }}>
                                                        {event.status === 'payment_required' ? "PAYMENT REQUIRED" : event.status === 'pending' ? "PROCESSING" : event.status.toUpperCase()}
                                                    </span>
                                                    {(event.status === 'pending' || event.status === 'payment_required') && (
                                                        <button 
                                                            onClick={() => handleOpenEdit(event)}
                                                            style={{ background: "#4f8cff22", color: "#4f8cff", border: "none", padding: "5px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                                        >
                                                            ✏️ Edit
                                                        </button>
                                                    )}
                                                    {event.status !== 'rejected' && (
                                                        <button 
                                                            onClick={() => handleCancelEvent(event.id)}
                                                            style={{ background: "#e74c3c22", color: "#e74c3c", border: "none", padding: "5px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "bold" }}
                                                        >
                                                            ❌ Cancel
                                                        </button>
                                                    )}
                                                </div>
                                                {event.status === 'approved' && (
                                                    <button onClick={() => handleDownloadReceipt(event)} style={{ background: "transparent", color: "#4f8cff", border: "1.5px solid #4f8cff", padding: "5px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "12px", fontWeight: "bold", transition: "all 0.2s" }} onMouseOver={(e) => {e.target.style.backgroundColor="#4f8cff"; e.target.style.color="white"}} onMouseOut={(e) => {e.target.style.backgroundColor="transparent"; e.target.style.color="#4f8cff"}}>
                                                        📜 Download Receipt
                                                    </button>
                                                )}
                                            </div>

                                            {event.status === 'payment_required' && (
                                                <div style={{ marginTop: "15px", display: "flex", alignItems: "center", gap: "15px", padding: "15px", background: "#fff3e0", borderRadius: "10px", border: "1px solid #ffe0b2" }}>
                                                    <div>
                                                        <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", color: "#e65100", marginBottom: "5px" }}>Upload Payment Receipt (PDF)</label>
                                                        <input type="file" accept=".pdf" id={`pay-${event.id}`} style={{ fontSize: "12px" }} />
                                                    </div>
                                                    <button onClick={() => {
                                                        const file = document.getElementById(`pay-${event.id}`).files[0];
                                                        if (file) handlePaymentUpload(event.id, file);
                                                        else showNotification("Please select a PDF file first.", "warning");
                                                    }} style={{ background: "#f39c12", color: "white", padding: "8px 16px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "bold" }}>Submit Payment</button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Requests Under Review Section */}
                        {pendingRequests.length > 0 && (
                            <div style={{ marginBottom: "50px" }}>
                                <h3 style={{ fontSize: "1.5rem", color: "var(--header-text)", marginBottom: "20px" }}>Requests Under Review</h3>
                                <div style={{ display: "grid", gap: "15px" }}>
                                    {pendingRequests.map(event => (
                                        <div key={event.id} style={{ padding: "15px", borderRadius: "12px", border: "1px solid #f39c12", backgroundColor: "rgba(243, 156, 18, 0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div>
                                                <strong style={{ display: "block", marginBottom: "4px" }}>{event.title}</strong>
                                                <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                                                    📅 {new Date(event.event_date).toLocaleDateString()} | 📍 {event.venue}
                                                </div>
                                                <div style={{ marginTop: "5px", fontSize: "11px", fontWeight: "bold", color: "#f39c12" }}>
                                                    ⏳ PROCESSING
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", gap: "10px" }}>
                                                <button onClick={() => handleOpenEdit(event)} style={{ background: "none", border: "none", color: "#4f8cff", cursor: "pointer", fontSize: "12px", fontWeight: "bold" }}>Edit</button>
                                                <button onClick={() => handleCancelEvent(event.id)} style={{ background: "none", border: "none", color: "#e74c3c", cursor: "pointer", fontSize: "12px", fontWeight: "bold" }}>Cancel</button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Report History */}
                        <div style={{ marginTop: "50px" }}>
                            <h3 style={{ fontSize: "1.5rem", color: "var(--header-text)", marginBottom: "20px" }}>My Reported Issues</h3>
                            <div style={{ display: "grid", gap: "15px" }}>
                                {myReports.length === 0 ? (
                                    <p style={{ color: "var(--text-secondary)", fontStyle: "italic" }}>No issues reported yet.</p>
                                ) : (
                                    myReports.map(report => (
                                        <div key={report.id} style={{ padding: "15px", borderRadius: "12px", border: "1px solid var(--border-color)", backgroundColor: "var(--card-bg)" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                                                <strong style={{ color: "#e74c3c" }}>{report.issue_type}</strong>
                                                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{report.status.toUpperCase()}</span>
                                            </div>
                                            <p style={{ margin: "5px 0", fontSize: "14px", color: "var(--text-primary)" }}>{report.description}</p>
                                            {report.status === 'viewed' && (
                                                <span style={{ fontSize: "12px", color: "#27ae60", fontWeight: "bold" }}>● Admin has viewed this report</span>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </section>
                </main >

                <aside>
                    <section style={{ background: "var(--card-bg)", padding: "20px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "30px", color: "var(--text-primary)" }}>
                        <h3 style={{ fontSize: "1.1rem", marginBottom: "20px", color: "var(--header-text)" }}>Shared Availability</h3>
                        <Calendar tileClassName={tileClassName} onClickDay={handleDateClick} />
                        <div style={{ marginTop: "15px", display: "flex", gap: "10px", flexWrap: "wrap", fontSize: "11px", color: "var(--text-secondary)", fontWeight: "600" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                <div style={{ width: "12px", height: "12px", background: "#ff7675", borderRadius: "3px" }}></div> Unavailable
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                <div style={{ width: "12px", height: "12px", background: "#ffeaa7", borderRadius: "3px" }}></div> Partially available
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                <div style={{ width: "12px", height: "12px", background: "#b2bec3", borderRadius: "3px" }}></div> Maintenance
                            </div>
                        </div>
                    </section>

                    {/* EMERGENCY REQUESTS HISTORY */}
                    <div style={{ background: "var(--card-bg)", padding: "25px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "30px", color: "var(--text-primary)" }}>
                        <h4 style={{ margin: "0 0 15px 0" }}>⚡ Emergency Approval Requests</h4>
                        <div style={{ display: "grid", gap: "10px" }}>
                            {emergencyRequests.length === 0 ? (
                                <p style={{ fontSize: "12px", color: "var(--text-secondary)", fontStyle: "italic" }}>No emergency requests yet.</p>
                            ) : (
                                emergencyRequests.map(req => (
                                    <div key={req.id} style={{ padding: "10px", borderRadius: "10px", border: "1px solid var(--border-color)", fontSize: "12px" }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                                            <strong>{new Date(req.event_date).toLocaleDateString()}</strong>
                                            <span style={{ 
                                                color: req.status === 'approved' ? "#2ecc71" : req.status === 'rejected' ? "#e74c3c" : "#f39c12",
                                                fontWeight: "bold"
                                            }}>
                                                {req.status.toUpperCase()}
                                            </span>
                                        </div>
                                        <p style={{ margin: 0, opacity: 0.8 }}>{req.reason}</p>
                                        {req.admin_feedback && (
                                            <p style={{ margin: "5px 0 0 0", color: "#4f8cff", fontWeight: "600" }}>💬 {req.admin_feedback}</p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div style={{ background: "var(--card-bg)", padding: "25px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.05)", marginBottom: "30px", color: "var(--text-primary)" }}>
                        <h4 style={{ margin: "0 0 15px 0" }}>Booking Guidelines</h4>
                        <ul style={{ paddingLeft: "18px", color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: "1.6" }}>
                            <li>Select an available date on the calendar.</li>
                            <li>Ensure your **Approval Letter** is in PDF format.</li>
                            <li>Payment proof must be uploaded during booking.</li>
                            <li>Wait for Admin approval (usually 24-48 hours).</li>
                        </ul>
                    </div>


                    <div style={{ background: "linear-gradient(135deg, #0984e3, #74b9ff)", padding: "25px", borderRadius: "20px", color: "white" }}>
                        <h4 style={{ margin: "0 0 10px 0" }}>System Notification</h4>
                        <p style={{ fontSize: "0.85rem", opacity: 0.9 }}>Auditorium maintenance is scheduled for every last Sunday of the month.</p>
                    </div>
                </aside>
            </div >

            {/* Report Issue Modal */}
            {showReportModal && (
                <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.5)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "#fff", padding: "30px", borderRadius: "20px", width: "100%", maxWidth: "500px", boxShadow: "0 15px 50px rgba(0,0,0,0.2)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h3 style={{ margin: 0, color: "#2d3436" }}>Report a Problem</h3>
                            <button onClick={() => setShowReportModal(false)} style={{ background: "none", border: "none", fontSize: "1.5rem", cursor: "pointer", color: "#636e72" }}>&times;</button>
                        </div>
                        <form onSubmit={handleReportSubmit}>
                            <div style={{ marginBottom: "20px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Issue Type *</label>
                                <select 
                                    value={reportData.issueType} 
                                    onChange={(e) => setReportData({ ...reportData, issueType: e.target.value })}
                                    required
                                    style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px" }}
                                >
                                    <option value="">Select an issue</option>
                                    <option value="Chair shortage">Chair shortage</option>
                                    <option value="Electricity issue">Electricity issue</option>
                                    <option value="Mic shortage">Mic shortage</option>
                                    <option value="Other">Other (Type below)</option>
                                </select>
                            </div>

                            {reportData.issueType === "Other" && (
                                <div style={{ marginBottom: "20px" }}>
                                    <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Specify Issue *</label>
                                    <input 
                                        type="text" 
                                        value={reportData.otherIssue} 
                                        onChange={(e) => setReportData({ ...reportData, otherIssue: e.target.value })}
                                        required
                                        placeholder="Type your issue here..."
                                        style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box" }}
                                    />
                                </div>
                            )}

                            <div style={{ marginBottom: "20px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Additional Details</label>
                                <textarea 
                                    value={reportData.description} 
                                    onChange={(e) => setReportData({ ...reportData, description: e.target.value })}
                                    rows="4" 
                                    placeholder="Tell us more about the problem..."
                                    style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box", resize: "none" }}
                                />
                            </div>

                            <button 
                                type="submit" 
                                disabled={submittingReport}
                                style={{ width: "100%", padding: "14px", backgroundColor: "#e74c3c", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold", transition: "background 0.3s" }}
                            >
                                {submittingReport ? "Sending..." : "Submit Report"}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* EMERGENCY REQUEST MODAL */}
            {showEmergencyModal && (
                <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 3000 }}>
                    <div style={{ backgroundColor: "#fff", padding: "35px", borderRadius: "24px", width: "90%", maxWidth: "500px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
                            <h2 style={{ margin: 0, color: "#2d3436", fontSize: "1.5rem" }}>🚨 Emergency Booking Request</h2>
                            <button onClick={() => setShowEmergencyModal(false)} style={{ background: "none", border: "none", fontSize: "1.8rem", cursor: "pointer", color: "#636e72" }}>&times;</button>
                        </div>
                        <p style={{ color: "#636e72", fontSize: "0.95rem", marginBottom: "25px" }}>If you need to book an event with less than 5 days notice, explain your emergency below for Admin approval.</p>
                        <form onSubmit={handleEmergencySubmit}>
                            <div style={{ marginBottom: "20px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Event Date *</label>
                                <div style={{ display: "flex", justifyContent: "center", background: "#f9f9f9", padding: "15px", borderRadius: "12px", border: "1px solid #eee" }}>
                                    <Calendar 
                                        onChange={(date) => setEmergencyData({ ...emergencyData, event_date: formatDate(date) })}
                                        value={emergencyData.event_date ? new Date(emergencyData.event_date) : new Date()}
                                        minDate={new Date()}
                                        maxDate={new Date(new Date().setDate(new Date().getDate() + 4))}
                                        tileDisabled={({ date, view }) => {
                                            if (view === 'month') {
                                                const state = getCalendarState(globalEvents, date);
                                                return state === 'holiday' || state === 'maintenance';
                                            }
                                            return false;
                                        }}
                                        className="emergency-calendar"
                                    />
                                </div>
                                {emergencyData.event_date && (
                                    <p style={{ marginTop: "10px", fontSize: "14px", color: "#2d3436", fontWeight: "600" }}>
                                        Selected Date: <span style={{ color: "#f39c12" }}>{emergencyData.event_date}</span>
                                    </p>
                                )}
                            </div>
                            <div style={{ marginBottom: "25px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Reason for Urgency *</label>
                                <textarea 
                                    required 
                                    value={emergencyData.reason} 
                                    onChange={(e) => setEmergencyData({ ...emergencyData, reason: e.target.value })}
                                    placeholder="e.g. Last minute VIP guest visit, urgent departmental meeting..."
                                    rows="4"
                                    style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box", resize: "none" }} 
                                />
                            </div>
                            <button type="submit" style={{ width: "100%", padding: "15px", backgroundColor: "#f39c12", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "1rem" }}>
                                Send Request to Admin
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* EDIT EVENT MODAL */}
            {showEditModal && (
                <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 3000 }}>
                    <div style={{ backgroundColor: "#fff", padding: "35px", borderRadius: "24px", width: "90%", maxWidth: "550px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
                            <h2 style={{ margin: 0, color: "#2d3436" }}>✏️ Edit Event Details</h2>
                            <button onClick={() => setShowEditModal(false)} style={{ background: "none", border: "none", fontSize: "1.8rem", cursor: "pointer", color: "#636e72" }}>&times;</button>
                        </div>
                        <form onSubmit={handleEditSave}>
                            <div style={{ marginBottom: "15px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "5px" }}>Event Title</label>
                                <input 
                                    type="text" 
                                    value={editFormData.title} 
                                    onChange={(e) => setEditFormData({...editFormData, title: e.target.value})}
                                    style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box" }}
                                />
                            </div>

                            <div style={{ marginBottom: "15px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "5px" }}>Location (Venue) *</label>
                                <select 
                                    value={editFormData.venue} 
                                    onChange={(e) => setEditFormData({...editFormData, venue: e.target.value})}
                                    style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px" }}
                                >
                                    {VENUES.map(v => <option key={v} value={v}>{v}</option>)}
                                </select>
                            </div>

                            <div style={{ marginBottom: "20px" }}>
                                <label style={{ display: "block", fontWeight: "bold", marginBottom: "8px" }}>Change Date *</label>
                                <div style={{ display: "flex", justifyContent: "center", background: "#f9f9f9", padding: "10px", borderRadius: "15px" }}>
                                    <Calendar 
                                        onChange={(date) => {
                                            const formatted = formatDate(date);
                                            setEditFormData({...editFormData, event_date: formatted});
                                        }} 
                                        value={editFormData.event_date ? new Date(editFormData.event_date) : new Date()} 
                                        minDate={CALENDAR_MIN} 
                                        tileClassName={tileClassName} 
                                    />
                                </div>
                                <div style={{ marginTop: "10px", textAlign: "center" }}>
                                    <p style={{ fontSize: "12px", color: "#636e72", margin: "0 0 5px 0" }}>
                                        Current Selection: <strong>{editFormData.event_date ? formatDate(editFormData.event_date) : "None"}</strong>
                                    </p>
                                    {!isVenueAvailable(globalEvents, new Date(editFormData.event_date), editFormData.venue) && (
                                        <div style={{ padding: "8px", background: "#ffeef0", color: "#d63031", borderRadius: "8px", fontSize: "12px", fontWeight: "bold", border: "1px solid #fab1a0" }}>
                                            ⚠️ This venue is already TAKEN on the selected date!
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" }}>
                                <div style={{ marginBottom: "15px" }}>
                                    <label style={{ display: "block", fontWeight: "bold", marginBottom: "5px" }}>Participants</label>
                                    <input 
                                        type="number" 
                                        value={editFormData.audience_count} 
                                        onChange={(e) => setEditFormData({...editFormData, audience_count: e.target.value})}
                                        style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box" }}
                                    />
                                </div>
                                <div style={{ marginBottom: "15px" }}>
                                    <label style={{ display: "block", fontWeight: "bold", marginBottom: "5px" }}>Reason for Change / Description *</label>
                                    <textarea 
                                        required
                                        value={editFormData.description} 
                                        onChange={(e) => setEditFormData({...editFormData, description: e.target.value})}
                                        placeholder="Please explain why you are making these changes..."
                                        rows="3"
                                        style={{ width: "100%", padding: "12px", border: "1px solid #ddd", borderRadius: "10px", boxSizing: "border-box", resize: "none" }}
                                    />
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: "15px", marginTop: "20px" }}>
                                <button type="submit" style={{ flex: 1, padding: "15px", backgroundColor: "#2ecc71", color: "white", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold", fontSize: "1.1rem" }}>
                                    Okay
                                </button>
                                <button type="button" onClick={() => setShowEditModal(false)} style={{ flex: 1, padding: "15px", backgroundColor: "#dfe6e9", color: "#2d3436", border: "none", borderRadius: "12px", cursor: "pointer", fontWeight: "bold" }}>
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <ReceiptModal isOpen={isReceiptModalOpen} onClose={() => setIsReceiptModalOpen(false)} event={selectedEventForReceipt} />
        </div >
    );
}
