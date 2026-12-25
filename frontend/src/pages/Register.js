import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register({ ...form, role: "patient" });
      navigate("/patient");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page register-page">
      <div className="auth-visual">
        <span className="eyebrow">PATIENT PORTAL</span>
        <h1>Start your care <em>workspace.</em></h1>
        <p>Create an account to request appointments, manage your profile and view your prescriptions.</p>
        <div className="auth-quote"><span>+</span><div><strong>Staff access</strong><small>Doctor and administrator accounts are created by your hospital administrator.</small></div></div>
      </div>
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-heading"><span className="eyebrow">GET STARTED</span><h2>Create an account</h2><p>Enter your patient account details below.</p></div>
        {error && <div role="alert" className="alert alert-error">{error}</div>}
        <label className="auth-field">Full name<input required autoComplete="name" maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label>
        <label className="auth-field">Email address<input type="email" required autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label className="auth-field">Password<input type="password" required autoComplete="new-password" minLength={8} maxLength={128} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
        <label className="auth-field">Phone <small>Optional</small><input type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
        <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? "Creating account…" : "Create patient account"}</button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </main>
  );
}
