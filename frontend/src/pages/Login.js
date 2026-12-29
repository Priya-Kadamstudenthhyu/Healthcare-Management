import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === "admin" ? "/admin" : user.role === "doctor" ? "/doctor" : "/patient");
    } catch (err) {
      setError("Unable to sign in. Check your credentials or contact your administrator.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <span className="eyebrow">PULSECARE PORTAL</span>
        <h1>Your care workspace, <em>ready.</em></h1>
        <p>Access your appointments, clinical information and hospital tools through your secure account.</p>
        <div className="auth-quote"><span>+</span><div><strong>One connected platform</strong><small>Your dashboard is tailored to your account role.</small></div></div>
      </div>
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-heading"><span className="eyebrow">WELCOME BACK</span><h2>Sign in</h2><p>Use your account credentials to continue.</p></div>
        {error && <div role="alert" className="alert alert-error">{error}</div>}
        <label className="auth-field">Email address<input type="email" required autoComplete="username" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label className="auth-field">Password<input type="password" required autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>
        <button className="btn btn-primary auth-submit" disabled={loading}>{loading ? "Signing in…" : "Sign in to dashboard"}</button>
        <p className="auth-switch">New patient? <Link to="/register">Create an account</Link></p>
        <p className="auth-help">Staff access is managed by your hospital administrator.</p>
      </form>
    </main>
  );
}
