"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { STAGES, TEAMS } from "@/lib/constants";
import "@/styles/modals.css";

const TABS = [
  ["dashboard", "Dashboard", "Overview, alerts, recent orders and today's tasks"],
  ["projects", "Projects", "Pipeline board and list, order files and project details"],
  ["calendar", "Calendar", "Day, week and month view of all tasks"],
  ["performance", "Performance", "On-time % and delays by step, team and person"],
  ["export", "Export", "Download projects, steps, tasks and logs to Excel"],
  ["settings", "Settings", "Manage users, T&C library, default timeline and company"],
];

const PERMS = [
  {
    g: "Projects & pipeline",
    items: [
      ["allProjects", "See all projects", "Off: only projects assigned to them or their department"],
      ["createProject", "Create new projects", ""],
      ["editProject", "Edit project details", "Client, site, items, promises"],
      ["deleteProject", "Delete projects", "Main admin only"],
    ],
  },
  {
    g: "Order actions",
    items: [
      ["editTimeline", "Edit project timeline & allowed days", ""],
      ["manageTeam", "Assign project and step teams", ""],
      ["reopen", "Reopen signed steps", ""],
      ["notes", "Add notes & log client updates", ""],
      ["download", "Download order file", ""],
    ],
  },
  {
    g: "Calendar & tasks",
    items: [
      ["allTasks", "See everyone's tasks", "Off: own tasks and their projects' tasks"],
      ["addTasks", "Add, edit & delete tasks", ""],
    ],
  },
  {
    g: "Admin",
    items: [
      ["admin", "Admin: manage users & settings", "Full access to every tab and action"],
    ],
  },
];

const TAB_KEYS = TABS.map((t) => t[0]);
const PERM_KEYS = PERMS.flatMap((g) => g.items.map((i) => i[0]));
const STEP_KEYS = STAGES.map((s) => s.k);

const ROLES = {
  admin: { l: "Admin", team: "Project", tone: "lav", tabs: TAB_KEYS, perms: PERM_KEYS, steps: STEP_KEYS },
  manager: {
    l: "Project manager",
    team: "Project",
    tone: "yel",
    tabs: TAB_KEYS,
    perms: ["allProjects", "createProject", "editProject", "editTimeline", "manageTeam", "reopen", "notes", "download", "allTasks", "addTasks"],
    steps: ["install", "handover"],
  },
  sales: {
    l: "Sales",
    team: "Sales",
    tone: "pink",
    tabs: ["dashboard", "projects", "calendar", "performance"],
    perms: ["createProject", "editProject", "manageTeam", "notes", "download", "addTasks"],
    steps: ["deal"],
  },
  accounts: {
    l: "Accounts",
    team: "Accounts",
    tone: "lav",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "notes", "download", "addTasks"],
    steps: ["pi"],
  },
  purchase: {
    l: "Purchase",
    team: "Purchase",
    tone: "lav",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "editTimeline", "notes", "addTasks"],
    steps: ["vendor", "mfg"],
  },
  logistics: {
    l: "Logistics",
    team: "Logistics",
    tone: "yel",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "notes", "addTasks"],
    steps: ["shipped", "warehouse", "dispatch"],
  },
  install: {
    l: "Installation",
    team: "Installation",
    tone: "white",
    tabs: ["projects", "calendar"],
    perms: ["notes", "addTasks"],
    steps: ["install"],
  },
  viewer: { l: "Viewer", team: "", tone: "grey", tabs: ["projects"], perms: ["allProjects"], steps: [] },
  custom: { l: "Custom", team: "", tone: "white", tabs: [], perms: [], steps: [] },
};

function presetOf(roleKey) {
  const r = ROLES[roleKey] || ROLES.custom;
  return {
    tabs: Object.fromEntries((r.tabs || []).map((k) => [k, true])),
    perms: Object.fromEntries((r.perms || []).map((k) => [k, true])),
    steps: Object.fromEntries((r.steps || []).map((k) => [k, true])),
  };
}

