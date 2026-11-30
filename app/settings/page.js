"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import MemberModal from "@/components/modals/MemberModal";
import { TncModal, CompanyModal, DefaultPlanModal } from "@/components/modals/TncModal";
import Toast from "@/components/Toast";
import { STAGES, ROLES } from "@/lib/constants";
import { initials, hue, roleLabel } from "@/lib/helpers";
import "@/styles/settings.css";
import "@/styles/modals.css";

function SettingsPageContent() {
  const searchParams = useSearchParams();
  const [subTab, setSubTab] = useState("users"); // "users" | "tnc" | "timeline" | "company"
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [members, setMembers] = useState({});

  // Modals
  const [memberModal, setMemberModal] = useState(null); // { mode, member }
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
      showToast(isEdit ? "Member details updated." : "Team member added.");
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
      showToast("Team member removed.");
    } catch {
      showToast("Failed to remove member.");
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
        showToast("T&C section saved.");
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
        showToast("Company details updated.");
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
        showToast("Default timeline updated.");
      }
    } catch {
      showToast("Failed to update default timeline.");
    }
  };

  const subTabs = [
    ["users", "Users & roles"],
    ["tnc", "T&C library"],
    ["timeline", "Default timeline"],
    ["company", "Company details"],
  ];

  const memberList = Object.values(members);
  const planDays = config?.planDays || [2, 2, 3, 30, 30, 5, 2, 2, 25, 5];
  const totalDays = planDays.reduce((a, b) => a + Number(b || 0), 0);

  return (
    <>
      <Shell currentUser={currentUser}>
        <div>
          {/* Header */}
          <div className="phead">
            <div className="ph-l">
              <span className="eyebrow">Administration</span>
              <h1>Settings &amp; Setup</h1>
              <div className="frow">
                {subTabs.map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`pill ${subTab === k ? "on" : ""}`}
                    onClick={() => {
                      setSubTab(k);
                      if (typeof window !== "undefined") {
                        window.location.hash = `#setup-${k}`;
                      }
                    }}
                  >
                    {label}
                  </button>
                ))}

                {subTab === "users" && (
                  <button
                    type="button"
                    className="btn dark"
                    style={{ marginLeft: "auto" }}
                    onClick={() => setMemberModal({ mode: "new" })}
                  >
                    <Icon name="plus" size={16} /> Add user
                  </button>
                )}
                {subTab === "tnc" && (
                  <button
                    type="button"
                    className="btn dark"
                    style={{ marginLeft: "auto" }}
                    onClick={() => setTncModal({ mode: "new" })}
                  >
                    <Icon name="plus" size={16} /> Add section
                  </button>
                )}
                {subTab === "timeline" && (
                  <button
                    type="button"
                    className="btn dark"
                    style={{ marginLeft: "auto" }}
                    onClick={() => setTimelineModal(true)}
                  >
                    <Icon name="clock" size={16} /> Edit default days
                  </button>
                )}
                {subTab === "company" && (
                  <button
                    type="button"
                    className="btn dark"
                    style={{ marginLeft: "auto" }}
                    onClick={() => setCompanyModal(true)}
                  >
                    <Icon name="doc" size={16} /> Edit details
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sub-tab 1: Users & Roles */}
          {subTab === "users" && (
            <div>
              <p className="hint" style={{ marginBottom: 16 }}>
                Every user has a role, team, and login. Admins can access all projects, sign any step, and configure settings.
              </p>
              <div className="ugrid">
                {memberList.map((m) => {
                  const roleObj = ROLES[m.role] || { l: m.role || "Viewer" };
                  return (
                    <div
                      key={m.id || m.memberId}
                      className={`ucard card ${m.active === false ? "off" : ""}`}
                      style={{ background: "#fff" }}
                    >
                      <div className="uc-top">
                        <span
                          className="av"
                          style={{
                            background: `hsl(${hue(m.id || m.memberId)}, 65%, 45%)`,
                            color: "#fff",
                            width: 38,
                            height: 38,
                            fontSize: 14,
                          }}
                        >
                          {initials(m.name)}
                        </span>
                        <div>
                          <b>{m.name}</b>
                          <small>@{m.login || "user"} · {m.team || "Sales"}</small>
                        </div>
                      </div>

                      <div className="uc-line">
                        <span className="chip sm">{roleObj.l}</span>
                        {m.main && <span className="chip ok sm">Main Admin</span>}
                        {m.phone && <span className="muted">📞 {m.phone}</span>}
                      </div>

                      <div className="uc-act">
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => setMemberModal({ mode: "edit", member: m })}
                        >
                          Edit permissions
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Sub-tab 2: T&C Library */}
          {subTab === "tnc" && (
            <div className="tgrid">
              <div>
                {(config?.tnc || []).map((sec, idx) => (
                  <section key={sec.key || idx} className="tsec card">
                    <header>
                      <div>
                        <h3>{sec.title}</h3>
                        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                          {(sec.products || []).map((p) => (
                            <span key={p} className="chip sm">
                              {p === "*" ? "All orders" : p}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => setTncModal({ mode: "edit", section: sec, index: idx })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn sm bad"
                          onClick={() => {
                            if (confirm(`Delete section "${sec.title}"?`)) {
                              handleDeleteTnc(idx);
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </header>
                    <ol>
                      {(sec.text || "")
                        .split("\n")
                        .filter(Boolean)
                        .map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                    </ol>
                  </section>
                ))}
              </div>

              {/* Side Info */}
              <aside className="card">
                <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
                  About T&amp;C Library
                </h4>
                <p className="hint" style={{ fontSize: 13, lineHeight: 1.5 }}>
                  Standard clauses for products. When an order is created, matching sections are automatically copied into the order file. Later edits here do not change orders already confirmed.
                </p>
              </aside>
            </div>
          )}

          {/* Sub-tab 3: Default Timeline */}
          {subTab === "timeline" && (
            <div className="card" style={{ maxWidth: 760 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                    10-Step Default Pipeline
                  </h3>
                  <p className="hint">
                    Total: {totalDays} days. New projects inherit this timeline.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setTimelineModal(true)}
                >
                  Edit timeline days
                </button>
              </div>

              <ul className="dlist">
                {STAGES.map((s, idx) => (
                  <li key={s.k}>
                    <span>
                      <b style={{ marginRight: 8 }}>{idx + 1}.</b>
                      {s.s}
                      <small style={{ display: "block", color: "var(--muted)", fontSize: 12 }}>
                        Owner: {s.team}
                      </small>
                    </span>
                    <b>{planDays[idx] || 0} days</b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Sub-tab 4: Company Details */}
          {subTab === "company" && (
            <div className="card" style={{ maxWidth: 640 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Company Details</h3>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => setCompanyModal(true)}
                >
                  Edit details
                </button>
              </div>

              <dl className="kv" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <div>
                  <dt>Company name</dt>
                  <dd>{config?.company?.name || "Winera International Pvt. Ltd."}</dd>
                </div>
                <div>
                  <dt>Address</dt>
                  <dd>{config?.company?.address || "Surat, Gujarat"}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{config?.company?.phone || "+91 98765 43210"}</dd>
                </div>
                <div>
                  <dt>Website</dt>
                  <dd>{config?.company?.web || "winera.in"}</dd>
                </div>
                <div>
                  <dt>Authorized Signatory</dt>
                  <dd>{config?.company?.signatory || "Authorized Signatory"}</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </Shell>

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
          company={config?.company}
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

      <Toast toast={toast} />
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageContent />
    </Suspense>
  );
}
