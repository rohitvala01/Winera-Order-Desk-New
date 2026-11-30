"use client";

export default function Toast({ toast }) {
  if (!toast || !toast.visible) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      {toast.message}
    </div>
  );
}
