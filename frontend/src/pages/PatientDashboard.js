import React, { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import SymptomCheckerModal from "../components/SymptomCheckerModal";
import PrescriptionModal from "../components/PrescriptionModal";

const statusLabels = {
  pending: "Request Sent",
  approved: "Confirmed",
  rejected: "Declined",
  rescheduled: "Rescheduled",
  completed: "Completed",
  cancelled: "Cancelled"
};

const localDate = new Date();
const today = `${localDate.getFullYear()}-${String(localDate.getMonth() + 1).padStart(2, "0")}-${String(localDate.getDate()).padStart(2, "0")}`;

export default function PatientDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("All specialties");
  const [booking, setBooking] = useState({ date: today, time: "", reason: "" });

  // Modals & Alerts
  const [isSymptomModalOpen, setIsSymptomModalOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async (quiet = false) => {
    try {
      const [docRes, apptRes, rxRes] = await Promise.all([
        api.get("/doctors"),
        api.get("/appointments/me"),
        api.get("/prescriptions/me")
      ]);
      setDoctors(docRes.data);
      setAppointments(apptRes.data);
      setPrescriptions(rxRes.data);
    } catch (err) {
      if (!quiet) setError("Could not load care dashboard. Please refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(() => loadData(true), 15000);
    return () => clearInterval(timer);
  }, []);

  const specialties = useMemo(
    () => ["All specialties", ...new Set(doctors.map((d) => d.specialization))],
    [doctors]
  );

  const filteredDoctors = doctors.filter(
    (doctor) =>
      `${doctor.full_name} ${doctor.specialization}`.toLowerCase().includes(query.toLowerCase()) &&
      (specialty === "All specialties" || doctor.specialization === specialty)
  );

  const chooseDoctor = async (doctor) => {
    setSelectedDoctor(doctor);
    setAvailability([]);
    setBooking({ date: today, time: "", reason: "" });
    setMessage("");
    try {
      const response = await api.get(`/doctors/${doctor.id}/availability`);
      setAvailability(response.data);
    } catch (err) {
      setAvailability([]);
    }
  };

  const timeSlots = useMemo(() => {
    if (!booking.date) return [];
    const day = new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" });
    const minutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    const times = new Set();
    availability.filter(slot => slot.day_of_week === day).forEach(slot => {
      for (let minute = minutes(slot.start_time); minute < minutes(slot.end_time); minute += 30) {
        const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
        if (new Date(`${booking.date}T${time}:00`) > new Date()) times.add(time);
      }
    });
    return [...times].sort();
  }, [availability, booking.date]);

  const handleBook = async (event) => {
    event.preventDefault();
    setError("");
    if (!booking.time) {
      setError("Please choose a preferred time slot.");
      return;
    }
    try {
      await api.post("/appointments", {
        doctor_id: selectedDoctor.id,
        appointment_date: booking.date,
        appointment_time: booking.time,
        reason: booking.reason
      });
      setMessage("Appointment request sent successfully!");
      setSelectedDoctor(null);
      loadData(true);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not send appointment request.");
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.delete(`/appointments/${id}`);
      setMessage("Appointment request cancelled.");
      loadData(true);
    } catch (err) {
      setError("Failed to cancel appointment.");
    }
  };

  return (
    <main className="dashboard-shell">
      {/* Hero Header */}
      <section className="dashboard-hero patient-hero">
        <div>
          <span className="eyebrow">PATIENT HEALTH PORTAL</span>
          <h1>
            Your Health, <em>Connected.</em>
          </h1>
          <p>
            Browse verified specialists, pick an available consultation slot, track appointments, and view your digital prescriptions.
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              className="btn btn-primary"
              onClick={() => setIsSymptomModalOpen(true)}
            >
              ✨ Symptom & Specialty Assistant
            </button>
          </div>
        </div>

        <div className="hero-orbit" aria-hidden="true">
          <span>🩺</span>
          <span>💊</span>
          <span>📅</span>
        </div>
      </section>

      {/* Notifications */}
      {message && (
        <div className="toast toast-success">
          {message}
          <button onClick={() => setMessage("")}>&times;</button>
        </div>
      )}
      {error && (
        <div className="toast toast-error">
          {error}
          <button onClick={() => setError("")}>&times;</button>
        </div>
      )}

      {/* Doctors List Section */}
      <section className="dashboard-content">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SPECIALIST DIRECTORY</span>
            <h2>Find Your Doctor</h2>
          </div>
          <span className="result-count">{filteredDoctors.length} doctors available</span>
        </div>

        <div className="search-row">
          <label className="search-box">
            <span>Search Doctor</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by doctor name or specialty..."
            />
          </label>

          <label className="filter-box">
            <span>Filter Specialty</span>
            <select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
              {specialties.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <div className="empty-state">Loading specialists...</div>
        ) : (
          <div className="doctor-grid">
            {filteredDoctors.map((doctor) => (
              <article className="doctor-card" key={doctor.id}>
                <div className="specialist-banner" aria-hidden="true">
                  <span>{doctor.full_name.replace(/^Dr\.\s*/i, "").split(" ").filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span>
                  <small>CARE TEAM</small>
                </div>
                <div className="doctor-card-body">
                  <div className="doctor-title">
                    <div>
                      <h3>{/^Dr\./i.test(doctor.full_name) ? doctor.full_name : `Dr. ${doctor.full_name}`}</h3>
                      <p>{doctor.specialization}</p>
                    </div>
                  </div>
                  <p className="doctor-bio">
                    {doctor.bio ||
                      `Compassionate ${doctor.specialization.toLowerCase()} care with a patient-first approach.`}
                  </p>
                  <div className="doctor-meta">
                    <span>{doctor.experience_years || 0} yrs experience</span>
                    <span>{doctor.qualification || "Qualification not listed"}</span>
                  </div>
                  <div className="doctor-footer">
                    <strong>
                      ${doctor.consultation_fee || 0}
                      <small> / visit</small>
                    </strong>
                    <button className="btn btn-primary" onClick={() => chooseDoctor(doctor)}>
                      Book Visit &rarr;
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {!filteredDoctors.length && (
              <div className="empty-state">No specialists match your filter criteria.</div>
            )}
          </div>
        )}
      </section>

      {/* Appointments List Section */}
      <section className="dashboard-content appointments-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR SCHEDULE</span>
            <h2>Appointments</h2>
          </div>
          <span className="live-indicator">
            <i /> Live Sync
          </span>
        </div>

        <div className="appointment-list">
          {appointments.map((appointment) => {
            const linkedRx = prescriptions.find((p) => p.appointment_id === appointment.id);
            return (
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
                  <strong>Dr. {appointment.doctor_name}</strong>
                  <span>
                    {appointment.appointment_time} &middot; {appointment.reason || "General consultation"}
                  </span>
                  {appointment.doctor_notes && (
                    <small style={{ color: "var(--teal)", fontStyle: "italic" }}>
                      Doctor Notes: "{appointment.doctor_notes}"
                    </small>
                  )}
                </div>

                <span className={`status-pill status-${appointment.status}`}>
                  {statusLabels[appointment.status] || appointment.status}
                </span>

                {linkedRx && (
                  <button
                    className="btn btn-outline"
                    style={{ fontSize: "0.75rem", padding: "6px 10px" }}
                    onClick={() => setSelectedPrescription(linkedRx)}
                  >
                    📜 View Prescription
                  </button>
                )}

                {appointment.status === "pending" && (
                  <button className="text-button danger-text" onClick={() => handleCancel(appointment.id)}>
                    Cancel
                  </button>
                )}
              </div>
            );
          })}
          {!appointments.length && (
            <div className="empty-state">
              No appointments scheduled. Select a specialist above to book your visit!
            </div>
          )}
        </div>
      </section>

      {/* Prescriptions Section */}
      {prescriptions.length > 0 && (
        <section className="dashboard-content compact-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MEDICAL RECORDS</span>
              <h2>Digital Prescriptions (RX)</h2>
            </div>
          </div>
          <div className="record-list">
            {prescriptions.map((prescription) => (
              <div
                className="record-row"
                key={prescription.id}
                style={{ cursor: "pointer" }}
                onClick={() => setSelectedPrescription(prescription)}
              >
                <span className="record-icon">Rx</span>
                <div>
                  <strong>Prescription from {prescription.doctor_name || "Doctor"}</strong>
                  <span>{prescription.medications}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <small>{new Date(prescription.created_at).toLocaleDateString()}</small>
                  <span style={{ color: "var(--teal)", fontSize: "0.72rem", display: "block", fontWeight: 700 }}>
                    Click to Open &rarr;
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Symptom Checker Modal */}
      <SymptomCheckerModal
        isOpen={isSymptomModalOpen}
        onClose={() => setIsSymptomModalOpen(false)}
        onSelectSpecialty={(recommended) => {
          setSpecialty(recommended);
          setMessage(`Filtered specialists by ${recommended}`);
        }}
      />

      {/* Prescription Modal */}
      <PrescriptionModal
        isOpen={!!selectedPrescription}
        onClose={() => setSelectedPrescription(null)}
        prescription={selectedPrescription}
      />

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="modal-backdrop" onClick={() => setSelectedDoctor(null)}>
          <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedDoctor(null)}>
              &times;
            </button>
            <span className="eyebrow">BOOK A CONSULTATION</span>
            <h2>Schedule with Dr. {selectedDoctor.full_name}</h2>
            <p className="muted">
              {selectedDoctor.specialization} &middot; ${selectedDoctor.consultation_fee || 0} consultation fee
            </p>

            <form onSubmit={handleBook} className="booking-form">
              <label>
                Date *
                <input
                  type="date"
                  min={today}
                  required
                  value={booking.date}
                  onChange={(e) => setBooking({ ...booking, date: e.target.value, time: "" })}
                />
              </label>

              <label>
                Preferred Time Slot *
                <select
                  required
                  value={booking.time}
                  onChange={(e) => setBooking({ ...booking, time: e.target.value })}
                >
                  <option value="">Select Time Slot</option>
                  {timeSlots.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Reason for Visit / Symptoms
                <textarea
                  rows="3"
                  value={booking.reason}
                  onChange={(e) => setBooking({ ...booking, reason: e.target.value })}
                  placeholder="Share any symptoms or medical concerns..."
                />
              </label>

              <button className="btn btn-primary btn-wide" type="submit">
                Confirm & Request Visit &rarr;
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
