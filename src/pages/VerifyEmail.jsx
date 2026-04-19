import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const VerifyEmail = () => {
    const { completeVerificationLogin } = useAuth();
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState('verifying'); // verifying, success, error
    const [message, setMessage] = useState('Verifying your email, please wait...');
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const verifiedRequested = React.useRef(false);

    useEffect(() => {
        if (verifiedRequested.current) return;
        verifiedRequested.current = true;

        const verify = async () => {
            if (!token) {
                setStatus('error');
                setMessage('Invalid verification link.');
                return;
            }

            try {
                const res = await axios.get(`http://localhost:5000/api/auth/verify-email?token=${token}`);
                setStatus('success');
                setMessage(res.data.message);
                
                // Set Auth Context
                completeVerificationLogin(res.data);
                
                // Redirect to dashboard
                setTimeout(() => navigate('/dashboard'), 2500);
            } catch (err) {
                setStatus('error');
                setMessage(err.response?.data?.message || 'Verification failed. The link might be expired.');
            }
        };

        verify();
    }, [token, navigate, completeVerificationLogin]);

    const containerStyle = {
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "'Inter', sans-serif",
        background: "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
        textAlign: "center",
        padding: "20px"
    };

    const cardStyle = {
        background: "white",
        padding: "40px",
        borderRadius: "20px",
        boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
        maxWidth: "500px",
        width: "100%"
    };

    return (
        <div style={containerStyle}>
            <div style={cardStyle}>
                <div style={{ fontSize: "4rem", marginBottom: "20px" }}>
                    {status === 'verifying' && "⏳"}
                    {status === 'success' && "✅"}
                    {status === 'error' && "❌"}
                </div>
                <h1 style={{ color: "#2d3436", marginBottom: "15px" }}>Email Verification</h1>
                <p style={{ color: "#636e72", fontSize: "1.1rem", lineHeight: "1.6" }}>{message}</p>
                
                {status === 'success' && (
                    <p style={{ marginTop: "20px", fontWeight: "bold", color: "#4f8cff" }}>
                        Redirecting to login in 3 seconds...
                    </p>
                )}

                {status === 'error' && (
                    <button 
                        onClick={() => navigate('/login')}
                        style={{ marginTop: "30px", padding: "12px 25px", background: "#4f8cff", color: "white", border: "none", borderRadius: "10px", cursor: "pointer", fontWeight: "bold" }}
                    >
                        Go to Login
                    </button>
                )}
            </div>
        </div>
    );
};

export default VerifyEmail;
