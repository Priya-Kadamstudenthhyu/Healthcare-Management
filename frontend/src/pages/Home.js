import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user } = useAuth();
  const dashboardLink =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "doctor"
      ? "/doctor"
      : "/patient";

  return (
    <div className="dashboard-shell" style={{ background: "radial-gradient(circle at 50% 0%, #e8f7f3 0, transparent 40%), var(--cream)" }}>
      <div className="dashboard-hero patient-hero" style={{ padding: "80px max(6vw, 24px) 60px" }}>
        <div>
          <span className="eyebrow">PULSECARE HOSPITAL SYSTEM</span>
          <h1>
            Healthcare Management, <em>Reimagined.</em>
          </h1>
          <p>
            Experience a seamless digital hospital portal connecting patients, doctors, and administrators in real time.
          </p>

          <div style={{ display: "flex", gap: "12px", marginTop: "28px" }}>
            {user ? (
              <Link className="btn btn-primary" to={dashboardLink}>
                Go to Dashboard ({user.role})
              </Link>
            ) : (
              <>
                <Link className="btn btn-primary" to="/login">
                  Explore Demo Portals
                </Link>
                <Link className="btn btn-outline" to="/register">
                  Register as Patient
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="hero-orbit">
          <span>🩺</span>
          <span>💊</span>
          <span>📅</span>
        </div>
      </div>

      <div className="dashboard-content" style={{ paddingTop: "20px" }}>
        <div className="metric-grid">
          <div className="metric-card">
            <span className="metric-icon icon-teal">🧑‍⚕️</span>
            <div>
              <strong>4+ Specialties</strong>
              <span>Cardiology, Dermatology, Pediatrics, General</span>
            </div>
          </div>

          <div className="metric-card">
            <span className="metric-icon icon-blue">⚡</span>
            <div>
              <strong>Instant Booking</strong>
              <span>Visual calendar & slot availability picker</span>
            </div>
          </div>

          <div className="metric-card">
            <span className="metric-icon icon-gold">📋</span>
            <div>
              <strong>Digital Prescriptions</strong>
              <span>Issued directly by doctors with instant patient RX viewing</span>
            </div>
          </div>
        </div>

        <div className="section-heading" style={{ marginTop: "40px" }}>
          <div>
            <span className="eyebrow">PORTAL ACCESS</span>
            <h2>Dedicated Role Dashboards</h2>
          </div>
        </div>

        <div className="doctor-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
          <div className="doctor-card" style={{ padding: "24px" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "12px" }}>🧑‍💼</span>
            <h3 style={{ margin: "0 0 8px" }}>Patient Portal</h3>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem", lineHeight: 1.6 }}>
              Browse doctor availability, book appointments, receive prescription records, and use the interactive Symptom Assistant.
            </p>
            <Link to="/login" className="btn btn-outline btn-wide" style={{ marginTop: "16px", textAlign: "center" }}>
              Patient Sign In
            </Link>
          </div>

          <div className="doctor-card" style={{ padding: "24px" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "12px" }}>🩺</span>
            <h3 style={{ margin: "0 0 8px" }}>Doctor Dashboard</h3>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem", lineHeight: 1.6 }}>
              Manage appointment requests, set weekly working slots, update appointment status, and issue digital prescriptions.
            </p>
            <Link to="/login" className="btn btn-outline btn-wide" style={{ marginTop: "16px", textAlign: "center" }}>
              Doctor Sign In
            </Link>
          </div>

          <div className="doctor-card" style={{ padding: "24px" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "12px" }}>🛡️</span>
            <h3 style={{ margin: "0 0 8px" }}>Admin Command</h3>
            <p style={{ color: "var(--muted)", fontSize: "0.82rem", lineHeight: 1.6 }}>
              Monitor hospital statistics, manage user activations, review appointment history across all departments.
            </p>
            <Link to="/login" className="btn btn-outline btn-wide" style={{ marginTop: "16px", textAlign: "center" }}>
              Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
