import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import { getUserProfile, updateProfilePicture as uploadPFP } from '../services/eventService';

const Profile = () => {
    const { token, user, updateUser } = useAuth(); // Global user context update
    const { isDarkMode } = useTheme();
    const { showNotification } = useNotification();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const data = await getUserProfile(token);
            setProfile(data);
        } catch (err) {
            showNotification("Failed to load profile data", "error");
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setUploading(true);
            const data = await uploadPFP(file, token);
            showNotification("Profile picture updated!", "success");
            
            // Update profile for current page
            const updated = await getUserProfile(token);
            setProfile(updated);
            
            // Update Auth Context GLOBALLY (Navbar, etc)
            if (updated.avatar_url) {
                updateUser({ avatar_url: updated.avatar_url });
            }

        } catch (err) {
            showNotification("Upload failed.", "error");
        } finally {
            setUploading(false);
        }
    };

    useEffect(() => {
        if (token) fetchProfile();
    }, [token]);

    if (loading && !profile) {
        return <div style={{ padding: "100px", textAlign: "center", color: "var(--text-primary)" }}>Loading profile...</div>;
    }

    return (
        <div style={{ padding: "40px", maxWidth: "800px", margin: "0 auto", animation: "fadeIn 0.5s ease-in-out" }}>
            <h2 style={{ fontSize: "2.5rem", fontWeight: "800", color: "var(--header-text)", marginBottom: "30px", textAlign: "center" }}>
                My Profile
            </h2>

            <div style={{ 
                background: "var(--card-bg)", 
                borderRadius: "24px", 
                padding: "40px", 
                boxShadow: "0 20px 40px rgba(0,0,0,0.1)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                border: "1px solid var(--border-color)",
                color: "var(--text-primary)"
            }}>
                {/* Avatar Section */}
                <div style={{ position: "relative", marginBottom: "30px" }}>
                    <div style={{ 
                        width: "150px", 
                        height: "150px", 
                        borderRadius: "50%", 
                        overflow: "hidden", 
                        border: "5px solid #4f8cff",
                        boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
                        background: "#f1f2f6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}>
                        {profile?.avatar_url ? (
                            <img src={`http://localhost:5000/uploads/${profile.avatar_url}`} alt="PFP" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                            <span style={{ fontSize: "4rem", fontWeight: "900", color: "#4f8cff" }}>{profile?.email[0].toUpperCase()}</span>
                        )}
                    </div>
                    <label htmlFor="pfp-upload" style={{ 
                        position: "absolute", bottom: "5px", right: "5px", 
                        background: "#4f8cff", color: "white", padding: "8px", 
                        borderRadius: "50%", cursor: "pointer", boxShadow: "0 4px 10px rgba(0,0,0,0.2)",
                        transition: "all 0.3s"
                    }} className="avatar-upload-btn">
                        📷
                    </label>
                    <input type="file" id="pfp-upload" hidden accept="image/*" onChange={handleFileChange} disabled={uploading} />
                </div>

                <div style={{ textAlign: "center", marginBottom: "30px" }}>
                    <h3 style={{ fontSize: "1.8rem", fontWeight: "800", margin: "0 0 5px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                        {profile?.email?.split('@')[0] || "User"}
                        {profile?.role === 'admin' && (
                            <span title="Verified Administrator" style={{ color: '#1DA1F2', fontSize: "1.6rem" }}>✔</span>
                        )}
                    </h3>
                    <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>{profile?.email}</p>
                </div>

                {/* Info Section */}
                <div style={{ width: "100%", maxWidth: "400px" }}>
                    <div style={{ marginBottom: "20px", background: "var(--bg-color)", padding: "20px", borderRadius: "16px", textAlign: "center" }}>
                        <span style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: "bold", textTransform: "uppercase", marginBottom: "8px", letterSpacing: "1px" }}>Current User Type</span>
                        <span style={{ 
                            fontSize: "1.4rem", 
                            fontWeight: "900", 
                            color: profile?.role === 'admin' ? '#e74c3c' : profile?.role === 'staff' ? '#3498db' : '#2ecc71',
                            textTransform: "uppercase",
                            letterSpacing: "2px"
                        }}>
                            {profile?.role || "STUDENT"}
                        </span>
                    </div>
                    
                    <div style={{ marginBottom: "20px", background: "var(--bg-color)", padding: "15px", borderRadius: "16px" }}>
                        <span style={{ display: "block", fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: "bold", textTransform: "uppercase", marginBottom: "5px" }}>Member Since</span>
                        <span style={{ fontSize: "1.1rem", fontWeight: "700" }}>
                            {profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : "Recently Joined"}
                        </span>
                    </div>
                </div>

                <div style={{ marginTop: "30px", padding: "20px", background: "rgba(79, 140, 255, 0.1)", borderRadius: "16px", textAlign: "center", border: "1px dashed #4f8cff" }}>
                    <p style={{ margin: 0, color: "#4f8cff", fontSize: "0.9rem" }}>
                        🔒 {uploading ? "Uploading new picture..." : "Click the camera icon to update your profile photo."}
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .avatar-upload-btn:hover { background: #4f8cff !important; color: white !important; transform: scale(1.1); }
            `}</style>
        </div>
    );
};

export default Profile;
