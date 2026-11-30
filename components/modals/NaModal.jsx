"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";

export function NaModal({ order, stageKey, onSave, onClose }) {
  const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
  const g = STAGES[stageIdx] || STAGES[0];
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!why.trim()) return;
    setSubmitting(true);
    await onSave(why.trim());
    setSubmitting(false);
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">STEP {stageIdx + 1} OF 9</span>
            <h2>Mark not applicable</h2>
            <p>{g.t}</p>
          </div>
          <div className="mb">
            <label className="f">
              Why is this step not needed?
              <textarea
                rows={3}
                required
                placeholder="For example: goods dispatched directly from port to site"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
              />
            </label>
          </div>
          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              Mark not applicable
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReopenModal({ order, stageKey, onSave, onClose }) {
  const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
  const g = STAGES[stageIdx] || STAGES[0];
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!why.trim()) return;
    setSubmitting(true);
    await onSave(why.trim());
    setSubmitting(false);
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">STEP {stageIdx + 1} OF 9</span>
            <h2>Reopen step</h2>
            <p>{g.t} goes back to pending. The prior signature stays in the activity log.</p>
          </div>
          <div className="mb">
            <label className="f">
              Reason for reopening
              <textarea
                rows={3}
                required
                placeholder="e.g. Factory requested changes, revisitation needed."
                value={why}
                onChange={(e) => setWhy(e.target.value)}
              />
            </label>
          </div>
          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              Reopen step
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
