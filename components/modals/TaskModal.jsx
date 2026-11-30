"use client";

import { useState } from "react";
import { STAGES } from "@/lib/constants";
import { today } from "@/lib/helpers";
import "@/styles/modals.css";

export default function TaskModal({
  task,
  projects = [],
  members = {},
  defaultProjectId = "",
  onSave,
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
    });
  };

  const memberList = Object.values(members);

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">{isNew ? "NEW TASK" : "EDIT TASK"}</span>
            <h2>{isNew ? "Create a task" : "Edit task"}</h2>
            <p>Assign work to team members with dates and project links.</p>
          </div>

          <div className="mb">
            <label className="f">
              Task title *
              <input
                type="text"
                required
                placeholder="e.g. Site measurement visit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <div className="g2">
              <label className="f">
                Date *
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              <label className="f">
                Time (optional)
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </label>
            </div>

            <div className="g2">
              <label className="f">
                Linked project
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  <option value="">None (general task)</option>
                  {projects.map((p) => (
                    <option key={p.id || p.orderId} value={p.id || p.orderId}>
                      {p.orderNo} · {p.client?.name || "Unnamed"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="f">
                Project step
                <select
                  value={stepKey}
                  onChange={(e) => setStepKey(e.target.value)}
                  disabled={!projectId}
                >
                  <option value="">Any step</option>
                  {STAGES.map((s, idx) => (
                    <option key={s.k} value={s.k}>
                      Step {idx + 1}: {s.s}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <label className="f" style={{ marginBottom: 6 }}>
                Assign to team members
              </label>
              <div className="tog">
                {memberList.map((m) => {
                  const isSel = assignees.has(m.id || m.memberId);
                  return (
                    <button
                      key={m.id || m.memberId}
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => toggleAssignee(m.id || m.memberId)}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="f">
              Notes
              <textarea
                rows={3}
                placeholder="Add extra details, instructions or checklist"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              {isNew ? "Add task" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
