import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const features = [
  { icon: "01", title: "Appointment management", text: "Discover specialists, request visits and follow appointment updates." },
  { icon: "02", title: "Clinical workspace", text: "Manage availability, patient visits and prescriptions in one workspace." },
  { icon: "03", title: "Hospital insights", text: "Give administrators a clear view of activity and account management." }
];

function WorkspacePreview() {
  return (
    <div className="workspace-preview" aria-hidden="true">
      <div className="preview-top"><span className="preview-logo">+</span><strong>Care workspace</strong><span className="preview-dots">•••</span></div>
      <div className="preview-body">
        <div className="preview-label">WORKSPACE OVERVIEW</div>
        <div className="preview-title">Care at a glance</div>
        <div className="preview-stats">
          <div><span>Visits</span><strong>24</strong><i></i></div>
          <div><span>Care team</span><strong>08</strong><i></i></div>
        </div>
        <div className="preview-schedule">
          <strong>Upcoming visits</strong>
          <div><span className="preview-avatar">AM</span><p><b>Alex Morgan</b><small>General consultation</small></p><em>Confirmed</em></div>
          <div><span className="preview-avatar second">SC</span><p><b>Sam Carter</b><small>Follow-up visit</small></p><em>Confirmed</em></div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const dashboard = user?.role === "admin" ? "/admin" : user?.role === "doctor" ? "/doctor" : "/patient";
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-copy">
          <span className="home-kicker"><i /> HOSPITAL MANAGEMENT PLATFORM</span>
          <h1>Connected care,<br /><em>clearer workflows.</em></h1>
          <p>PulseCare brings appointments, clinical records and hospital operations together in a focused workspace for patients and care teams.</p>
          <div className="home-actions">
            <Link className="btn btn-primary" to={user ? dashboard : "/register"}>{user ? "Open dashboard" : "Create patient account"} <span aria-hidden="true">→</span></Link>
            {!user && <Link className="btn btn-outline" to="/login">Sign in</Link>}
          </div>
          <div className="home-trust"><span className="trust-mark">✓</span> Role-based access <span className="trust-divider" /> Connected workflows</div>
        </div>
        <div className="preview-stage"><WorkspacePreview /></div>
      </section>
      <section className="home-features">
        <div className="home-section-heading"><span className="eyebrow">PLATFORM CAPABILITIES</span><h2>One platform, three workflows</h2></div>
        <div className="feature-grid">
          {features.map((feature) => <article className="feature-card" key={feature.icon}><span className="feature-number">{feature.icon}</span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}
        </div>
      </section>
    </main>
  );
}
