import React, { useEffect, useState } from "react";
import api from "../api/axios";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [toast, setToast] = useState("");

  const loadData = async () => {
    try {
      const [statsRes, usersRes, apptRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users"),
        api.get("/appointments")
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setAppointments(apptRes.data);
    } catch (err) {
      setToast("Failed to load admin telemetry data.");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleActive = async (user) => {
    try {
      const endpoint = user.is_active ? "deactivate" : "activate";
      await api.patch(`/admin/users/${user.id}/${endpoint}`);
      setToast(`User ${user.full_name} has been ${user.is_active ? "deactivated" : "activated"}.`);
      loadData();
    } catch (err) {
      setToast("Failed to update user status.");
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(query.toLowerCase()) ||
      u.email.toLowerCase().includes(query.toLowerCase());
    const matchesRole = roleFilter === "All" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <main className="dashboard-shell">
      <section className="dashboard-hero doctor-hero">
        <div>
          <span className="eyebrow">ADMINISTRATIVE OVERWATCH</span>
          <h1>
            Hospital Telemetry & <em>Users.</em>
          </h1>
          <p>
            Monitor hospital-wide statistics, active consultations, user authorizations, and platform activity.
          </p>
        </div>
      </section>

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast("")}>&times;</button>
        </div>
      )}

      <section className="dashboard-content">
        {stats && (
          <div className="metric-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div className="metric-card">
              <span className="metric-icon icon-teal">🧑‍💼</span>
              <div>
                <strong>{stats.total_patients}</strong>
                <span>Patients</span>
              </div>
            </div>

            <div className="metric-card">
              <span className="metric-icon icon-blue">🩺</span>
              <div>
                <strong>{stats.total_doctors}</strong>
                <span>Doctors</span>
              </div>
            </div>

            <div className="metric-card">
              <span className="metric-icon icon-gold">📅</span>
              <div>
                <strong>{stats.total_appointments}</strong>
                <span>Total Visits</span>
              </div>
            </div>

            <div className="metric-card">
              <span className="metric-icon icon-gold">⏳</span>
              <div>
                <strong>{stats.pending_appointments}</strong>
                <span>Pending</span>
              </div>
            </div>

            <div className="metric-card">
              <span className="metric-icon icon-teal">✓</span>
              <div>
                <strong>{stats.approved_appointments}</strong>
                <span>Approved</span>
              </div>
            </div>
          </div>
        )}

        {/* User Management */}
        <div className="section-heading" style={{ marginTop: "35px" }}>
          <div>
            <span className="eyebrow">USER ACCOUNTS</span>
            <h2>User Management & Status</h2>
          </div>
          <span className="result-count">{filteredUsers.length} accounts listed</span>
        </div>

        <div className="search-row">
          <label className="search-box">
            <span>Filter Users</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email..."
            />
          </label>

          <label className="filter-box">
            <span>Role Filter</span>
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="All">All Roles</option>
              <option value="patient">Patients</option>
              <option value="doctor">Doctors</option>
              <option value="admin">Admins</option>
            </select>
          </label>
        </div>

        <div className="appointment-list">
          {filteredUsers.map((u) => (
            <div className="appointment-row" key={u.id}>
              <div className="patient-avatar">
                {u.full_name.charAt(0)}
              </div>

              <div className="appointment-main">
                <strong>{u.full_name}</strong>
                <span>{u.email} &middot; Phone: {u.phone || "N/A"}</span>
              </div>

              <span className="profile-role" style={{ textTransform: "uppercase" }}>
                {u.role}
              </span>

              <span className={`status-pill ${u.is_active ? "status-approved" : "status-rejected"}`}>
                {u.is_active ? "Active Account" : "Deactivated"}
              </span>

              <button
                className={`btn ${u.is_active ? "btn-outline" : "btn-primary"}`}
                style={{ fontSize: "0.75rem", padding: "6px 12px" }}
                onClick={() => toggleActive(u)}
              >
                {u.is_active ? "Deactivate" : "Activate"}
              </button>
            </div>
          ))}
        </div>

        {/* System Appointments */}
        <div className="section-heading" style={{ marginTop: "45px" }}>
          <div>
            <span className="eyebrow">HOSPITAL ACTIVITY</span>
            <h2>System-Wide Appointments</h2>
          </div>
        </div>

        <div className="appointment-list">
          {appointments.map((a) => (
            <div className="appointment-row" key={a.id}>
              <div className="date-chip">
                <strong>
                  {new Date(`${a.appointment_date}T00:00:00`).toLocaleDateString("en-US", { day: "2-digit" })}
                </strong>
                <span>
                  {new Date(`${a.appointment_date}T00:00:00`).toLocaleDateString("en-US", { month: "short" })}
                </span>
              </div>

              <div className="appointment-main">
                <strong>Patient: {a.patient_name} &rarr; Dr. {a.doctor_name}</strong>
                <span>{a.appointment_time} &middot; Reason: {a.reason || "General Visit"}</span>
              </div>

              <span className={`status-pill status-${a.status}`}>
                {a.status}
              </span>
            </div>
          ))}
          {!appointments.length && (
            <div className="empty-state">No appointments recorded yet.</div>
          )}
        </div>
      </section>
    </main>
  );
}