function genPw() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let pw = "";
  for (let i = 0; i < 8; i++) {
    pw += chars[Math.floor(Math.random() * chars.length)];
  }
  return pw;
}

export default function MemberModal({ member, onSave, onDelete, onClose }) {
  const isNew = !member;
  const isMain = !!member?.main;

  const [name, setName] = useState(member?.name || "");
  const [phone, setPhone] = useState(member?.phone || "");
  const [email, setEmail] = useState(member?.email || "");
  const [login, setLogin] = useState(member?.login || "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(member?.role || "sales");
  const [team, setTeam] = useState(member?.team || "Sales");
  const [active, setActive] = useState(member?.active !== false);

  const initialPreset = presetOf(member?.role || "sales");
  const [tabs, setTabs] = useState(() => member?.tabs || initialPreset.tabs);
  const [perms, setPerms] = useState(() => member?.perms || initialPreset.perms);
  const [steps, setSteps] = useState(() => member?.steps || initialPreset.steps);

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    if (newRole !== "custom" && ROLES[newRole]) {
      const p = presetOf(newRole);
      setTabs(p.tabs);
      setPerms(p.perms);
      setSteps(p.steps);
      if (ROLES[newRole].team) {
        setTeam(ROLES[newRole].team);
      }
    }
  };

  const handleAllSteps = () => {
    if (isMain) return;
    setSteps(Object.fromEntries(STAGES.map((g) => [g.k, true])));
    if (role !== "admin") setRole("custom");
  };

  const handleNoneSteps = () => {
    if (isMain) return;
    setSteps(Object.fromEntries(STAGES.map((g) => [g.k, false])));
    if (role !== "viewer") setRole("custom");
  };

  const [pwErr, setPwErr] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setPwErr("");
    if (!name.trim()) {
      setPwErr("Please enter the user's name.");
      return;
    }
    const cleanLogin = login.trim().toLowerCase();
    if (!cleanLogin || cleanLogin.length < 3) {
      setPwErr("Login ID must be at least 3 characters.");
      return;
    }
    const cleanPw = password.trim();
    if ((isNew || !member?.login) && !cleanPw) {
      setPwErr("Please set a password for this user (at least 4 characters).");
      return;
    }
    if (cleanPw && cleanPw.length < 4) {
      setPwErr("Password must be at least 4 characters.");
      return;
    }

    onSave({
      memberId: member?.memberId || member?.id,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      login: cleanLogin,
      password: cleanPw || undefined,
      role: isMain ? "admin" : role,
      team,
      active: isMain ? true : active,
      tabs: isMain ? Object.fromEntries(TAB_KEYS.map((k) => [k, true])) : tabs,
      perms: isMain ? Object.fromEntries(PERM_KEYS.map((k) => [k, true])) : perms,
      steps: isMain ? Object.fromEntries(STEP_KEYS.map((k) => [k, true])) : steps,
      main: isMain,
    });
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal wide" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="mh">
            <span className="mnum">
              {isNew ? "NEW USER" : isMain ? "MAIN ADMIN" : "EDIT USER"}
            </span>
            <h2>{isNew ? "Create user" : name || member?.name}</h2>
            <p>Pick a role to fill the boxes, then tick exactly what this person can see and do.</p>
          </div>

          <div className="mb">
            {/* 3-Column Profile Fields */}
            <div className="g3">
              <label className="f">
                Name *
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label className="f">
                Phone
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>

              <label className="f">
                Email
                <input
                  type="email"
                  placeholder="e.g. rahul@winera.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </div>

            {/* Login Credentials Box */}
            <div className="sec">
              <h3>Login</h3>
              <div className="g2">
                <label className="f">
                  Login ID *
                  <input
                    type="text"
                    required
                    autoCapitalize="none"
                    spellCheck="false"
                    placeholder="for example: rahul"
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                  />
                </label>

                <label className="f">
                  {member?.login ? "New password (leave blank to keep)" : "Password *"}
                  <input
                    type="text"
                    spellCheck="false"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </label>
              </div>

              <div className="crow" style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setPassword(genPw())}
                >
                  <Icon name="key" size={14} /> Generate password
                </button>
                <span className="hint" style={{ margin: 0 }}>
                  {member?.lastLogin ? `Has logged in before` : member?.login ? "Has not logged in yet" : "No login yet"}
                </span>
              </div>
              <p className="hint" style={{ marginTop: "6px" }}>
                Give the login ID and password to this person. Passwords are encrypted so you can always set a new one here.
              </p>
              {pwErr && (
                <p className="lerr" role="alert" style={{ marginTop: "6px" }}>
                  {pwErr}
                </p>
              )}
            </div>

            {/* Role & Department */}
            <div className="g2">
              <label className="f">
                Role
                <select
                  disabled={isMain}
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
                Department
                <select
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  <option value="">None</option>
                  {TEAMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Tabs They Can Open */}
            <div className="sec">
              <h3>Tabs they can open</h3>
              <div className="cbx-grid">
                {TABS.map(([k, label, desc]) => (
                  <label key={k} className="cbx">
                    <input
                      type="checkbox"
                      disabled={isMain}
                      checked={isMain || !!tabs[k]}
                      onChange={(e) => {
                        setTabs((prev) => ({ ...prev, [k]: e.target.checked }));
                        if (role !== "custom") setRole("custom");
                      }}
                    />
                    <span>
                      {label}
                      <small>{desc}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Permissions */}
            <div className="sec">
              <h3>Permissions</h3>
              {PERMS.map((g) => (
                <div key={g.g} style={{ marginTop: "10px" }}>
                  <div className="hint" style={{ fontWeight: 700, color: "#151515", marginBottom: "6px" }}>
                    {g.g}
                  </div>
                  <div className="cbx-grid">
                    {g.items.map(([k, label, hint]) => (
                      <label key={k} className="cbx">
                        <input
                          type="checkbox"
                          disabled={isMain}
                          checked={isMain || !!perms[k]}
                          onChange={(e) => {
                            setPerms((prev) => ({ ...prev, [k]: e.target.checked }));
                            if (role !== "custom") setRole("custom");
                          }}
                        />
                        <span>
                          {label}
                          {hint && <small>{hint}</small>}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Steps They Can Sign */}
            <div className="sec">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <h3 style={{ margin: 0 }}>Steps they can sign</h3>
                <span>
                  <button type="button" className="linkbtn" onClick={handleAllSteps} disabled={isMain}>
                    All
                  </button>{" "}
                  ·{" "}
                  <button type="button" className="linkbtn" onClick={handleNoneSteps} disabled={isMain}>
                    None
                  </button>
                </span>
              </div>
              <div className="cbx-grid">
                {STAGES.map((g, i) => (
                  <label key={g.k} className="cbx">
                    <input
                      type="checkbox"
                      disabled={isMain}
                      checked={isMain || !!steps[g.k]}
                      onChange={(e) => {
                        setSteps((prev) => ({ ...prev, [g.k]: e.target.checked }));
                        if (role !== "custom") setRole("custom");
                      }}
                    />
                    <span>
                      {i + 1} · {g.t}
                      <small>{g.team}</small>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Active Checkbox */}
            <div className="sec">
              <label className="chk" style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  disabled={isMain}
                  checked={isMain || active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                <span style={{ fontSize: "13.5px", fontWeight: 600, color: "#151515" }}>
                  Active: can log in
                </span>
              </label>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="mf">
            {!isNew && !isMain && onDelete && (
              <button
                type="button"
                className="btn danger lft"
                onClick={() => {
                  if (confirm(`Delete user ${name}? This cannot be undone.`)) {
                    onDelete(member.memberId || member.id);
                  }
                }}
              >
                Delete user
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              {isNew ? "Create user" : "Save user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
