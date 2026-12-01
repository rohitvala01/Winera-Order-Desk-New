"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";
import { today, hue, initials } from "@/lib/helpers";

export default function TaskModal({
  task,
  projects = [],
  members = {},
  defaultProjectId = "",
  readOnly = false,
  onSave,
  onDelete,
  onClose,
}) {
  const isNew = !task;
  const [title, setTitle] = useState(task?.title || "");
  const [date, setDate] = useState(task?.date || today());
  const [time, setTime] = useState(task?.time || "");
  const [projectId, setProjectId] = useState(task?.projectId || defaultProjectId || "");
  const [stepKey, setStepKey] = useState(task?.stepKey || task?.step || "");
  const [assignees, setAssignees] = useState(() => new Set(task?.assignees || []));
  const [note, setNote] = useState(task?.note || "");
  const [done, setDone] = useState(!!task?.done);

  const toggleAssignee = (mid) => {
    const next = new Set(assignees);
    if (next.has(mid)) next.delete(mid);
    else next.add(mid);
    setAssignees(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Enter a task title.");
      return;
    }
    onSave({
      taskId: task?.taskId || task?.id,
      title: title.trim(),
      date,
      time: time.trim(),
      projectId: projectId || "",
      stepKey: stepKey || "",
      assignees: Array.from(assignees),
      note: note.trim(),
      done,
    });
  };

  const memberList = Array.isArray(members) ? members : Object.values(members || {});
  const activeMembers = memberList.filter((m) => m && m.active !== false);

  return (
    <div
      className="fixed inset-0 bg-[#141412]/40 backdrop-blur-[2px] flex justify-center items-start p-4 sm:p-[5vh_16px] overflow-y-auto z-50 animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-[26px] w-full max-w-[620px] shadow-[0_30px_80px_rgba(0,0,0,0.22)] my-auto relative overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Header */}
          <div className="p-[22px_26px_12px]">
            <div className="font-mono text-[11.5px] font-medium uppercase tracking-wider text-[#6f6e69] mb-1.5">
              {isNew ? "NEW TASK" : task?.done ? "TASK · COMPLETED" : "EDIT TASK"}
            </div>
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#151515] m-0 mb-1">
              {isNew ? "Add task" : task?.title || "Edit task"}
            </h2>
            <p className="text-[13.5px] text-[#6f6e69] m-0">
              Tasks show on the calendar on their day, and on the project page.
            </p>
          </div>

          {/* Body */}
          <div className="px-[26px] py-[14px] flex flex-col gap-4 max-h-[calc(85vh-150px)] overflow-y-auto">
            <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
              <span>Task title *</span>
              <input
                type="text"
                required
                placeholder="For example: Site measurement visit"
                className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Date *</span>
                <input
                  type="date"
                  required
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Time (optional)</span>
                <input
                  type="time"
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Project</span>
                <select
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  <option value="">No project (additional task)</option>
                  {projects.map((p) => (
                    <option key={p.id || p.orderId} value={p.id || p.orderId}>
                      {p.orderNo} · {p.client?.name || "Unnamed"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Project step</span>
                <select
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all disabled:opacity-50"
                  value={stepKey}
                  onChange={(e) => setStepKey(e.target.value)}
                  disabled={!projectId}
                >
                  <option value="">No specific step</option>
                  {STAGES.map((s, idx) => (
                    <option key={s.k} value={s.k}>
                      Step {idx + 1}: {s.s}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <div className="text-[12.5px] font-bold text-[#6f6e69] mb-1.5">
                Assign to team members
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeMembers.map((m) => {
                  const isSel = assignees.has(m.id || m.memberId);
                  return (
                    <button
                      key={m.id || m.memberId}
                      type="button"
                      aria-pressed={isSel}
                      className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-all inline-flex items-center gap-2 ${
                        isSel
                          ? "bg-[#151515] text-white border-[#151515]"
                          : "bg-white text-[#151515] border-[#e5e4de] hover:border-[#151515]"
                      }`}
                      onClick={() => toggleAssignee(m.id || m.memberId)}
                    >
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0 border border-white"
                        style={{ backgroundColor: hue(m.id || m.memberId) }}
                      >
                        {initials(m.name)}
                      </span>
                      <span>{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
              <span>Notes</span>
              <textarea
                rows={3}
                placeholder="Add extra details, instructions or checklist"
                className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all resize-y"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>

            {!isNew && (
              <label className="flex items-center gap-2.5 text-[13.5px] font-semibold text-[#151515] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-[#151515] rounded"
                  checked={done}
                  onChange={(e) => setDone(e.target.checked)}
                />
                <span>Mark task as completed</span>
              </label>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end items-center gap-2.5 p-[14px_26px] border-t border-[#ebe9e0] sticky bottom-0 bg-white rounded-b-[26px]">
            {!readOnly && !isNew && onDelete && (
              <button
                type="button"
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#e0453f] hover:bg-[#ffeef2] transition-colors mr-auto"
                onClick={() => {
                  if (confirm("Delete this task?")) {
                    onDelete(task?.taskId || task?.id);
                  }
                }}
              >
                Delete task
              </button>
            )}
            <button
              type="button"
              className="px-5 py-2.5 rounded-full border border-[#e5e4de] bg-white text-[13.5px] font-semibold text-[#151515] hover:bg-[#f4f3ef] transition-colors"
              onClick={onClose}
            >
              {readOnly ? "Close" : "Cancel"}
            </button>
            {!readOnly && (
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#151515] text-white text-[13.5px] font-semibold hover:bg-black transition-colors"
              >
                {isNew ? "Add task" : "Save changes"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
