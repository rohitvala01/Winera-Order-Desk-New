"use client";

import { useState } from "react";
import { today, num } from "@/lib/helpers";

export function PaymentModal({ order, onSave, onClose }) {
  const [ptype, setPtype] = useState("Advance");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [mode, setMode] = useState("NEFT / RTGS");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const val = num(amount);
    if (!val || val <= 0) {
      alert("Please enter a valid payment amount.");
      return;
    }
    setSubmitting(true);
    await onSave({
      type: "payment",
      ptype,
      amount: val,
      date,
      mode,
      ref: ref.trim(),
      text: note.trim() || `Payment received: ${ptype} (${mode})`,
    });
    setSubmitting(false);
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">{order.orderNo}</span>
            <h2>Record payment received</h2>
            <p>Payment entries automatically update balance and client payment timeline.</p>
          </div>

          <div className="mb">
            <div className="g2">
              <label className="f">
                Payment type
                <select value={ptype} onChange={(e) => setPtype(e.target.value)}>
                  <option value="Advance">Advance</option>
                  <option value="Part payment">Part payment</option>
                  <option value="Dispatch balance">Dispatch balance</option>
                  <option value="Installation / Final">Installation / Final</option>
                </select>
              </label>

              <label className="f">
                Amount received (₹) *
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
            </div>

            <div className="g2">
              <label className="f">
                Date received
                <input
                  type="date"
                  required
                  max={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              <label className="f">
                Payment mode
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="NEFT / RTGS">NEFT / RTGS</option>
                  <option value="Cheque">Cheque</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </label>
            </div>

            <label className="f">
              UTR / Cheque no. / Reference
              <input
                type="text"
                placeholder="e.g. UTR12345678"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
              />
            </label>

            <label className="f">
              Notes (optional)
              <input
                type="text"
                placeholder="e.g. Received in HDFC current a/c"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              Add payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function NoteModal({ order, onSave, onClose }) {
  const [kind, setKind] = useState("client"); // client | note | issue
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    await onSave({
      type: "note",
      kind,
      text: text.trim(),
    });
    setSubmitting(false);
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">{order.orderNo}</span>
            <h2>Add activity / note</h2>
            <p>Log a call with the client, record an internal update, or flag a problem.</p>
          </div>

          <div className="mb">
            <div className="seg">
              <button
                type="button"
                aria-pressed={kind === "client"}
                onClick={() => setKind("client")}
              >
                Client communication
              </button>
              <button
                type="button"
                aria-pressed={kind === "note"}
                onClick={() => setKind("note")}
              >
                Internal note
              </button>
              <button
                type="button"
                aria-pressed={kind === "issue"}
                onClick={() => setKind("issue")}
              >
                Issue / problem
              </button>
            </div>

            <label className="f">
              Note details
              <textarea
                rows={4}
                required
                placeholder={
                  kind === "client"
                    ? "e.g. Client called asking about delivery. Informed that shipment ETA is 5th Dec."
                    : kind === "issue"
                    ? "e.g. Site flooring delayed by civil contractor. Installation might slip by 3 days."
                    : "e.g. QC inspector visited factory, awaiting report."
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              Add note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
