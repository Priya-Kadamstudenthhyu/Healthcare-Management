import React, { useState } from "react";

const SYMPTOMS_DATA = [
  {
    id: "cardio",
    label: "Chest Pain / Heart Palpitations / Shortness of Breath",
    specialty: "Cardiology",
    icon: "🫀",
    desc: "Heart and cardiovascular system concerns."
  },
  {
    id: "derma",
    label: "Skin Rash / Eczema / Acne / Hair Loss",
    specialty: "Dermatology",
    icon: "🩺",
    desc: "Skin, hair, and cosmetic skin conditions."
  },
  {
    id: "pedia",
    label: "Child Fever / Pediatric Immunization / Growth",
    specialty: "Pediatrics",
    icon: "👶",
    desc: "Infant, child, and adolescent healthcare."
  },
  {
    id: "general",
    label: "Fever / Cold / Fatigue / General Checkup",
    specialty: "General Physician",
    icon: "🏥",
    desc: "General primary care and internal health."
  }
];

const SymptomCheckerModal = ({ isOpen, onClose, onSelectSpecialty }) => {
  const [selectedId, setSelectedId] = useState(null);

  if (!isOpen) return null;

  const selectedItem = SYMPTOMS_DATA.find((s) => s.id === selectedId);

  const handleApply = () => {
    if (selectedItem) {
      onSelectSpecialty(selectedItem.specialty);
      onClose();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="booking-modal symptom-modal" role="dialog" aria-modal="true" aria-label="Symptom and specialty assistant" style={{ width: "min(100%, 540px)" }}>
        <button className="modal-close" aria-label="Close assistant" onClick={onClose}>&times;</button>
        <span className="eyebrow">INTERACTIVE PRE-SCREENING</span>
        <h2>Symptom & Specialty Assistant</h2>
        <p className="muted" style={{ margin: "0 0 20px" }}>
          Select a symptom to browse a related specialty. This tool does not diagnose conditions. For a medical emergency, contact local emergency services.
        </p>

        <div style={{ display: "grid", gap: "12px", marginBottom: "20px" }}>
          {SYMPTOMS_DATA.map((item) => (
            <button
              type="button"
              aria-pressed={selectedId === item.id}
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              style={{
                display: "flex",
                textAlign: "left",
                alignItems: "center",
                gap: "14px",
                padding: "14px",
                borderRadius: "12px",
                border: selectedId === item.id ? "2px solid var(--teal)" : "1px solid var(--line)",
                background: selectedId === item.id ? "var(--aqua)" : "white",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
            >
              <span style={{ fontSize: "1.6rem" }}>{item.icon}</span>
              <span style={{ flex: 1 }}>
                <strong style={{ fontSize: "0.9rem", display: "block", color: "var(--ink)" }}>
                  {item.label}
                </strong>
                <small style={{ color: "var(--muted)", fontSize: "0.75rem" }}>
                  Recommended: <span style={{ color: "var(--teal)", fontWeight: 700 }}>{item.specialty}</span>
                </small>
              </span>
            </button>
          ))}
        </div>

        {selectedItem && (
          <div style={{
            background: "#edf7f4",
            padding: "14px",
            borderRadius: "10px",
            marginBottom: "20px",
            borderLeft: "4px solid var(--teal)"
          }}>
            <strong style={{ fontSize: "0.85rem", color: "var(--teal)" }}>
              Recommended Specialist: {selectedItem.specialty}
            </strong>
            <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--muted)" }}>
              {selectedItem.desc}
            </p>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={!selectedId}
            onClick={handleApply}
          >
            Filter Doctors by {selectedItem ? selectedItem.specialty : "Specialty"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SymptomCheckerModal;
