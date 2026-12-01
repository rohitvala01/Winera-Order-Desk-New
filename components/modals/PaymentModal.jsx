"use client";

import { useState } from "react";
import LuxuryDropdown from "@/components/LuxuryDropdown";
import { today, num } from "@/lib/helpers";

export function PaymentModal({ order = {}, onSave, onClose }) {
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
            <span className="mnum">{order?.orderNo || "PAYMENT"}</span>
            <h2>Record payment received</h2>
            <p>Payment entries automatically update balance and client payment timeline.</p>
          </div>

          <div className="mb">
            <div className="g2">
              <label className="f">
                Payment type
                <LuxuryDropdown
                  value={ptype}
                  onChange={(val) => setPtype(val)}
                  options={[
                    { value: "Advance", label: "Advance" },
                    { value: "Part payment", label: "Part payment" },
                    { value: "Dispatch balance", label: "Dispatch balance" },
                    { value: "Installation / Final", label: "Installation / Final" },
                  ]}
                />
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
                <LuxuryDropdown
                  value={mode}
                  onChange={(val) => setMode(val)}
                  options={[
                    { value: "NEFT / RTGS", label: "NEFT / RTGS" },
                    { value: "Cheque", label: "Cheque" },
                    { value: "UPI", label: "UPI" },
                    { value: "Cash", label: "Cash" },
                  ]}
                />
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

export function NoteModal({ order = {}, onSave, onClose }) {
  const [kind, setKind] = useState("client"); // client | note | issue
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      if (typeof onSave === "function") {
        await onSave({
          type: "note",
          kind,
          text: text.trim(),
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[560px] bg-white rounded-[24px] shadow-2xl border border-[#eae8e0] p-6 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Header */}
          <div>
            <span className="text-[11px] font-bold tracking-wider text-[#76746d] uppercase block mb-1 font-mono">
              ACTIVITY
            </span>
            <h2 className="text-[24px] font-bold text-[#151515] leading-tight">
              Add note
            </h2>
            <p className="text-[13px] text-[#76746d] leading-relaxed mt-1">
              Log client calls and decisions so the whole team gives the same answer.
            </p>
          </div>

          {/* Segmented Control / Tabs */}
          <div className="inline-flex p-1 bg-[#f4f3ef] rounded-full gap-1 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              onClick={() => setKind("client")}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
                kind === "client"
                  ? "bg-[#151515] text-white shadow-xs"
                  : "text-[#151515] hover:text-black bg-transparent"
              }`}
            >
              Client communication
            </button>
            <button
              type="button"
              onClick={() => setKind("note")}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
                kind === "note"
                  ? "bg-[#151515] text-white shadow-xs"
                  : "text-[#151515] hover:text-black bg-transparent"
              }`}
            >
              Internal note
            </button>
            <button
              type="button"
              onClick={() => setKind("issue")}
              className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
                kind === "issue"
                  ? "bg-[#151515] text-white shadow-xs"
                  : "text-[#151515] hover:text-black bg-transparent"
              }`}
            >
              Issue / problem
            </button>
          </div>

          {/* Note Input */}
          <div className="space-y-1.5">
            <label htmlFor="n-text" className="text-[13px] font-semibold text-[#151515] block">
              Note
            </label>
            <textarea
              id="n-text"
              rows={4}
              required
              placeholder="For example: Client called about delivery. Told them ETA 5 Dec as per tracking."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full border border-[#151515] rounded-[16px] p-3.5 text-[14px] text-[#151515] placeholder:text-[#76746d] focus:outline-none focus:ring-1 focus:ring-[#151515] transition min-h-[120px] resize-y"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2.5 rounded-full border border-[#dedcd4] bg-white text-[#151515] text-[13.5px] font-semibold hover:bg-[#f4f3ef] transition shadow-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#151515] text-white text-[13.5px] font-semibold hover:bg-black transition shadow-xs"
            >
              Add note
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
