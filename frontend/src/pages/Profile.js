import React, { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null); const [form, setForm] = useState({}); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const endpoint = user.role === "doctor" ? "/doctors/me" : "/patients/me";

  useEffect(() => {
    if (user.role === "admin") return;
    api.get(endpoint).then((res) => { setProfile(res.data); setForm(res.data); }).catch(() => setError("We could not load your profile. Please refresh and try again."));
  }, [endpoint, user.role]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const handleSave = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try { const { data } = await api.put(endpoint, form); setProfile(data); setForm(data); setMessage("Your profile has been updated."); setTimeout(() => setMessage(""), 3000); }
    catch (err) { setError(err.response?.data?.detail || "Could not save your profile."); }
    finally { setSaving(false); }
  };

  if (user.role === "admin") return <main className="profile-page"><section className="profile-hero"><span className="eyebrow">ACCOUNT SETTINGS</span><h1>My <em>profile.</em></h1><p>Keep your HMS account information close and up to date.</p></section><section className="profile-card admin-profile"><div className="profile-avatar">{user.full_name?.charAt(0) || "A"}</div><div><span className="eyebrow">ADMINISTRATOR</span><h2>{user.full_name}</h2><p className="muted">You have access to hospital-wide management tools.</p></div></section></main>;
  if (!profile) return <main className="profile-page"><div className="profile-loading">{error || "Loading your profile..."}</div></main>;

  return <main className="profile-page"><section className="profile-hero"><div><span className="eyebrow">ACCOUNT SETTINGS</span><h1>Make it <em>yours.</em></h1><p>Update your personal details so your care team always has the right context.</p></div><div className="profile-hero-avatar"><span>{profile.full_name?.charAt(0) || "P"}</span><i>Active</i></div></section>
    {message && <div className="toast toast-success profile-toast">{message}</div>}{error && <div className="toast toast-error profile-toast">{error}</div>}
    <form className="profile-layout" onSubmit={handleSave}><section className="profile-card profile-form-card"><div className="profile-card-heading"><div><span className="eyebrow">PERSONAL DETAILS</span><h2>About you</h2></div><span className="profile-role">{user.role}</span></div><div className="profile-fields"><label>Full name<input value={profile.full_name || ""} disabled /></label><label>Email address<input value={profile.email || ""} disabled /></label><label>Phone number<input value={form.phone || ""} placeholder="Add a phone number" onChange={(e) => update("phone", e.target.value)} /></label>{user.role === "patient" && <><label>Date of birth<input type="date" value={form.date_of_birth || ""} onChange={(e) => update("date_of_birth", e.target.value)} /></label><label>Gender<select value={form.gender || ""} onChange={(e) => update("gender", e.target.value)}><option value="">Choose gender</option><option>Male</option><option>Female</option><option>Other</option></select></label><label>Blood group<input value={form.blood_group || ""} placeholder="e.g. O+" onChange={(e) => update("blood_group", e.target.value)} /></label><label className="field-wide">Home address<input value={form.address || ""} placeholder="Add your address" onChange={(e) => update("address", e.target.value)} /></label><label className="field-wide">Medical history<textarea rows="4" value={form.medical_history || ""} placeholder="Add anything your care team should know" onChange={(e) => update("medical_history", e.target.value)} /></label></>}{user.role === "doctor" && <><label>Specialization<input value={form.specialization || ""} onChange={(e) => update("specialization", e.target.value)} /></label><label>Qualification<input value={form.qualification || ""} onChange={(e) => update("qualification", e.target.value)} /></label><label>Experience<input type="number" min="0" value={form.experience_years || 0} onChange={(e) => update("experience_years", Number(e.target.value))} /></label><label>Consultation fee<input type="number" min="0" value={form.consultation_fee || 0} onChange={(e) => update("consultation_fee", Number(e.target.value))} /></label><label className="field-wide">Professional bio<textarea rows="4" value={form.bio || ""} placeholder="Tell patients about your approach" onChange={(e) => update("bio", e.target.value)} /></label></>}</div><div className="profile-actions"><span className="muted">Changes are saved securely to your account.</span><button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save changes ->"}</button></div></section><aside className="profile-side"><div className="profile-card security-card"><span className="security-icon">+</span><span className="eyebrow">YOUR PRIVACY</span><h3>Your information is protected</h3><p>Only you and your authorized care team can view the details in your profile.</p></div><div className="profile-card info-card"><span className="eyebrow">MEMBER SINCE</span><strong>{profile.created_at ? new Date(profile.created_at).toLocaleDateString() : "HMS member"}</strong><span className="muted">Account status: Active</span></div></aside></form>
  </main>;
}
