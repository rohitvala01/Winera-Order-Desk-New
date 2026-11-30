"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";
import { planOf, pad, num, addDays, fd, today } from "@/lib/helpers";

export default function TimelineModal({ order, config, onSave, onClose }) {
  const currentPlan = planOf(order, config);
  const [days, setDays] = useState([...currentPlan]);
  const [submitting, setSubmitting] = useState(false);

  const handleDayChange = (index, value) => {
    const next = [...days];
    next[index] = Math.max(0, parseInt(value, 10) || 0);
    setDays(next);
  };

  const totalDays = days.reduce((a, b) => a + (num(b) || 0), 0);
  const startDate = order?.dealDate || today();
  const calculatedEnd = addDays(startDate, totalDays);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await onSave(days.map((d) => num(d) || 0));
    setSubmitting(false);
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">TIMELINE</span>
            <h2>Edit order timeline</h2>
            <p>
              Allowed days for each step of order {order?.orderNo || ""}. Changing this updates due dates
              for pending steps.
            </p>
          </div>

          <div className="mb">
            <div className="prow" style={{ fontWeight: 800, fontSize: "12px", color: "var(--muted)" }}>
              <span>#</span>
              <span>Step</span>
              <span style={{ textAlign: "right" }}>Days</span>
              <span className="pd">Expected by</span>
            </div>

            {STAGES.map((g, i) => {
              // Calculate cumulative expected date
              const cumDays = days.slice(0, i + 1).reduce((a, b) => a + (num(b) || 0), 0);
              const due = addDays(startDate, cumDays);

              return (
                <div key={g.k} className="prow">
                  <span className="ono">{pad(i + 1)}</span>
                  <span>
                    <b>{g.s}</b>
                    <small className="block text-slate-400 font-normal">{g.team}</small>
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="365"
                    value={days[i]}
                    onChange={(e) => handleDayChange(i, e.target.value)}
                  />
                  <span className="pd">{fd(due)}</span>
                </div>
              );
            })}

            <div className="ptot mt-3 pt-3 border-t border-line">
              <span>Total timeline:</span>
              <span className="font-bold">
                {totalDays} days (Finish by {fd(calculatedEnd)})
              </span>
            </div>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              Save timeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
