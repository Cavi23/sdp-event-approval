import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="home-page">
      <div className="hero">
        <div className="hero-content">
          <h1 className="hero-title">UOK Event Approval & Booking Portal</h1>
          <p className="hero-desc">
            The ultimate platform for seamless event management at University of Kelaniya.
            Request venues, track approvals, and stay updated—all in one place.
          </p>
          <Link to="/login">
            <button className="hero-cta">Get Started Now</button>
          </Link>
        </div>
      </div>

      <div className="features-section">
        <div className="feature-card">
          <span className="feature-icon">🚀</span>
          <h3 className="feature-title">Fast Submissions</h3>
          <p className="feature-text">
            Submit your event proposals in minutes. No more manual paperwork or long queues.
          </p>
        </div>

        <div className="feature-card">
          <span className="feature-icon">📅</span>
          <h3 className="feature-title">Live Calendar</h3>
          <p className="feature-text">
            Check venue availability in real-time and avoid scheduling conflicts effortlessly.
          </p>
        </div>

        <div className="feature-card">
          <span className="feature-icon">✅</span>
          <h3 className="feature-title">Smart Approvals</h3>
          <p className="feature-text">
            Automated workflows ensure your requests reach the right authorities instantly.
          </p>
        </div>
      </div>

      <div className="cta-footer">
        <h2 className="cta-title">Ready to Host Your Next Event?</h2>
        <p style={{ marginBottom: '30px', opacity: 0.8 }}>
          Join hundreds of students and staff members using the portal today.
        </p>
        <Link to="/signup">
          <button className="hero-cta" style={{ background: 'var(--primary)', color: 'white' }}>
            Create Your Account
          </button>
        </Link>
        <div style={{ marginTop: '60px', fontSize: '0.9rem', opacity: 0.5 }}>
          © 2026 University of Kelaniya. All Rights Reserved.
        </div>
      </div>
    </div>
  );
}

export default Home;

