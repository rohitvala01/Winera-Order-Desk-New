"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";
import { initials, hue } from "@/lib/helpers";

export default function ProjectTeamModal({
  order,
  stageKey = null,
  members = {},
  onSave,
  onClose,
}) {
  const isStep = !!stageKey;
  const stage = isStep ? STAGES.find((s) => s.k === stageKey) : null;
  const stageIdx = isStep ? STAGES.findIndex((s) => s.k === stageKey) : -1;

  // Selected members
  const initialSelected = isStep
    ? ((order.stepTeam || {})[stageKey] || []).filter((id) => members[id])
    : (order.team || []).filter((id) => members[id]);

  const [selected, setSelected] = useState(new Set(initialSelected));

  // Sort members: if step, members from this step's team come first
  const memberList = Object.values(members || {})
    .filter((m) => m && m.active !== false)
    .sort((a, b) => {
      if (isStep && stage) {
        const aTeamMatch = a.team === stage.team ? 0 : 1;
        const bTeamMatch = b.team === stage.team ? 0 : 1;
        if (aTeamMatch !== bTeamMatch) return aTeamMatch - bTeamMatch;
      }
      return (a.name || "").localeCompare(b.name || "");
    });

  const toggleMember = (mid) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(mid)) next.delete(mid);
      else next.add(mid);
      return next;
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSave([...selected]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[540px] bg-white rounded-[24px] shadow-2xl border border-[#eae8e0] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        <div className="p-6 border-b border-[#eae8e0]">
          <span className="font-mono text-[11px] font-bold tracking-wider text-[#76746d] uppercase block mb-1">
            {isStep
              ? `STEP ${stageIdx + 1} OF ${STAGES.length} · STEP TEAM`
              : `${order.orderNo || "PROJECT"} · PROJECT TEAM`}
          </span>
          <h2 className="text-[20px] font-bold text-[#151515] leading-tight">
            {isStep ? stage?.t || "Step team" : "Project team"}
          </h2>
          <p className="text-[13px] text-[#76746d] mt-1.5 leading-relaxed">
            {isStep
              ? "Choose who works on this step. They are also added to the project team, so they can see the project and its tasks."
              : "People on the team see this project, even without “See all projects”, and can be given its tasks."}
          </p>
        </div>

        <form onSubmit={handleSave}>
          <div className="p-6 max-h-[380px] overflow-y-auto">
            {memberList.length === 0 ? (
              <p className="text-[13px] text-[#76746d] italic">No active team members found.</p>
            ) : (
              <div>
                <div className="flex flex-wrap gap-2.5">
                  {memberList.map((m) => {
                    const isSelected = selected.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMember(m.id)}
                        className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border text-[13px] font-medium transition-all ${
                          isSelected
                            ? "bg-[#151515] text-white border-[#151515] shadow-sm"
                            : "bg-[#f4f3ef] text-[#151515] border-transparent hover:border-[#dedcd4]"
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded-full text-white text-[10px] font-bold grid place-items-center flex-none"
                          style={{ background: hue(m.id) }}
                        >
                          {initials(m.name)}
                        </span>
                        <span>{m.name}</span>
                        {m.team && (
                          <span
                            className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                              isSelected ? "bg-white/20 text-white" : "text-[#76746d]"
                            }`}
                          >
                            {m.team}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {isStep && stage && (
                  <p className="text-[12px] text-[#76746d] mt-4">
                    <b>{stage.team}</b> department is listed first.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-[#fcfbf9] border-t border-[#eae8e0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[#dedcd4] bg-white text-[#151515] text-[13.5px] font-semibold hover:bg-[#f4f3ef] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#151515] text-white text-[13.5px] font-semibold hover:bg-black transition shadow-sm"
            >
              Save {isStep ? "step team" : "team"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
