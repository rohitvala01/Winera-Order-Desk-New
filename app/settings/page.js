"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import { SettingsSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";

const MemberModal = dynamic(() => import("@/components/modals/MemberModal"), { ssr: false });
const ConfirmModal = dynamic(() => import("@/components/modals/ConfirmModal"), { ssr: false });
const TncModal = dynamic(() => import("@/components/modals/TncModal").then((m) => m.TncModal), { ssr: false });
const CompanyModal = dynamic(() => import("@/components/modals/TncModal").then((m) => m.CompanyModal), { ssr: false });
const DefaultPlanModal = dynamic(() => import("@/components/modals/TncModal").then((m) => m.DefaultPlanModal), { ssr: false });
import { STAGES, ROLES, PRODUCTS, PL } from "@/lib/constants";
import { initials, hue, pad, dayz, ago } from "@/lib/helpers";
import { useAuth, getFirstAllowedRoute, saveStoredUser } from "@/lib/auth";
import "@/styles/settings.css";
import "@/styles/modals.css";

const TAB_LABELS = {
  dashboard: "Dashboard",
  projects: "Projects",
  calendar: "Calendar",
  performance: "Performance",
  export: "Export",
  settings: "Settings",
};

function SettingsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const auth = useAuth();
  const [subTab, setSubTab] = useState("users"); // "users" | "tnc" | "timeline" | "company"
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [members, setMembers] = useState({});

  // Modals
  const [memberModal, setMemberModal] = useState(null); // { mode, member }
  const [confirmDelete, setConfirmDelete] = useState(null); // member to delete
  const [confirmRestore, setConfirmRestore] = useState(null); // { filename, backup }
  const [tncModal, setTncModal] = useState(null); // { mode, section, index }
  const [companyModal, setCompanyModal] = useState(false);
  const [timelineModal, setTimelineModal] = useState(false);
  const [backupInfo, setBackupInfo] = useState({ liveCounts: null, snapshots: [] });
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };
  const isAdmin = auth.isAdmin;

  const loadData = useCallback(async () => {
    try {
      const [resC, resM] = await Promise.all([
        fetch("/api/config").then((r) => r.json()),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);
      setConfig(resC.config || resC || {});
      setMembers(resM || {});
    } catch {
      showToast("Error loading settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBackupInfo = useCallback(async () => {
    try {
      const res = await fetch("/api/backup");
      const data = await res.json();
      if (data.success) {
        setBackupInfo({
          liveCounts: data.liveCounts || {},
          snapshots: data.snapshots || [],
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (subTab === "backup" && isAdmin) {
      loadBackupInfo();
    }
  }, [subTab, isAdmin, loadBackupInfo]);

  useEffect(() => {
    if (auth.authReady && !isAdmin && (subTab === "users" || subTab === "backup")) {
      setSubTab("tnc");
    }
  }, [auth.authReady, isAdmin, subTab]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#setup-users" && isAdmin) setSubTab("users");
      else if (hash === "#setup-tnc") setSubTab("tnc");
      else if (hash === "#setup-timeline") setSubTab("timeline");
      else if (hash === "#setup-company") setSubTab("company");
      else if (hash === "#setup-backup" && isAdmin) setSubTab("backup");
    }
  }, [searchParams, isAdmin]);

  // Member CRUD
  const handleSaveMember = async (memberData) => {
    if (!isAdmin) {
      showToast("Only admins can manage users.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const isEdit = !!memberData.memberId;
      const url = isEdit ? `/api/members/${memberData.memberId}` : "/api/members";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(memberData),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save member.");
        return;
      }

      setMembers((prev) => ({
        ...prev,
        [data.memberId || data.id]: data,
      }));
      if (auth.loggedInUser && (data.memberId || data.id) === auth.loggedInUser.id) {
        saveStoredUser({ ...auth.loggedInUser, ...data, id: data.memberId || data.id });
      }
      setMemberModal(null);
      showToast(isEdit ? "User saved." : `${memberData.name} created.`);
    } catch {
      showToast("Failed to save member.");
    }
  };

  const handleDeleteMember = async (memberId) => {
    if (!isAdmin) return;
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      await fetch(`/api/members/${memberId}`, { method: "DELETE" });
      setMembers((prev) => {
        const copy = { ...prev };
        delete copy[memberId];
        return copy;
      });
      setMemberModal(null);
      showToast("User deleted.");
    } catch {
      showToast("Failed to remove user.");
    }
  };

  // T&C CRUD
  const handleSaveTnc = async (sectionData) => {
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    const list = [...(config?.tnc || [])];
    if (tncModal?.mode === "edit" && tncModal.index != null) {
      list[tncModal.index] = sectionData;
    } else {
      list.push(sectionData);
    }

    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tnc: list }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setTncModal(null);
        showToast("T&C saved.");
      }
    } catch {
      showToast("Failed to save T&C section.");
    }
  };

  const handleDeleteTnc = async (index) => {
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    const list = (config?.tnc || []).filter((_, i) => i !== index);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tnc: list }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        showToast("T&C section deleted.");
      }
    } catch {
      showToast("Failed to delete section.");
    }
  };

  // Company Details
  const handleSaveCompany = async (companyData) => {
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company: companyData }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setCompanyModal(false);
        showToast("Company details saved.");
      }
    } catch {
      showToast("Failed to update company details.");
    }
  };

  // Default Timeline Plan
  const handleSaveDefaultPlan = async (planDays) => {
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planDays }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setTimelineModal(false);
        showToast("Default timeline saved.");
      }
    } catch {
      showToast("Failed to update default timeline.");
    }
  };

  const handlePreviewAs = (member) => {
    auth.startPreview(member);
    showToast(`Previewing as ${member.name}.`);
    router.push(getFirstAllowedRoute(member));
  };

  // Manual Full Backup
  const handleCreateBackup = async () => {
    if (!isAdmin) return;
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    setBackingUp(true);
    try {
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ createdBy: currentUser.name }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Failed to create backup.");
        return;
      }

      // Download JSON file to local machine
      const blob = new Blob([JSON.stringify(data.backup, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast(`Backup saved: ${data.filename}`);
      loadBackupInfo();
    } catch {
      showToast("Failed to create backup.");
    } finally {
      setBackingUp(false);
    }
  };

  // Restore from Backup
  const handleRestoreFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !parsed.data || !Array.isArray(parsed.data.orders)) {
        showToast("Invalid backup file format.");
        return;
      }
      setConfirmRestore({ filename: file.name, backup: parsed });
    } catch {
      showToast("Could not read JSON backup file.");
    }
  };

  const handleConfirmRestore = async () => {
    if (!confirmRestore || !isAdmin) return;
    if (auth.isPreview) {
      showToast("Exit preview to restore data.");
      return;
    }
    setRestoring(true);
    try {
      const res = await fetch("/api/backup", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          confirmRestore.backup
            ? { backup: confirmRestore.backup }
            : { filename: confirmRestore.filename }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.error || "Restore failed.");
        return;
      }
      setConfirmRestore(null);
      showToast("Platform data restored successfully from backup.");
      loadData();
      loadBackupInfo();
    } catch {
      showToast("Failed to restore backup.");
    } finally {
      setRestoring(false);
    }
  };

  const memberList = useMemo(() => {
    return Object.values(members).sort(
      (a, b) =>
        (b.main ? 1 : 0) - (a.main ? 1 : 0) ||
        (a.active === false ? 1 : 0) - (b.active === false ? 1 : 0) ||
        String(a.name || "").localeCompare(String(b.name || ""))
    );
  }, [members]);

  const filteredMemberList = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return memberList;
    return memberList.filter((m) => {
      const r = ROLES[m.role] || ROLES.custom;
      const hay = [m.name, m.login, m.team, r.l || m.role, m.phone, m.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [memberList, userSearch]);

  const withLoginCount = useMemo(() => {
    return memberList.filter((m) => !!m.login).length;
  }, [memberList]);

  const activeCount = useMemo(() => {
    return memberList.filter((m) => m.active !== false).length;
  }, [memberList]);

  const planDays = config?.planDays || [2, 2, 3, 30, 30, 5, 2, 2, 25, 5];
  const totalDays = planDays.reduce((a, b) => a + Number(b || 0), 0);
  const co = config?.company || {};

  if (loading) {
    return (
      <Shell auth={auth} requiredTab="settings" currentUser={currentUser}>
        <SettingsSkeleton />
      </Shell>
    );
  }

  return (
    <Shell auth={auth} requiredTab="settings" currentUser={currentUser}>
      {toast.visible && <Toast message={toast.message} onClose={() => setToast({ visible: false })} />}

      {/* Page Header */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Setup</span>
          <h1>Settings</h1>
          <div className="frow">
            <div className="settings-tabs-scroll">
              {isAdmin && (
              <button
                type="button"
                className={`btn ${subTab === "users" ? "on" : ""}`}
                onClick={() => {
                  setSubTab("users");
                  if (typeof window !== "undefined") window.location.hash = "#setup-users";
                }}
              >
                Users &amp; roles
              </button>
            )}
            <button
              type="button"
              className={`btn ${subTab === "tnc" ? "on" : ""}`}
              onClick={() => {
                setSubTab("tnc");
                if (typeof window !== "undefined") window.location.hash = "#setup-tnc";
              }}
            >
              T&amp;C library
            </button>
            <button
              type="button"
              className={`btn ${subTab === "timeline" ? "on" : ""}`}
              onClick={() => {
                setSubTab("timeline");
                if (typeof window !== "undefined") window.location.hash = "#setup-timeline";
              }}
            >
              Default timeline
            </button>
            <button
              type="button"
              className={`btn ${subTab === "company" ? "on" : ""}`}
              onClick={() => {
                setSubTab("company");
                if (typeof window !== "undefined") window.location.hash = "#setup-company";
              }}
            >
              Company
            </button>
              {isAdmin && (
                <button
                  type="button"
                  className={`btn ${subTab === "backup" ? "on" : ""}`}
                  onClick={() => {
                    setSubTab("backup");
                    if (typeof window !== "undefined") window.location.hash = "#setup-backup";
                  }}
                >
                  Backup
                </button>
              )}
            </div>

            <span className="vr"></span>

            {subTab === "users" && isAdmin && (
              <button
                type="button"
                className="btn dark"
                onClick={() => setMemberModal({ mode: "new" })}
              >
                <Icon name="plus" size={16} /> New user
              </button>
            )}
            {subTab === "tnc" && (
              <button
                type="button"
                className="btn dark"
                onClick={() => setTncModal({ mode: "new" })}
              >
                <Icon name="plus" size={16} /> Add section
              </button>
            )}
            {subTab === "timeline" && (
              <button
                type="button"
                className="btn dark"
                onClick={() => setTimelineModal(true)}
              >
                Edit default timeline
              </button>
            )}
            {subTab === "company" && (
              <button
                type="button"
                className="btn dark"
                onClick={() => setCompanyModal(true)}
              >
                Edit company details
              </button>
            )}
            {subTab === "backup" && isAdmin && (
              <button
                type="button"
                className="btn dark"
                disabled={backingUp}
                onClick={handleCreateBackup}
              >
                <Icon name="download" size={16} />{" "}
                {backingUp ? "Creating backup..." : "Download backup"}
              </button>
            )}
          </div>
        </div>

        {subTab === "users" && (
          <div className="stats">
            <div className="stat">
              <span>Users</span>
              <b>{memberList.length}</b>
            </div>
            <div className="stat">
              <span>Active</span>
              <b>{activeCount}</b>
            </div>
            <div className={`stat ${withLoginCount < memberList.length ? "warn" : ""}`}>
              <span>With login</span>
              <b>{withLoginCount}</b>
            </div>
          </div>
        )}
      </div>

      {/* Subtab 1: Users & roles (List View) */}
      {subTab === "users" && isAdmin && (
        <>
          <div className="ulist-card">
            <div className="ulist-bar">
              <label className="ulist-search">
                <Icon name="search" size={15} />
                <input
                  type="search"
                  placeholder="Search by name, login ID, role or team..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  aria-label="Search users"
                />
              </label>
              <span className="hint" style={{ margin: 0 }}>
                Showing <b>{filteredMemberList.length}</b> of {memberList.length} team member{memberList.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="ulist-table-wrap">
              <table className="ulist-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role &amp; department</th>
                    <th>Login &amp; status</th>
                    <th>Access &amp; steps</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMemberList.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", padding: "32px 20px", color: "var(--muted)" }}>
                        No users match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredMemberList.map((m) => {
                      const r = ROLES[m.role] || ROLES.custom;
                      const tone = m.active === false ? "grey" : r.tone || "grey";
                      const isMain = !!m.main || m.id === "m0" || m.memberId === "m0";
                      const self =
                        currentUser.id === (m.id || m.memberId) ||
                        (currentUser.name && currentUser.name.includes(m.name));
                      const userTabs = Object.keys(m.tabs || {})
                        .filter((k) => m.tabs[k])
                        .map((k) => TAB_LABELS[k] || k);
                      const permsCount = Object.values(m.perms || {}).filter(Boolean).length;
                      const signedSteps = STAGES.map((g, i) => ((m.steps || {})[g.k] ? i + 1 : 0)).filter(Boolean);
                      const stepsStr =
                        signedSteps.length === STAGES.length
                          ? "Signs all steps"
                          : signedSteps.length
                          ? `Signs step ${signedSteps.join(", ")}`
                          : "No signing steps";
                      const contact = [m.phone, m.email].filter(Boolean).join(" · ");

  return (
                        <tr
                          key={m.id || m.memberId}
                          className={m.active === false ? "is-off" : ""}
                        >
                          {/* 1. User */}
                          <td>
                            <div className="u-user-cell">
                              <span
                                className="u-avatar"
                                style={{
                                  background: hue(m.id || m.memberId || m.name),
                                }}
                              >
                                {initials(m.name)}
                              </span>
                              <div>
                                <div className="u-name-row">
                                  <span className="u-name">{m.name}</span>
                                  {m.main && <span className="u-badge-dark">Main admin</span>}
                                  {!m.main && (m.perms || {}).admin && (
                                    <span className="u-badge-dark">Admin</span>
                                  )}
                                  {self && <span className="u-badge-you">You</span>}
                                </div>
                                {contact && <div className="u-sub">{contact}</div>}
                              </div>
                            </div>
                          </td>

                          {/* 2. Role & Department */}
                          <td>
                            <span className={`u-role-pill t-${tone}`}>
                              {r.l || m.role}
                            </span>
                            {m.team && m.team !== (r.l || m.role) && (
                              <div className="u-sub" style={{ paddingLeft: 4, marginTop: 4 }}>
                                {m.team}
                              </div>
                            )}
                          </td>

                          {/* 3. Login & Status */}
                          <td>
                            <div className="u-login-box">
                              {m.login ? (
                                <div className="u-login-id">
                                  <span className="ok-t">
                                    <Icon name="key" size={13} />
                                  </span>
                                  <code>{m.login}</code>
                                </div>
                              ) : (
                                <div className="u-login-id" style={{ color: "#b45309" }}>
                                  <Icon name="key" size={13} />
                                  <span>No login set</span>
                                </div>
                              )}
                              <div className="u-status-pill">
                                <span
                                  className={`u-status-dot ${m.active === false ? "off" : "on"}`}
                                />
                                <span>
                                  {m.active === false ? "Inactive" : "Active"} ·{" "}
                                  {m.lastLogin ? `last login ${ago(m.lastLogin)}` : "not logged in yet"}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* 4. Access & Steps */}
                          <td>
                            <div className="u-access-cell">
                              {(m.perms || {}).admin ? (
                                <>
                                  <div className="u-tab-chips">
                                    <span className="u-tab-chip all">All tabs &amp; full access</span>
                                  </div>
                                  <div className="u-perm-meta">All permissions · Signs all 10 steps</div>
                                </>
                              ) : (
                                <>
                                  <div className="u-tab-chips">
                                    {userTabs.length > 0 ? (
                                      userTabs.map((tLabel) => (
                                        <span key={tLabel} className="u-tab-chip">
                                          {tLabel}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="u-tab-chip">No tabs</span>
                                    )}
                                  </div>
                                  <div className="u-perm-meta">
                                    {permsCount} permission{permsCount === 1 ? "" : "s"} · {stepsStr}
                                  </div>
                                </>
                              )}
                            </div>
                          </td>

                          {/* 5. Actions: Edit, View, Delete */}
                          <td>
                            <div className="u-actions">
                              {(!isMain || auth.isMain) && (
                                <button
                                  type="button"
                                  className="u-act-btn"
                                  title={`Edit ${m.name}`}
                                  onClick={() => setMemberModal({ mode: "edit", member: m })}
                                >
                                  <Icon name="edit" size={13} />
                                  <span>Edit</span>
                                </button>
                              )}
                              {!self && (
                                <button
                                  type="button"
                                  className="u-act-btn view"
                                  title={`Preview as ${m.name}`}
                                  onClick={() => handlePreviewAs(m)}
                                >
                                  <Icon name="eye" size={14} />
                                  <span>View</span>
                                </button>
                              )}
                              {!self && !isMain && (
                                <button
                                  type="button"
                                  className="u-act-btn del"
                                  title={`Delete ${m.name}`}
                                  onClick={() => setConfirmDelete(m)}
                                >
                                  <Icon name="trash" size={13} />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="tgrid" style={{ marginTop: "18px" }}>
            <section className="card">
              <h4>How a team member gets in</h4>
              <ol className="steps3">
                <li>
                  <span>
                    Click <b>+ New user</b> above to create their account with a personal Login ID, password, role, and permissions.
                  </span>
                </li>
                <li>
                  <span>
                    Tick the exact <b>tabs, actions, and signing steps</b> they are allowed to access.
                  </span>
                </li>
                <li>
                  <span>
                    Share their Login ID and password. They sign in at <b>/login</b>, and can update their password anytime via <b>Password</b> on the left.
                  </span>
                </li>
              </ol>
            </section>

            <section className="card">
              <h4>Good to know</h4>
              <p className="hint" style={{ fontSize: "13px" }}>
                Users and settings save to the database. Passwords are encrypted: nobody can read them, you can only set a new one. Use <b>Preview as</b> to check what someone will see. Logins and permissions control the screens, so give access only to people you trust.
              </p>
            </section>
          </div>

          <section
            className="card"
            style={{
              marginTop: "16px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "14px",
            }}
          >
            <div>
              <h4 style={{ marginBottom: "4px" }}>Platform backup</h4>
              <p className="hint" style={{ margin: 0, fontSize: "13px" }}>
                Manually download a complete local backup (<code>.json</code>) of all projects, tasks, users, logs, and settings so no data is lost if the server crashes.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSubTab("backup");
                  if (typeof window !== "undefined") window.location.hash = "#setup-backup";
                }}
              >
                Backup &amp; restore
              </button>
              <button
                type="button"
                className="btn dark"
                disabled={backingUp}
                onClick={handleCreateBackup}
              >
                <Icon name="download" size={16} />
                {backingUp ? "Creating backup..." : "Download Backup"}
              </button>
            </div>
          </section>
        </>
      )}

      {/* Subtab 2: T&C Library */}
      {subTab === "tnc" && (
        <>
          <p className="hint" style={{ margin: "-8px 0 14px" }}>
            When a project is created, the matching sections are copied into it, so later edits here do not change confirmed projects.
          </p>

          {!(config?.tnc || []).length ? (
            <div className="card" style={{ padding: "32px", textAlign: "center" }}>
              <h3>No T&amp;C sections yet</h3>
              <p className="hint">Add your first section to the library.</p>
              <button
                type="button"
                className="btn dark"
                style={{ marginTop: "12px" }}
                onClick={() => setTncModal({ mode: "new" })}
              >
                <Icon name="plus" size={16} /> Add section
              </button>
            </div>
          ) : (
            (config?.tnc || []).map((sec, i) => {
              const applies =
                (sec.products || []).indexOf("*") >= 0
                  ? "All projects"
                  : (sec.products || []).map((p) => PL[p] || p).join(", ") || "Add manually";

  return (
                <article key={sec.key || i} className="tsec">
                  <header>
                    <div>
                      <h3>{sec.title}</h3>
                      <div className="pchips">
                        <span className="pc">Applies to: {applies}</span>
                      </div>
                    </div>
                    <div className="sact" style={{ margin: 0 }}>
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => setTncModal({ mode: "edit", section: sec, index: i })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn sm danger"
                        onClick={() => {
                          if (confirm(`Delete "${sec.title}" from the library?`)) {
                            handleDeleteTnc(i);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </header>
                  <ol>
                    {String(sec.text || "")
                      .split("\n")
                      .filter((x) => x.trim())
                      .map((x, idx) => (
                        <li key={idx}>{x}</li>
                      ))}
                  </ol>
                </article>
              );
            })
          )}
        </>
      )}

      {/* Subtab 3: Default timeline */}
      {subTab === "timeline" && (
        <div className="tgrid">
          <section className="card">
            <h4>Default days per step</h4>
            <ol className="dlist">
              {STAGES.map((g, i) => (
                <li key={g.k}>
                  <span>
                    <span className="ono">{pad(i + 1, 2)}</span>
                    {g.t} <span className="muted" style={{ color: "#6f6e69" }}>· {g.team}</span>
                  </span>
                  <b>{dayz(planDays[i] || 0)}</b>
                </li>
              ))}
            </ol>
            <p className="hint" style={{ marginTop: "10px" }}>
              Total {totalDays} days.
            </p>
          </section>

          <section className="card">
            <h4>How it works</h4>
            <p className="hint" style={{ fontSize: "13px" }}>
              New projects start with these days, and the creator can change them for that project. Each step counts from the day the previous step was done. When someone signs a step, they confirm the days for the next step, so its due date is always set. Only the admin can change the default.
            </p>
          </section>
        </div>
      )}

      {/* Subtab 4: Company */}
      {subTab === "company" && (
        <div className="tgrid">
          <section className="card">
            <h4>Company details</h4>
            <dl className="info">
              <dt>Name</dt>
              <dd>{co.name || "—"}</dd>
              <dt>Address</dt>
              <dd>{co.address || "—"}</dd>
              <dt>Phone</dt>
              <dd>{co.phone || "—"}</dd>
              <dt>Website</dt>
              <dd>{co.web || "—"}</dd>
              <dt>Signatory</dt>
              <dd>{co.signatory || "—"}</dd>
            </dl>
            <p className="hint" style={{ marginTop: "10px" }}>
              Printed at the top of every order file.
            </p>
          </section>

          <section className="card">
            <h4>Last change</h4>
            <p className="hint">
              {config?.updatedAt ? `${ago(config.updatedAt)} by ${config.updatedBy || "admin"}` : "Not changed yet"}
            </p>
          </section>
        </div>
      )}

      {/* Subtab 5: Backup & Restore */}
      {subTab === "backup" && isAdmin && (
        <div className="tgrid">
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Full Backup Card */}
            <section className="card" style={{ marginBottom: 0 }}>
              <h4>Full platform backup</h4>
              <p className="hint" style={{ fontSize: "13px", marginBottom: "14px" }}>
                Download a complete snapshot of all projects, tasks, users, login credentials, activity logs, T&amp;C library, timeline plan, and company details as a local <code>.json</code> file. A copy is also saved on the server inside <code>backups/</code>.
              </p>

              {backupInfo.liveCounts && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
                  {[
                    ["Projects", backupInfo.liveCounts.orders],
                    ["Tasks", backupInfo.liveCounts.tasks],
                    ["Users", backupInfo.liveCounts.members],
                    ["Credentials", backupInfo.liveCounts.creds],
                    ["Activity logs", backupInfo.liveCounts.logs],
                    ["Settings", backupInfo.liveCounts.configs],
                  ].map(([lbl, cnt]) => (
                    <div
                      key={lbl}
                      className="rounded-xl bg-[#faf9f6] border border-[#ebe9e0] px-3.5 py-2.5 flex items-center justify-between"
                    >
                      <span className="text-xs font-semibold text-[#6f6e69]">{lbl}</span>
                      <b className="font-mono text-sm font-bold text-[#151515]">{cnt ?? 0}</b>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className="btn dark"
                  disabled={backingUp}
                  onClick={handleCreateBackup}
                >
                  <Icon name="download" size={16} />
                  {backingUp ? "Creating backup..." : "Download Full Backup (.json)"}
                </button>
              </div>
            </section>

            {/* Saved Local Snapshots */}
            <section className="card" style={{ marginBottom: 0 }}>
              <h4>Saved local server backups ({backupInfo.snapshots.length})</h4>
              {backupInfo.snapshots.length === 0 ? (
                <p className="hint">
                  No local backups created yet. Click <b>Download Full Backup</b> to create your first snapshot.
                </p>
              ) : (
                <div className="divide-y divide-[#ebe9e0]">
                  {backupInfo.snapshots.map((snap) => (
                    <div
                      key={snap.filename}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <b className="font-mono text-xs font-bold text-[#151515] block truncate">
                          {snap.filename}
                        </b>
                        <small className="text-xs text-[#6f6e69] block mt-0.5">
                          {ago(snap.exportedAt)} · {Math.max(1, Math.round((snap.size || 0) / 1024))} KB ·{" "}
                          {snap.counts?.orders ?? 0} projects · {snap.counts?.tasks ?? 0} tasks ·{" "}
                          {snap.counts?.members ?? 0} users
                        </small>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`/api/backup?file=${encodeURIComponent(snap.filename)}`}
                          className="btn sm"
                        >
                          <Icon name="download" size={13} /> Download
                        </a>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => setConfirmRestore({ filename: snap.filename })}
                        >
                          Restore
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Side: Restore from Local File */}
          <section className="card">
            <h4>Restore from local file</h4>
            <p className="hint" style={{ fontSize: "13px", marginBottom: "14px" }}>
              If the database is reset or moved to a new server, upload any previously downloaded <code>winera-backup-*.json</code> file to restore all projects, users, passwords, tasks, and settings.
            </p>
            <label className="btn" style={{ cursor: "pointer", width: "100%" }}>
              <Icon name="upload" size={15} />
              <span>Choose backup file (.json)</span>
              <input
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleRestoreFileSelect}
              />
            </label>
            <p className="hint" style={{ marginTop: "12px", color: "#b45309" }}>
              Restoring replaces the current database contents with the snapshot from the backup file.
            </p>
          </section>
        </div>
      )}

      {/* Confirm Restore Modal */}
      {confirmRestore && (
        <ConfirmModal
          title="Restore from backup?"
          message={`Are you sure you want to restore all platform data from "${confirmRestore.filename}"? This will replace current projects, tasks, users, logs, and settings in MongoDB.`}
          okLabel={restoring ? "Restoring..." : "Yes, restore backup"}
          isDanger={true}
          onConfirm={handleConfirmRestore}
          onCancel={() => !restoring && setConfirmRestore(null)}
        />
      )}

      {/* Member Modal */}
      {memberModal && (
        <MemberModal
          member={memberModal.member}
          onSave={handleSaveMember}
          onDelete={handleDeleteMember}
          onClose={() => setMemberModal(null)}
        />
      )}

      {/* T&C Modal */}
      {tncModal && (
        <TncModal
          mode={tncModal.mode}
          section={tncModal.section}
          onSave={handleSaveTnc}
          onClose={() => setTncModal(null)}
        />
      )}

      {/* Company Modal */}
      {companyModal && (
        <CompanyModal
          company={co}
          onSave={handleSaveCompany}
          onClose={() => setCompanyModal(false)}
        />
      )}

      {/* Default Timeline Plan Modal */}
      {timelineModal && (
        <DefaultPlanModal
          planDays={planDays}
          onSave={handleSaveDefaultPlan}
          onClose={() => setTimelineModal(false)}
        />
      )}

      {/* Delete User Confirmation Modal */}
      {confirmDelete && (
        <ConfirmModal
          title={`Delete ${confirmDelete.name}?`}
          message={`Are you sure you want to delete ${confirmDelete.name} (${confirmDelete.login || confirmDelete.role})? This user will no longer be able to log in or be assigned to steps.`}
          okLabel="Delete user"
          isDanger={true}
          onConfirm={() => {
            handleDeleteMember(confirmDelete.memberId || confirmDelete.id);
            setConfirmDelete(null);
          }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </Shell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageContent />
    </Suspense>
  );
}
