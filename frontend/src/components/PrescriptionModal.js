import React, { useState } from "react";
import axios from "../api/axios";

const PrescriptionModal = ({ isOpen, onClose, appointment, prescription, isDoctor, onSuccess }) => {
  const [medications, setMedications] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!medications.trim()) {
      setError("Please specify at least one medication.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      await axios.post("/prescriptions", {
        appointment_id: appointment.id,
        medications,
        notes
      });
      setLoading(false);
      onSuccess && onSuccess("Prescription issued successfully!");
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.detail || "Failed to create prescription");
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="booking-modal" style={{ width: "min(100%, 540px)" }}>
        <button className="modal-close" onClick={onClose}>&times;</button>
        <span className="eyebrow">DIGITAL PRESCRIPTION & RX</span>

        {prescription ? (
          /* VIEW MODE */
          <div>
            <h2>Prescription Record</h2>
            <div style={{
              background: "#f8fbfb",
              border: "1px solid var(--line)",
              borderRadius: "12px",
              padding: "20px",
              margin: "20px 0",
              display: "grid",
              gap: "12px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--line)", paddingBottom: "10px" }}>
                <div>
                  <small style={{ color: "var(--muted)", display: "block" }}>Doctor</small>
                  <strong style={{ color: "var(--teal)" }}>{prescription.doctor_name || "Dr. Medical Specialist"}</strong>
                </div>
                <div style={{ textAlign: "right" }}>
                  <small style={{ color: "var(--muted)", display: "block" }}>Issued Date</small>
                  <strong>{new Date(prescription.created_at).toLocaleDateString()}</strong>
                </div>
              </div>

              <div>
                <small style={{ color: "var(--muted)", display: "block", marginBottom: "6px" }}>Patient</small>
                <strong>{prescription.patient_name || "Patient"}</strong>
              </div>

              <div style={{ borderTop: "1px dashed var(--line)", paddingTop: "12px" }}>
                <small style={{ color: "var(--teal)", fontWeight: 700, display: "block", marginBottom: "6px" }}>
                  💊 Prescribed Medications & Dosage
                </small>
                <div style={{ whiteSpace: "pre-line", background: "white", padding: "12px", borderRadius: "8px", border: "1px solid var(--line)", fontSize: "0.85rem" }}>
                  {prescription.medications}
                </div>
              </div>

              {prescription.notes && (
                <div>
                  <small style={{ color: "var(--muted)", display: "block", marginBottom: "4px" }}>Special Instructions / Doctor Notes</small>
                  <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--ink)", fontStyle: "italic" }}>
                    "{prescription.notes}"
                  </p>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <button className="btn btn-outline" onClick={() => window.print()}>🖨️ Print RX</button>
              <button className="btn btn-primary" onClick={onClose}>Close</button>
            </div>
          </div>
        ) : (
          /* CREATE MODE (DOCTOR) */
          <div>
            <h2>Issue Digital Prescription</h2>
            <p className="muted" style={{ margin: "4px 0 16px" }}>
              Appointment with <strong>{appointment?.patient_name}</strong>
            </p>

            {error && <div className="alert alert-error" style={{ marginBottom: "12px" }}>{error}</div>}

            <form onSubmit={handleCreate} className="booking-form">
              <label>
                Medications & Dosage Details *
                <textarea
                  rows="4"
                  placeholder="e.g. 1. Amoxicillin 500mg - 1 capsule every 8 hours (7 days)&#10;2. Paracetamol 500mg - as needed for fever"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  required
                />
              </label>

              <label>
                Dietary & Follow-Up Notes
                <textarea
                  rows="3"
                  placeholder="e.g. Drink plenty of fluids. Follow up in 7 days if symptoms persist."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "12px" }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Issuing..." : "Issue Prescription"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default PrescriptionModal;
