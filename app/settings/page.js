"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import MemberModal from "@/components/modals/MemberModal";
import ConfirmModal from "@/components/modals/ConfirmModal";
import { TncModal, CompanyModal, DefaultPlanModal } from "@/components/modals/TncModal";
import Toast from "@/components/Toast";
import { STAGES, ROLES, PRODUCTS, PL } from "@/lib/constants";
import { initials, hue, pad, dayz, ago } from "@/lib/helpers";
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
  const [subTab, setSubTab] = useState("users"); // "users" | "tnc" | "timeline" | "company"
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [members, setMembers] = useState({});

  // Modals
  const [memberModal, setMemberModal] = useState(null); // { mode, member }
  const [confirmDelete, setConfirmDelete] = useState(null); // member to delete
  const [tncModal, setTncModal] = useState(null); // { mode, section, index }
  const [companyModal, setCompanyModal] = useState(false);
  const [timelineModal, setTimelineModal] = useState(false);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "m0", name: "You (Main admin)", role: "Main admin" };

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

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      if (hash === "#setup-users") setSubTab("users");
      else if (hash === "#setup-tnc") setSubTab("tnc");
      else if (hash === "#setup-timeline") setSubTab("timeline");
      else if (hash === "#setup-company") setSubTab("company");
    }
  }, [searchParams]);

  // Member CRUD
  const handleSaveMember = async (memberData) => {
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

      setMembers((prev) => ({
        ...prev,
        [data.memberId || data.id]: data,
      }));
      setMemberModal(null);
      showToast(isEdit ? "User saved." : `${memberData.name} created.`);
    } catch {
      showToast("Failed to save member.");
    }
  };

  const handleDeleteMember = async (memberId) => {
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
    showToast(`Previewing as ${member.name}.`);
    router.push("/projects");
  };

  const memberList = useMemo(() => {
    return Object.values(members).sort(
      (a, b) =>
        (b.main ? 1 : 0) - (a.main ? 1 : 0) ||
        (a.active === false ? 1 : 0) - (b.active === false ? 1 : 0) ||
        String(a.name || "").localeCompare(String(b.name || ""))
    );
  }, [members]);

  const withLoginCount = useMemo(() => {
    return memberList.filter((m) => !!m.login).length;
  }, [memberList]);

  const activeCount = useMemo(() => {
    return memberList.filter((m) => m.active !== false).length;
  }, [memberList]);

  const planDays = config?.planDays || [2, 2, 3, 30, 30, 5, 2, 2, 25, 5];
  const totalDays = planDays.reduce((a, b) => a + Number(b || 0), 0);
  const co = config?.company || {};

  return (
    <Shell currentUser={currentUser}>
      {toast.visible && <Toast message={toast.message} onClose={() => setToast({ visible: false })} />}

      {/* Page Header */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Setup</span>
          <h1>Settings</h1>
          <div className="frow">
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

            <span className="vr"></span>

            {subTab === "users" && (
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

      {/* Subtab 1: Users & roles */}
      {subTab === "users" && (
        <>
          <div className="ugrid">
            {memberList.map((m) => {
              const r = ROLES[m.role] || ROLES.custom;
              const tone = m.active === false ? "grey" : r.tone || "grey";
              const self = currentUser.id === m.id || currentUser.name.includes(m.name);
              const userTabs = Object.keys(m.tabs || {})
                .filter((k) => m.tabs[k])
                .map((k) => TAB_LABELS[k] || k);
              const permsCount = Object.values(m.perms || {}).filter(Boolean).length;
              const signedSteps = STAGES.map((g, i) => ((m.steps || {})[g.k] ? i + 1 : 0)).filter(Boolean);
              const stepsStr =
                signedSteps.length === STAGES.length
                  ? "signs all steps"
                  : signedSteps.length
                  ? `signs step ${signedSteps.join(", ")}`
                  : "signs no steps";

              return (
                <article
                  key={m.id || m.memberId}
                  className={`ucard t-${tone} ${m.active === false ? "off" : ""}`}
                >
                  <div className="uc-top">
                    <span
                      className="av"
                      style={{
                        background: `hsl(${hue(m.id || m.memberId || m.name)}, 65%, 45%)`,
                        color: "#fff",
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      {initials(m.name)}
                    </span>
                    <div>
                      <b>
                        {m.name}
                        {m.main ? " · main admin" : (m.perms || {}).admin ? " · admin" : ""}
                        {self ? " (you)" : ""}
                      </b>
                      <small>
                        {r.l || m.role}
                        {m.team ? ` · ${m.team}` : ""}
                        {m.active === false ? " · inactive" : ""}
                      </small>
                    </div>
                  </div>

                  {(m.phone || m.email) && (
                    <div className="uc-line">
                      {[m.phone, m.email].filter(Boolean).join(" · ")}
                    </div>
                  )}

                  <div className="uc-line">
                    {m.login ? (
                      <>
                        <span className="ok-t">
                          <Icon name="key" size={13} />
                        </span>
                        Login ID: <b className="mono">{m.login}</b> ·{" "}
                        {m.lastLogin ? `last login ${ago(m.lastLogin)}` : "not logged in yet"}
                      </>
                    ) : (
                      <>
                        <span className="warn-t">
                          <Icon name="key" size={13} />
                        </span>
                        No login yet: set a login ID and password
                      </>
                    )}
                  </div>

                  <div className="uc-line">
                    {(m.perms || {}).admin
                      ? "All tabs and actions"
                      : `${userTabs.length ? userTabs.join(", ") : "No tabs"} · ${permsCount} permission${
                          permsCount === 1 ? "" : "s"
                        } · ${stepsStr}`}
                  </div>

                  <div className="uc-act">
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() => setMemberModal({ mode: "edit", member: m })}
                    >
                      Edit
                    </button>
                    {!self && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => handlePreviewAs(m)}
                      >
                        <Icon name="eye" size={14} /> Preview as
                      </button>
                    )}
                    {!self && !isMain && (
                      <button
                        type="button"
                        className="btn sm btn-del"
                        title={`Delete user ${m.name}`}
                        onClick={() => setConfirmDelete(m)}
                      >
                        <Icon name="trash" size={13} /> Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="tgrid" style={{ marginTop: "18px" }}>
            <section className="card">
              <h4>How a team member gets in</h4>
              <ol className="steps3">
                <li>
                  <span>
                    Share this page with them as <b>Contributor</b>. The page opens only for accounts it is shared with.
                  </span>
                </li>
                <li>
                  <span>
                    Create their user here: login ID, password, role, and tick the tabs, permissions and steps they need.
                  </span>
                </li>
                <li>
                  <span>
                    Give them the login ID and password. They log in, and can change their password with the <b>Password</b> button on the left.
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
