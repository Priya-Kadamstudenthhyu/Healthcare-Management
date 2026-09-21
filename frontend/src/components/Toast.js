import React from "react";

const Toast = ({ message, type = "success", onClose }) => {
  if (!message) return null;

  return (
    <div className={`toast toast-${type}`}>
      <span>{message}</span>
      <button onClick={onClose} aria-label="Close notification">&times;</button>
    </div>
  );
};

export default Toast;
