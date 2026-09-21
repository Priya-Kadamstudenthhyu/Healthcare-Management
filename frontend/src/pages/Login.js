import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLogin = async (email, password) => {
    setError("");
    setLoading(true);
    try {
      const userData = await login(email, password);
      const dest =
        userData.role === "admin"
          ? "/admin"
          : userData.role === "doctor"
          ? "/doctor"
          : "/patient";
      navigate(dest);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(form.email, form.password);
  };

  const handleDemoLogin = (email, password) => {
    setForm({ email, password });
    performLogin(email, password);
  };

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <span className="eyebrow">PULSECARE HMS PLATFORM</span>
        <h1>Modern Care, <em>Simplified.</em></h1>
        <p>
          Connect with world-class medical specialists, track appointments in real time, and access your digital medical records safely in one place.
        </p>

        <div style={{ marginTop: "30px", background: "rgba(255,255,255,0.7)", padding: "18px", borderRadius: "14px", border: "1px solid var(--line)" }}>
          <strong style={{ fontSize: "0.85rem", color: "var(--ink)", display: "block", marginBottom: "10px" }}>
            ⚡ 1-Click Instant Demo Portals:
          </strong>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline"
              style={{ fontSize: "0.78rem", padding: "8px 12px" }}
              onClick={() => handleDemoLogin("patient.alex@hms.com", "patient123")}
            >
              🧑‍💼 Patient Demo
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ fontSize: "0.78rem", padding: "8px 12px" }}
              onClick={() => handleDemoLogin("dr.jenkins@hms.com", "doctor123")}
            >
              🩺 Doctor Demo
            </button>
            <button
              type="button"
              className="btn btn-outline"
              style={{ fontSize: "0.78rem", padding: "8px 12px" }}
              onClick={() => handleDemoLogin("admin@hms.com", "admin123")}
            >
              🛡️ Admin Demo
            </button>
          </div>
        </div>

        <div className="auth-quote">
          <span>+</span>
          <div>
            <strong>Seamless Hospital Workflow</strong>
            <small>Patients, Doctors & Admins synchronized in real time.</small>
          </div>
        </div>
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-heading">
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to PulseCare</h2>
          <p>Enter your account credentials or use quick demo logins.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <label className="auth-field">
          Email Address
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>

        <label className="auth-field">
          Password
          <input
            type="password"
            required
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>

        <div className="auth-options">
          <label>
            <input type="checkbox" defaultChecked /> Remember me
          </label>
          <Link to="/login">Forgot password?</Link>
        </div>

        <button className="btn btn-primary auth-submit" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign In to Dashboard"}
        </button>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create Patient Account</Link>
        </p>
      </form>
    </div>
  );
}
