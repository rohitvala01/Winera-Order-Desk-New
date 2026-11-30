"use client";

import { useState } from "react";
import { ROLES, TEAMS, STAGES, TAB_KEYS, PERM_KEYS } from "@/lib/constants";
import { presetOf } from "@/lib/helpers";
import "@/styles/modals.css";

export default function MemberModal({
  member,
  onSave,
  onDelete,
  onClose,
}) {
  const isNew = !member;
  const [name, setName] = useState(member?.name || "");
  const [login, setLogin] = useState(member?.login || "");
  const [role, setRole] = useState(member?.role || "viewer");
  const [team, setTeam] = useState(member?.team || "Sales");
  const [phone, setPhone] = useState(member?.phone || "");
  const [email, setEmail] = useState(member?.email || "");
  const [active, setActive] = useState(member?.active !== false);

  const [tabs, setTabs] = useState(() => ({
    dashboard: true,
    projects: true,
    calendar: true,
    performance: true,
    export: true,
    settings: false,
    ...(member?.tabs || presetOf(member?.role || "viewer").tabs),
  }));

  const [perms, setPerms] = useState(() => ({
    allProjects: false,
    createProject: false,
    editOrder: false,
    signSteps: false,
    reopenStep: false,
    editSigned: false,
    editPlan: false,
    addTasks: true,
    completeTasks: true,
    exportData: false,
    ...(member?.perms || presetOf(member?.role || "viewer").perms),
  }));

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    if (ROLES[newRole]) {
      setTeam(ROLES[newRole].team);
      const preset = presetOf(newRole);
      setTabs(preset.tabs || {});
      setPerms(preset.perms || {});
    }
  };

  const toggleTab = (k) => {
    setTabs((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const togglePerm = (k) => {
    setPerms((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Please enter the user's name.");
      return;
    }
    onSave({
      memberId: member?.memberId || member?.id,
      name: name.trim(),
      login: login.trim() || name.trim().toLowerCase().replace(/[^a-z0-9]/g, ""),
      role,
      team,
      phone: phone.trim(),
      email: email.trim(),
      active,
      tabs,
      perms,
    });
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal wide" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">{isNew ? "TEAM" : "USER"}</span>
            <h2>{isNew ? "Add team member" : "Edit team member"}</h2>
            <p>Set their role, team, and what they can view and edit.</p>
          </div>

          <div className="mb">
            <div className="g2">
              <label className="f">
                Full name *
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label className="f">
                Username / Login *
                <input
                  type="text"
                  required
                  placeholder="e.g. rsharma"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                />
              </label>
            </div>

            <div className="g2">
              <label className="f">
                Role
                <select
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                >
                  {Object.entries(ROLES).map(([k, r]) => (
                    <option key={k} value={k}>
                      {r.l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="f">
                Team
                <select
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  {TEAMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="g2">
              <label className="f">
                Phone
                <input
                  type="text"
                  placeholder="e.g. 98xxxxxx12"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>

              <label className="f">
                Email
                <input
                  type="email"
                  placeholder="e.g. user@winera.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </div>

            <div className="sec">
              <h3>Tab visibility</h3>
              <div className="tog">
                {Object.entries(TAB_KEYS).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={!!tabs[k]}
                    onClick={() => toggleTab(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="sec">
              <h3>Permissions</h3>
              <div className="cbx-grid">
                {Object.entries(PERM_KEYS).map(([k, label]) => (
                  <label key={k} className="cbx">
                    <input
                      type="checkbox"
                      checked={!!perms[k]}
                      onChange={() => togglePerm(k)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mf">
            {!isNew && !member?.main && onDelete && (
              <button
                type="button"
                className="btn bad lft"
                onClick={() => {
                  if (confirm(`Remove team member ${member.name}?`)) {
                    onDelete(member.memberId || member.id);
                  }
                }}
              >
                Delete member
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              {isNew ? "Add user" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
