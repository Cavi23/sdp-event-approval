import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export default function NotificationBell() {
    const { token } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef(null);

    const unreadCount = notifications.filter(n => !n.is_read).length;

    const fetchNotifications = async () => {
        try {
            const res = await fetch(`${API_URL}/users/notifications`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setNotifications(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to fetch notifications");
        }
    };

    const markAsRead = async () => {
        try {
            await fetch(`${API_URL}/users/notifications/read`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            // Update local state to reflect read status
            setNotifications(notifications.map(n => ({ ...n, is_read: true })));
        } catch (err) {
            console.error("Failed to mark notifications as read");
        }
    };

    useEffect(() => {
        if (token) {
            fetchNotifications();
            const interval = setInterval(fetchNotifications, 60000); // Check every minute
            return () => clearInterval(interval);
        }
    }, [token]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleToggle = () => {
        setShowDropdown(!showDropdown);
        if (!showDropdown && unreadCount > 0) {
            markAsRead();
        }
    };

    return (
        <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button 
                onClick={handleToggle}
                style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '22px',
                    cursor: 'pointer',
                    position: 'relative',
                    padding: '5px'
                }}
            >
                🔔
                {unreadCount > 0 && (
                    <span style={{
                        position: 'absolute',
                        top: '0',
                        right: '0',
                        backgroundColor: '#ff4757',
                        color: 'white',
                        borderRadius: '50%',
                        padding: '2px 6px',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        border: '2px solid white'
                    }}>
                        {unreadCount}
                    </span>
                )}
            </button>

            {showDropdown && (
                <div style={{
                    position: 'absolute',
                    top: '40px',
                    right: '0',
                    width: '320px',
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                    zIndex: 1000,
                    maxHeight: '400px',
                    overflowY: 'auto',
                    border: '1px solid #eee'
                }}>
                    <div style={{ padding: '15px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', color: '#2d3436' }}>Notifications</h4>
                        <span style={{ fontSize: '11px', color: '#999' }}>{unreadCount} New</span>
                    </div>
                    <div>
                        {notifications.length === 0 ? (
                            <div style={{ padding: '30px', textAlign: 'center', color: '#999', fontSize: '14px' }}>
                                No notifications yet.
                            </div>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif.id} 
                                    style={{ 
                                        padding: '15px', 
                                        borderBottom: '1px solid #f9f9f9',
                                        backgroundColor: notif.is_read ? 'transparent' : '#f0f7ff',
                                        transition: 'background-color 0.2s'
                                    }}
                                >
                                    <p style={{ margin: '0 0 5px 0', fontSize: '13px', color: '#2d3436', lineHeight: '1.4' }}>
                                        {notif.message}
                                    </p>
                                    <small style={{ color: '#b2bec3', fontSize: '11px' }}>
                                        {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.created_at).toLocaleDateString()}
                                    </small>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
