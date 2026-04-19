import React, { useEffect, useState } from "react";
import { getMonthlyReport, getYearlyReport } from "../services/eventService";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function BookingReports() {
  const { token } = useAuth();
  const { isDarkMode } = useTheme();
  const [monthlyData, setMonthlyData] = useState([]);
  const [yearlyData, setYearlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("monthly");

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const [monthly, yearly] = await Promise.all([
          getMonthlyReport(token),
          getYearlyReport(token)
        ]);
        setMonthlyData(monthly);
        setYearlyData(yearly);
      } catch (err) {
        console.error("Failed to load reports", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [token]);

  if (loading) return <div style={{ padding: "20px", textAlign: "center" }}>📊 Generating Reports...</div>;

  const data = activeTab === "monthly" ? monthlyData : yearlyData;

  return (
    <div className="reports-container" style={{ animation: "fadeIn 0.5s ease-out" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <h3 style={{ margin: 0, fontSize: "1.5rem", color: "var(--header-text)" }}>📍 Booking Analytics</h3>
        <div style={{ display: "flex", background: "var(--bg-color)", padding: "5px", borderRadius: "12px" }}>
          <button
            onClick={() => setActiveTab("monthly")}
            style={{
              padding: "10px 20px",
              backgroundColor: activeTab === "monthly" ? "var(--card-bg)" : "transparent",
              color: activeTab === "monthly" ? "#4f8cff" : "var(--text-secondary)",
              border: "none",
              borderRadius: "10px",
              cursor: "pointer",
              fontWeight: "bold",
              boxShadow: activeTab === "monthly" ? "0 4px 10px rgba(0,0,0,0.1)" : "none",
              transition: "all 0.3s ease"
            }}
          >
            Monthly
          </button>
          <button
            onClick={() => setActiveTab("yearly")}
            style={{
              padding: "10px 20px",
              backgroundColor: activeTab === "yearly" ? "var(--card-bg)" : "transparent",
              color: activeTab === "yearly" ? "#4f8cff" : "var(--text-secondary)",
              border: "none",
              borderRadius: "10px",
              cursor: "pointer",
              fontWeight: "bold",
              boxShadow: activeTab === "yearly" ? "0 4px 10px rgba(0,0,0,0.1)" : "none",
              transition: "all 0.3s ease"
            }}
          >
            Yearly
          </button>
        </div>
      </header>

      {data.length === 0 ? (
        <div style={{ padding: "60px", textAlign: "center", border: "2px dashed var(--border-color)", borderRadius: "20px" }}>
          <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>No data available for the selected period.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "20px" }}>
          {data.map((item, index) => {
            const period = activeTab === "monthly" ? item.month : item.year;
            const revenue = parseFloat(item.total_revenue || 0).toLocaleString();
            
            return (
              <div 
                key={index} 
                className="report-card" 
                style={{ 
                  background: "var(--card-bg)", 
                  padding: "25px", 
                  borderRadius: "20px", 
                  boxShadow: "0 10px 30px rgba(0,0,0,0.03)",
                  border: "1px solid var(--border-color)",
                  display: "grid",
                  gridTemplateColumns: "150px 1fr",
                  gap: "30px",
                  alignItems: "center"
                }}
              >
                <div style={{ textAlign: "center", borderRight: "1px solid var(--border-color)", paddingRight: "30px" }}>
                  <h4 style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "1px" }}>Period</h4>
                  <p style={{ margin: "5px 0 0 0", fontSize: "1.4rem", fontWeight: "800", color: "#4f8cff" }}>{period}</p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "20px" }}>
                  <StatItem label="Total Bookings" value={item.total_bookings} icon="📅" color="#2d3436" />
                  <StatItem label="Revenue" value={`₹${revenue}`} icon="💰" color="#9b59b6" isBold />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .report-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .report-card:hover { transform: translateY(-3px); box-shadow: 0 15px 35px rgba(0,0,0,0.06); }
      `}</style>
    </div>
  );
}

function StatItem({ label, value, icon, color, isBold }) {
  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ margin: "0 0 5px 0", fontSize: "0.7rem", color: "var(--text-secondary)", fontWeight: "bold", textTransform: "uppercase" }}>{label}</p>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
        <span style={{ fontSize: "1.1rem" }}>{icon}</span>
        <span style={{ 
          fontSize: "1.2rem", 
          fontWeight: isBold ? "900" : "700", 
          color: color,
          fontFamily: "monospace"
        }}>{value}</span>
      </div>
    </div>
  );
}
