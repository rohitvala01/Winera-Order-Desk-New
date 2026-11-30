"use client";

export default function ConfirmModal({ title, message, okLabel = "Confirm", onConfirm, onCancel }) {
  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="mh">
          <h2>{title}</h2>
        </div>
        <div className="mb">
          <p style={{ margin: 0 }}>{message}</p>
        </div>
        <div className="mf">
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn primary" onClick={onConfirm}>
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
