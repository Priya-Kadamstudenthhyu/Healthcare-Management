import React, { useEffect, useState } from "react";
import api from "../api/axios";
import PrescriptionModal from "../components/PrescriptionModal";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const statusLabels = {
  pending: "New Request",
  approved: "Confirmed",
  rejected: "Declined",
  rescheduled: "Rescheduled",
  completed: "Completed",
  cancelled: "Cancelled"
};

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [profile, setProfile] = useState(null);
  const [slotForm, setSlotForm] = useState({
    day_of_week: "Monday",
    start_time: "09:00",
    end_time: "12:00"
  });
  const [reschedule, setReschedule] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: "", time: "" });
  const [note, setNote] = useState({});
  const [toast, setToast] = useState("");

  // Prescription Modal State
  const [prescModalAppointment, setPrescModalAppointment] = useState(null);

  const loadData = async () => {
    try {
      const [apptRes, availRes, profileRes] = await Promise.all([
        api.get("/appointments/me"),
        api.get("/doctors/me/availability"),
        api.get("/doctors/me")
      ]);
      setAppointments(apptRes.data);
      setAvailability(availRes.data);
      setProfile(profileRes.data);
    } catch (err) {
      setToast(
        err.response?.status === 403
          ? "Access denied. Please sign in with a Doctor account."
          : "Could not load doctor dashboard. Please refresh."
      );
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, []);

  const updateStatus = async (id, status, extra = {}) => {
    try {
      await api.patch(`/appointments/${id}/status`, {
        status,
        doctor_notes: note[id] || undefined,
        ...extra
      });
      setToast(
        status === "approved"
          ? "Appointment accepted!"
          : status === "rejected"
          ? "Request declined."
          : status === "completed"
          ? "Appointment marked as completed!"
          : "Appointment updated."
      );
      await loadData();
    } catch (err) {
      setToast(err.response?.data?.detail || "Could not update appointment status.");
    }
  };

  const addSlot = async (event) => {
    event.preventDefault();
    try {
      await api.post("/doctors/me/availability", slotForm);
      setToast("Availability slot added successfully!");
      setSlotForm({ ...slotForm, start_time: "09:00", end_time: "12:00" });
      await loadData();
    } catch (err) {
      setToast(err.response?.data?.detail || "Could not add availability slot.");
    }
  };

  const removeSlot = async (id) => {
    try {
      await api.delete(`/doctors/me/availability/${id}`);
      setToast("Slot removed.");
      await loadData();
    } catch (err) {
      setToast(err.response?.data?.detail || "Could not remove availability.");
    }
  };

  const pending = appointments.filter((item) => item.status === "pending");
  const upcoming = appointments.filter((item) =>
    ["approved", "rescheduled"].includes(item.status)
  );

  return (
    <main className="dashboard-shell doctor-shell">
      <section className="dashboard-hero doctor-hero">
        <div>
          <span className="eyebrow">DOCTOR CLINICAL DASHBOARD</span>
          <h1>
            Good day, <em>Dr. {profile?.full_name?.split(" ")[0] || "Doctor"}.</em>
          </h1>
          <p>
            Manage appointment requests, set your weekly schedule, and issue digital prescriptions.
          </p>
        </div>

        <div className="doctor-hero-card">
          <span className="hero-avatar">{profile?.full_name?.charAt(0) || "D"}</span>
          <div>
            <strong>{profile?.specialization || "Medical Specialist"}</strong>
            <span>Accepting Appointments</span>
          </div>
          <span className="verified">Verified</span>
        </div>
      </section>

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast("")}>&times;</button>
        </div>
      )}

      <section className="dashboard-content doctor-content">
        <div className="metric-grid">
          <div className="metric-card">
            <span className="metric-icon icon-teal">📥</span>
            <div>
              <strong>{pending.length}</strong>
              <span>New Requests</span>
            </div>
          </div>
          <div className="metric-card">
            <span className="metric-icon icon-blue">📅</span>
            <div>
              <strong>{upcoming.length}</strong>
              <span>Upcoming Visits</span>
            </div>
          </div>
          <div className="metric-card">
            <span className="metric-icon icon-gold">&#9733;</span>
            <div>
              <strong>4.9</strong>
              <span>Patient Satisfaction</span>
            </div>
          </div>
        </div>

        <div className="doctor-layout">
          {/* Requests Panel */}
          <div className="requests-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">ACTION REQUIRED</span>
                <h2>Appointment Requests</h2>
              </div>
              <span className="live-indicator">
                <i /> Live Updates
              </span>
            </div>

            {pending.length ? (
              pending.map((appointment) => (
                <article className="request-card" key={appointment.id}>
                  <div className="patient-avatar">
                    {appointment.patient_name?.charAt(0) || "P"}
                  </div>
                  <div className="request-details">
                    <div className="request-top">
                      <div>
                        <strong>{appointment.patient_name}</strong>
                        <span>Patient Request</span>
                      </div>
                      <span className="request-time">
                        {appointment.appointment_date} &middot; {appointment.appointment_time}
                      </span>
                    </div>

                    <p>{appointment.reason || "General Consultation"}</p>

                    <input
                      placeholder="Add doctor notes (optional)..."
                      value={note[appointment.id] || ""}
                      onChange={(e) => setNote({ ...note, [appointment.id]: e.target.value })}
                    />

                    <div className="request-actions">
                      <button
                        className="btn btn-success"
                        onClick={() => updateStatus(appointment.id, "approved")}
                      >
                        Accept Visit
                      </button>

                      <button
                        className="btn btn-outline"
                        onClick={() => {
                          setReschedule(appointment);
                          setRescheduleForm({
                            date: appointment.appointment_date,
                            time: appointment.appointment_time
                          });
                        }}
                      >
                        Reschedule
                      </button>

                      <button
                        className="text-button danger-text"
                        onClick={() => updateStatus(appointment.id, "rejected")}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty-state">
                No pending requests right now. New appointment requests will appear here.
              </div>
            )}
          </div>

          {/* Availability Sidebar */}
          <aside className="availability-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">SET SCHEDULE</span>
                <h2>Weekly Availability</h2>
              </div>
            </div>
            <p className="muted">Define slots when patients can book appointments with you.</p>

            <form className="availability-form" onSubmit={addSlot}>
              <select
                value={slotForm.day_of_week}
                onChange={(e) => setSlotForm({ ...slotForm, day_of_week: e.target.value })}
              >
                {DAYS.map((day) => (
                  <option key={day}>{day}</option>
                ))}
              </select>

              <div>
                <input
                  type="time"
                  value={slotForm.start_time}
                  onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                />
                <span>to</span>
                <input
                  type="time"
                  value={slotForm.end_time}
                  onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                />
              </div>

              <button className="btn btn-primary btn-wide" type="submit">
                Add Availability Slot
              </button>
            </form>

            <div className="slot-list">
              {availability.map((slot) => (
                <div className="slot-row" key={slot.id}>
                  <span>
                    <strong>{slot.day_of_week}</strong>
                    <small>
                      {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                    </small>
                  </span>
                  <button onClick={() => removeSlot(slot.id)}>&times;</button>
                </div>
              ))}
              {!availability.length && <span className="muted">No availability slots set yet.</span>}
            </div>
          </aside>
        </div>
      </section>

      {/* Confirmed / Completed Schedule Section */}
      <section className="dashboard-content compact-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CONFIRMED SCHEDULE</span>
            <h2>Upcoming & Past Consultations</h2>
          </div>
        </div>

        <div className="appointment-list">
          {appointments
            .filter((item) => item.status !== "pending")
            .map((appointment) => (
              <div className="appointment-row" key={appointment.id}>
                <div className="date-chip">
                  <strong>
                    {new Date(`${appointment.appointment_date}T00:00:00`).toLocaleDateString(
                      "en-US",
                      { day: "2-digit" }
                    )}
                  </strong>
                  <span>
                    {new Date(`${appointment.appointment_date}T00:00:00`).toLocaleDateString(
                      "en-US",
                      { month: "short" }
                    )}
                  </span>
                </div>

                <div className="appointment-main">
                  <strong>Patient: {appointment.patient_name}</strong>
                  <span>
                    {appointment.appointment_time} &middot; {appointment.reason || "Consultation"}
                  </span>
                </div>

                <span className={`status-pill status-${appointment.status}`}>
                  {statusLabels[appointment.status] || appointment.status}
                </span>

                {["approved", "rescheduled"].includes(appointment.status) && (
                  <button
                    className="btn btn-outline"
                    style={{ fontSize: "0.75rem", padding: "6px 10px" }}
                    onClick={() => updateStatus(appointment.id, "completed")}
                  >
                    ✓ Complete Visit
                  </button>
                )}

                {["approved", "completed"].includes(appointment.status) && (
                  <button
                    className="btn btn-primary"
                    style={{ fontSize: "0.75rem", padding: "6px 10px" }}
                    onClick={() => setPrescModalAppointment(appointment)}
                  >
                    💊 Issue RX
                  </button>
                )}
              </div>
            ))}
          {!appointments.filter((item) => item.status !== "pending").length && (
            <div className="empty-state">
              Your confirmed appointments will appear here.
            </div>
          )}
        </div>
      </section>

      {/* Prescription Issue Modal */}
      <PrescriptionModal
        isOpen={!!prescModalAppointment}
        onClose={() => setPrescModalAppointment(null)}
        appointment={prescModalAppointment}
        isDoctor={true}
        onSuccess={(msg) => {
          setToast(msg);
          loadData();
        }}
      />

      {/* Reschedule Modal */}
      {reschedule && (
        <div className="modal-backdrop" onClick={() => setReschedule(null)}>
          <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setReschedule(null)}>
              &times;
            </button>
            <span className="eyebrow">RESCHEDULE CONSULTATION</span>
            <h2>Propose New Date/Time</h2>
            <p className="muted">Patient: {reschedule.patient_name}</p>

            <form
              className="booking-form"
              onSubmit={(e) => {
                e.preventDefault();
                updateStatus(reschedule.id, "rescheduled", {
                  appointment_date: rescheduleForm.date,
                  appointment_time: rescheduleForm.time
                });
                setReschedule(null);
              }}
            >
              <label>
                New Date *
                <input
                  type="date"
                  required
                  value={rescheduleForm.date}
                  onChange={(e) =>
                    setRescheduleForm({ ...rescheduleForm, date: e.target.value })
                  }
                />
              </label>

              <label>
                New Time *
                <input
                  type="time"
                  required
                  value={rescheduleForm.time}
                  onChange={(e) =>
                    setRescheduleForm({ ...rescheduleForm, time: e.target.value })
                  }
                />
              </label>

              <button className="btn btn-primary btn-wide" type="submit">
                Confirm New Schedule &rarr;
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
