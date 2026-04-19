import React, { useEffect, useState } from "react";
import { getAuditLogs } from "../services/eventService";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function AuditLogs() {
  const { token } = useAuth();
  const { isDarkMode } = useTheme();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getAuditLogs(token);
        setLogs(data);
      } catch (err) {
        console.error("Failed to fetch logs", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchLogs();
  }, [token]);

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    log.userEmail.toLowerCase().includes(search.toLowerCase()) ||
    log.details?.toLowerCase().includes(search.toLowerCase())
  );

  const getActionBadge = (action) => {
    let color = "#4f8cff";
    if (action.includes("APPROVE")) color = "#27ae60";
    if (action.includes("REJECT")) color = "#e74c3c";
    if (action.includes("UPDATE")) color = "#f39c12";

    return (
      <span style={{ 
        padding: "4px 10px", 
        borderRadius: "20px", 
        fontSize: "10px", 
        fontWeight: "bold", 
        backgroundColor: color + "20", 
        color: color,
        border: `1px solid ${color}40`,
        textTransform: "uppercase",
        letterSpacing: "0.5px"
      }}>
        {action.replace(/_/g, " ")}
      </span>
    );
  };

  if (loading) return <div style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>Loading Accountability Records...</div>;

  return (
    <div className="audit-logs-container" style={{ color: "var(--text-primary)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "1.4rem", color: "var(--header-text)" }}>Accountability System (Audit Logs)</h3>
          <p style={{ margin: "5px 0 0 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>Immutable record of all administrative actions for compliance.</p>
        </div>
        <input 
          type="text" 
          placeholder="Search logs by action, email or details..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ 
            padding: "12px 20px", 
            borderRadius: "12px", 
            border: "1px solid var(--border-color)", 
            background: "var(--bg-color)", 
            color: "var(--text-primary)",
            width: "350px",
            fontSize: "0.9rem",
            outline: "none",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.05)"
          }}
        />
      </div>

      <div style={{ background: "var(--bg-color)", borderRadius: "16px", overflow: "hidden", border: "1px solid var(--border-color)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "var(--card-bg)", color: "var(--text-secondary)", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px" }}>
              <th style={{ padding: "15px 20px" }}>Timestamp</th>
              <th style={{ padding: "15px 20px" }}>Actor (Admin/Staff)</th>
              <th style={{ padding: "15px 20px" }}>Action</th>
              <th style={{ padding: "15px 20px" }}>Entity</th>
              <th style={{ padding: "15px 20px" }}>Previous Status</th>
              <th style={{ padding: "15px 20px" }}>Details</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>No audit records found.</td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const oldVals = log.old_values ? (typeof log.old_values === 'string' ? JSON.parse(log.old_values) : log.old_values) : null;
                const newVals = log.new_values ? (typeof log.new_values === 'string' ? JSON.parse(log.new_values) : log.new_values) : null;

                return (
                  <tr key={log.id} style={{ borderTop: "1px solid var(--border-color)", fontSize: "0.9rem", transition: "background 0.2s" }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--card-bg)"} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}>
                    <td style={{ padding: "15px 20px" }}>
                      <div style={{ fontWeight: "600" }}>{new Date(log.created_at).toLocaleDateString()}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{new Date(log.created_at).toLocaleTimeString()}</div>
                    </td>
                    <td style={{ padding: "15px 20px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <img 
                          src={`https://ui-avatars.com/api/?name=${log.userEmail}&background=random&size=32`} 
                          alt="avatar" 
                          style={{ width: "32px", height: "32px", borderRadius: "50%" }}
                        />
                        <div>
                          <div style={{ fontWeight: "bold" }}>{log.userEmail.split('@')[0]}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{log.userEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "15px 20px" }}>{getActionBadge(log.action)}</td>
                    <td style={{ padding: "15px 20px" }}>
                      <span style={{ fontWeight: "bold", color: "var(--text-secondary)" }}>{log.target_type.toUpperCase()} #{log.target_id}</span>
                    </td>
                    <td style={{ padding: "15px 20px" }}>
                      {oldVals?.status ? (
                        <span style={{ color: oldVals.status === 'approved' ? '#27ae60' : oldVals.status === 'rejected' ? '#e74c3c' : '#f39c12', fontWeight: "bold", textTransform: "capitalize" }}>
                           {oldVals.status}
                        </span>
                      ) : "N/A"}
                    </td>
                    <td style={{ padding: "15px 20px", maxWidth: "300px" }}>
                      <div style={{ fontSize: "0.85rem", lineHeight: "1.4" }}>{log.details || "No additional info"}</div>
                      {log.ip_address && (
                         <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginTop: "4px" }}>IP: {log.ip_address}</div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
