"use client";

import "@/styles/modals.css";

export default function ConfirmModal({
  title,
  message,
  okLabel = "Confirm",
  isDanger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onCancel && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true" style={{ maxWidth: "480px" }}>
        <div className="mh">
          <h2 style={{ fontSize: "20px", marginTop: "4px" }}>{title}</h2>
        </div>
        <div className="mb">
          <p style={{ margin: 0, color: "var(--ink2)", fontSize: "14px", lineHeight: "1.5" }}>
            {message}
          </p>
        </div>
        <div className="mf">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={isDanger ? "btn danger" : "btn dark"}
            onClick={onConfirm}
          >
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
