import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getAllEvents } from '../services/eventService'; // We can use this to find the event from refId

export default function VerifyBooking() {
    const { refId } = useParams();
    const [status, setStatus] = useState('checking'); // checking, valid, expired, invalid
    const [eventData, setEventData] = useState(null);

    useEffect(() => {
        const verify = async () => {
            try {
                // For demonstration, we fetch all events and filter by the refId logic
                // refId format: UOK-IM-{id}-{year}
                const parts = refId.split('-');
                if (parts.length < 4) {
                    setStatus('invalid');
                    return;
                }
                const eventId = parts[2];
                
                // Fetch events to verify
                const response = await fetch('http://localhost:5000/api/admin/events', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                });
                const allEvents = await response.json();
                const event = allEvents.find(e => e.id.toString() === eventId);

                if (!event || event.status !== 'approved') {
                    setStatus('invalid');
                    return;
                }

                setEventData(event);

                // Time Logic Check
                const now = new Date();
                const eventDate = new Date(event.event_date);
                
                const isSameDay = 
                    now.getFullYear() === eventDate.getFullYear() &&
                    now.getMonth() === eventDate.getMonth() &&
                    now.getDate() === eventDate.getDate();

                const currentHour = now.getHours();

                if (isSameDay) {
                    if (currentHour >= 9 && currentHour < 18) {
                        setStatus('valid');
                    } else {
                        setStatus('expired');
                    }
                } else {
                    setStatus('expired');
                }
            } catch (err) {
                setStatus('invalid');
            }
        };

        verify();
    }, [refId]);

    const styles = {
        container: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f6fa', fontFamily: 'Inter, sans-serif' },
        card: { background: 'white', padding: '40px', borderRadius: '25px', boxShadow: '0 20px 60px rgba(0,0,0,0.1)', maxWidth: '450px', width: '90%', textAlign: 'center' },
        icon: { fontSize: '4rem', marginBottom: '20px' },
        valid: { color: '#2ecc71', background: '#e8f8f0', icon: '✅', text: 'VERIFIED BOOKING' },
        expired: { color: '#e67e22', background: '#fff3e0', icon: '⏳', text: 'NOT WITHIN VALID TIME' },
        invalid: { color: '#e74c3c', background: '#fdf2f2', icon: '❌', text: 'INVALID / FAKE RECEIPT' }
    };

    const currentStyle = styles[status] || styles.invalid;

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <div style={status === 'checking' ? { animation: 'pulse 1.5s infinite', fontSize: '3rem' } : {}}>
                    {status === 'checking' ? '🔍' : currentStyle.icon}
                </div>
                <h1 style={{ color: currentStyle.color, margin: '15px 0', fontSize: '1.5rem', fontWeight: '800' }}>
                    {status === 'checking' ? 'Checking Authenticity...' : currentStyle.text}
                </h1>
                <p style={{ color: '#666', marginBottom: '30px' }}>
                    {status === 'valid' ? `This booking for "${eventData.title}" is currently active and authorized at ${eventData.venue}.` : 
                     status === 'expired' ? "This receipt is only authorized for use on the event date between 09:00 AM and 06:00 PM." :
                     "This booking could not be verified in the UOK database."}
                </p>

                {eventData && (
                    <div style={{ textAlign: 'left', background: '#f9f9f9', padding: '20px', borderRadius: '15px', border: '1px solid #eee' }}>
                        <p style={{ margin: '5px 0', fontSize: '0.9rem' }}><strong>Ref ID:</strong> {refId}</p>
                        <p style={{ margin: '5px 0', fontSize: '0.9rem' }}><strong>Venue:</strong> {eventData.venue}</p>
                        <p style={{ margin: '5px 0', fontSize: '0.9rem' }}><strong>Organizer:</strong> {eventData.userEmail}</p>
                    </div>
                )}
                
                <p style={{ marginTop: '30px', fontSize: '0.8rem', color: '#999' }}>
                    System timestamp: {new Date().toLocaleString()}
                </p>
            </div>
            <style>{`
                @keyframes pulse {
                    0% { opacity: 0.5; transform: scale(0.9); }
                    50% { opacity: 1; transform: scale(1.1); }
                    100% { opacity: 0.5; transform: scale(0.9); }
                }
            `}</style>
        </div>
    );
}
