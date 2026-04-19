import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { getMyEvents, getAllEvents } from "../services/eventService";

export default function Dashboard() {
  const { userRole, token } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);

  const dashboardLinks = {
    admin: [
      { path: "/admin/dashboard", label: "Admin Portal", desc: "Manage all events, users, and approvals." },
    ],
    staff: [
      { path: "/staff/dashboard", label: "Staff Portal", desc: "Create and track department event bookings." },
    ],
    student: [
      { path: "/student/dashboard", label: "Student Portal", desc: "Book venues and manage your event approvals." },
    ],
  };

  const links = dashboardLinks[userRole] || [];

  useEffect(() => {
    const fetchStats = async () => {
      if (!token) return;
      try {
        setLoading(true);
        let data = [];
        if (userRole === "admin") {
          data = await getAllEvents(token);
        } else {
          data = await getMyEvents(token);
        }

        const counts = {
          total: data.length,
          pending: data.filter(e => e.status === "pending").length,
          approved: data.filter(e => e.status === "approved").length,
          rejected: data.filter(e => e.status === "rejected").length,
        };

        const roleStats = {
          student: [
            { label: "My Bookings", value: counts.total },
            { label: "Pending", value: counts.pending },
            { label: "Approved", value: counts.approved },
            { label: "Rejected", value: counts.rejected },
          ],
          staff: [
            { label: "Dept Bookings", value: counts.total },
            { label: "Pending Approval", value: counts.pending },
            { label: "Approved", value: counts.approved },
            { label: "Rejected", value: counts.rejected },
          ],
          admin: [
            { label: "Total Bookings", value: counts.total },
            { label: "Pending Actions", value: counts.pending },
            { label: "Active Approved", value: counts.approved },
            { label: "Rejected", value: counts.rejected },
          ],
        }[userRole] || [];

        setStats(roleStats);
      } catch (err) {
        console.error("Failed to fetch dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [userRole, token]);

  return (
    <div style={styles.container}>
      <div style={styles.overlay}></div>
      <div style={styles.content}>
        <header style={styles.header}>
          <h1 style={styles.welcomeText}>
            Welcome back, <span style={styles.roleText}>{userRole?.toUpperCase()}</span>
          </h1>
          <p style={styles.subText}>Everything you need to manage your events in one place.</p>
        </header>

        <section style={styles.statsGrid}>
          {loading ? (
            <div style={{ textAlign: "center", gridColumn: "1 / -1", padding: "20px", color: "#fff" }}>Loading stats...</div>
          ) : (
            stats.map((stat, i) => (
              <div key={i} style={styles.statCard}>
                <div style={styles.statLine}></div>
                <h3 style={styles.statValue}>{stat.value}</h3>
                <p style={styles.statLabel}>{stat.label}</p>
              </div>
            ))
          )}
        </section>

        <section style={styles.portalSection}>
          <h2 style={styles.sectionTitle}>Access Your Portal</h2>
          <div style={styles.linksContainer}>
            {links.map((link) => (
              <div key={link.path} style={styles.portalCard}>
                <div style={styles.portalIcon}>🏛️</div>
                <h3 style={styles.portalLabel}>{link.label}</h3>
                <p style={styles.portalDesc}>{link.desc}</p>
                <button
                  onClick={() => navigate(link.path)}
                  style={styles.button}
                  onMouseOver={(e) => (e.target.style.transform = "translateY(-2px)")}
                  onMouseOut={(e) => (e.target.style.transform = "translateY(0)")}
                >
                  Enter Dashboard
                </button>
              </div>
            ))}
          </div>
        </section>

        <footer style={styles.footer}>
          <div style={styles.infoBox}>
            <h4>📢 Important Notice</h4>
            <p>Please ensure all PDF documents are uploaded correctly for event approval.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "calc(100vh - 80px)",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "40px 20px",
    background: "#f0f4f8",
    overflow: "hidden",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "300px",
    background: "linear-gradient(135deg, #4f8cff 0%, #6ee7b7 100%)",
    zIndex: 0,
    borderRadius: "0 0 50% 50% / 0 0 20% 20%",
  },
  content: {
    zIndex: 1,
    width: "100%",
    maxWidth: "1000px",
    animation: "fadeInUp 0.6s ease-out",
  },
  header: {
    textAlign: "center",
    color: "#fff",
    marginBottom: "50px",
  },
  welcomeText: {
    fontSize: "2.5rem",
    fontWeight: "800",
    margin: 0,
    textShadow: "0 2px 10px rgba(0,0,0,0.1)",
  },
  roleText: {
    color: "#fff",
    textDecoration: "underline",
    textDecorationColor: "rgba(255,255,255,0.4)",
  },
  subText: {
    fontSize: "1.1rem",
    opacity: 0.9,
    marginTop: "10px",
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
    marginBottom: "40px",
  },
  statCard: {
    background: "#fff",
    padding: "25px",
    borderRadius: "16px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.05)",
    textAlign: "center",
    position: "relative",
    overflow: "hidden",
  },
  statLine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "4px",
    background: "#4f8cff",
  },
  statValue: {
    fontSize: "2rem",
    fontWeight: "800",
    color: "#2d3436",
    margin: "0 0 5px 0",
  },
  statLabel: {
    fontSize: "0.9rem",
    color: "#636e72",
    fontWeight: "600",
    margin: 0,
    textTransform: "uppercase",
  },
  portalSection: {
    background: "#fff",
    padding: "40px",
    borderRadius: "24px",
    boxShadow: "0 20px 50px rgba(0,0,0,0.1)",
    marginBottom: "40px",
  },
  sectionTitle: {
    fontSize: "1.5rem",
    fontWeight: "700",
    color: "#2d3436",
    marginBottom: "30px",
    textAlign: "center",
  },
  linksContainer: {
    display: "flex",
    justifyContent: "center",
    gap: "30px",
  },
  portalCard: {
    maxWidth: "350px",
    textAlign: "center",
    padding: "20px",
  },
  portalIcon: {
    fontSize: "3rem",
    marginBottom: "15px",
  },
  portalLabel: {
    fontSize: "1.3rem",
    fontWeight: "700",
    color: "#4f8cff",
    margin: "0 0 10px 0",
  },
  portalDesc: {
    color: "#636e72",
    lineHeight: "1.6",
    marginBottom: "25px",
  },
  button: {
    padding: "12px 30px",
    borderRadius: "12px",
    border: "none",
    background: "linear-gradient(135deg, #4f8cff 0%, #3498db 100%)",
    color: "#fff",
    fontSize: "1rem",
    fontWeight: "700",
    cursor: "pointer",
    boxShadow: "0 8px 15px rgba(79, 140, 255, 0.3)",
    transition: "all 0.3s ease",
  },
  footer: {
    width: "100%",
  },
  infoBox: {
    background: "#fffbe6",
    border: "1px solid #ffe58f",
    padding: "20px",
    borderRadius: "12px",
    color: "#856404",
  },
};
