"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";

export function NaModal({ order, stageKey, onSave, onConfirm, onClose }) {
  const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
  const g = STAGES[stageIdx] || STAGES[0];
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAction = onSave || onConfirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!why.trim()) return;
    setSubmitting(true);
    try {
      if (typeof handleAction === "function") {
        await handleAction({ note: why.trim(), date: new Date().toISOString().slice(0, 10) });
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
        className="w-full max-w-[520px] bg-white rounded-[24px] shadow-2xl border border-[#eae8e0] p-6 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Header */}
          <div>
            <span className="text-[11px] font-bold tracking-wider text-[#76746d] uppercase block mb-1 font-mono">
              STEP {stageIdx + 1} OF {STAGES.length}
            </span>
            <h2 className="text-[24px] font-bold text-[#151515] leading-tight">
              Mark not applicable
            </h2>
            <p className="text-[13.5px] text-[#76746d] leading-relaxed mt-1">
              {g.t}
            </p>
          </div>

          {/* Reason Input */}
          <div className="space-y-1.5">
            <label htmlFor="na-why" className="text-[13px] font-semibold text-[#151515] block">
              Why is this step not needed?
            </label>
            <textarea
              id="na-why"
              rows={3}
              required
              placeholder="For example: goods sent directly from port to site"
              value={why}
              onChange={(e) => setWhy(e.target.value)}
              className="w-full border border-[#151515] rounded-[16px] p-3.5 text-[14px] text-[#151515] placeholder:text-[#76746d] focus:outline-none focus:ring-1 focus:ring-[#151515] transition min-h-[90px] resize-y"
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
              Mark not applicable
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReopenModal({ order, stageKey, onSave, onConfirm, onClose }) {
  const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
  const g = STAGES[stageIdx] || STAGES[0];
  const [why, setWhy] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAction = onSave || onConfirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!why.trim()) return;
    setSubmitting(true);
    try {
      if (typeof handleAction === "function") {
        await handleAction({ reason: why.trim() });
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
        className="w-full max-w-[520px] bg-white rounded-[24px] shadow-2xl border border-[#eae8e0] p-6 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Header */}
          <div>
            <span className="text-[11px] font-bold tracking-wider text-[#76746d] uppercase block mb-1 font-mono">
              STEP {stageIdx + 1} OF {STAGES.length}
            </span>
            <h2 className="text-[24px] font-bold text-[#151515] leading-tight">
              Reopen step
            </h2>
            <p className="text-[13.5px] text-[#76746d] leading-relaxed mt-1">
              {g.t} goes back to pending. The prior signature stays in the activity log.
            </p>
          </div>

          {/* Reason Input */}
          <div className="space-y-1.5">
            <label htmlFor="ro-why" className="text-[13px] font-semibold text-[#151515] block">
              Reason
            </label>
            <textarea
              id="ro-why"
              rows={3}
              required
              placeholder="Why does this step need to be reopened?"
              value={why}
              onChange={(e) => setWhy(e.target.value)}
              className="w-full border border-[#151515] rounded-[16px] p-3.5 text-[14px] text-[#151515] placeholder:text-[#76746d] focus:outline-none focus:ring-1 focus:ring-[#151515] transition min-h-[90px] resize-y"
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
              Reopen step
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
