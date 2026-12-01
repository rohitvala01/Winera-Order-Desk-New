"use client";

import { useState } from "react";
import LuxuryDropdown from "@/components/LuxuryDropdown";
import { STAGES } from "@/lib/constants";
import { today, fdt, nm, num } from "@/lib/helpers";

export default function StageModal({
  order,
  stageKey,
  mode = "sign", // "sign" | "edit"
  currentUser,
  onSave,
  onClose,
}) {
  const isEditing = mode === "edit";
  const stageIdx = STAGES.findIndex((x) => x.k === stageKey);
  const g = STAGES[stageIdx] || STAGES[0];
  const existingStage = (order?.stages || {})[stageKey] || {};
  const existingFields = existingStage.f || {};

  const [date, setDate] = useState(
    isEditing ? existingStage.date || today() : today()
  );
  const [fields, setFields] = useState(() => {
    const init = {};
    g.f.forEach((fl) => {
      init[fl.k] = existingFields[fl.k] != null ? existingFields[fl.k] : "";
    });
    return init;
  });
  const [note, setNote] = useState(isEditing ? existingStage.note || "" : "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date) {
      alert("Please enter the " + g.dl.toLowerCase() + ".");
      return;
    }

    setSubmitting(true);
    const cleanedFields = {};
    g.f.forEach((fl) => {
      if (fl.n) {
        cleanedFields[fl.k] = num(fields[fl.k]);
      } else {
        cleanedFields[fl.k] = fields[fl.k];
      }
    });

    await onSave({
      date,
      f: cleanedFields,
      note: note.trim(),
    });
    setSubmitting(false);
  };

  const userName = currentUser?.name || "Hardik Vala";

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">
              STEP {stageIdx + 1} OF {STAGES.length} · {g.team.toUpperCase()}
            </span>
            <h2>{g.t}</h2>
            <p>
              {order?.orderNo || ""} · {order?.client?.name || ""}
            </p>
          </div>

          <div className="mb">
            <div className="g2">
              <label className="f">
                {g.dl} *
                <input
                  type="date"
                  required
                  max={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
            </div>

            <div className="g2">
              {g.f.map((fl) => {
                const val = fields[fl.k] != null ? fields[fl.k] : "";
                return (
                  <label key={fl.k} className="f">
                    <span>
                      {fl.l}
                      {fl.i ? <em className="text-slate-400 not-italic font-normal"> · internal</em> : null}
                    </span>
                    {fl.o ? (
                      <LuxuryDropdown
                        value={val}
                        onChange={(newVal) => setFields({ ...fields, [fl.k]: newVal })}
                        placeholder="Select"
                        options={[
                          { value: "", label: "Select" },
                          ...fl.o.map((opt) => ({ value: opt, label: opt })),
                        ]}
                      />
                    ) : fl.d ? (
                      <input
                        type="date"
                        value={val}
                        onChange={(e) => setFields({ ...fields, [fl.k]: e.target.value })}
                      />
                    ) : fl.n ? (
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={val}
                        onChange={(e) => setFields({ ...fields, [fl.k]: e.target.value })}
                      />
                    ) : (
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => setFields({ ...fields, [fl.k]: e.target.value })}
                      />
                    )}
                  </label>
                );
              })}
            </div>

            <label className="f">
              Remarks (optional)
              <textarea
                rows={3}
                placeholder="Anything the next team member or coordinator should know"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            {isEditing ? (
              <p className="hint">
                The original signature ({nm(existingStage.by)}, {fdt(existingStage.at)}) stays. Your edit is recorded with your name.
              </p>
            ) : (
              <p className="signas">
                You are signing this step as <b>{userName}</b>. Your name and today&apos;s date and time are saved with it.
              </p>
            )}
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              {isEditing ? "Save changes" : "Sign & mark done"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
