"use client";

import { useState, useEffect, useCallback } from "react";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import Toast from "@/components/Toast";
import { STAGES } from "@/lib/constants";
import { cur, stateOf, timeline, fd } from "@/lib/helpers";
import "@/styles/export.css";

export default function ExportPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});

  const [sheet, setSheet] = useState("projects"); // "projects" | "timeline" | "tasks"
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = { id: "m0", name: "You (Main admin)", role: "Main admin" };

  const loadData = useCallback(async () => {
    try {
      const [resO, resT, resM] = await Promise.all([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()).catch(() => ({})),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);
      setOrders(Object.values(resO.orders || resO || {}));
      setTasks(Object.values(resT || {}));
      setMembers(resM || {});
    } catch {
      showToast("Error loading export data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = orders.filter((o) => {
    const st = stateOf(o);
    if (statusFilter === "open") return st !== "can" && st !== "fin";
    if (statusFilter === "fin") return st === "fin";
    if (statusFilter === "od") return st === "od";
    return true;
  });

  // Export to CSV generator
  const handleDownload = () => {
    let csvContent = "";
    let filename = "";

    if (sheet === "projects") {
      filename = `winera-projects-${new Date().toISOString().slice(0, 10)}.csv`;
      const headers = [
        "Order No",
        "Client Name",
        "Project Name",
        "City",
        "State",
        "Deal Date",
        "Target Handover",
        "Sales Person",
        "Status",
        "Current Step",
      ];
      const rows = filteredOrders.map((o) => {
        const c = o.client || {};
        const s = o.site || {};
        const ci = cur(o);
        const stepName = ci < STAGES.length ? STAGES[ci].s : "Handed over";
        return [
          o.orderNo,
          `"${(c.name || "").replace(/"/g, '""')}"`,
          `"${(s.project || "").replace(/"/g, '""')}"`,
          `"${(s.city || "").replace(/"/g, '""')}"`,
          `"${(s.state || "").replace(/"/g, '""')}"`,
          o.dealDate || "",
          o.handoverBy || "",
          `"${(o.salesPerson || "").replace(/"/g, '""')}"`,
          stateOf(o),
          `"${stepName}"`,
        ].join(",");
      });
      csvContent = [headers.join(","), ...rows].join("\n");
    } else if (sheet === "timeline") {
      filename = `winera-timeline-steps-${new Date().toISOString().slice(0, 10)}.csv`;
      const headers = [
        "Order No",
        "Client",
        "Step Number",
        "Step Name",
        "Team",
        "Allowed Days",
        "Status",
        "Due Date",
        "Signed Date",
        "Signed By",
      ];
      const rows = [];
      filteredOrders.forEach((o) => {
        const tl = timeline(o);
        const st = o.stages || {};
        tl.steps.forEach((r, idx) => {
          const g = STAGES[idx];
          const sig = st[g.k] || {};
          rows.push(
            [
              o.orderNo,
              `"${(o.client?.name || "").replace(/"/g, '""')}"`,
              idx + 1,
              `"${g.s}"`,
              g.team,
              tl.plan[idx],
              r.status,
              r.due || "",
              sig.date || "",
              `"${sig.by || ""}"`,
            ].join(",")
          );
        });
      });
      csvContent = [headers.join(","), ...rows].join("\n");
    } else {
      filename = `winera-tasks-${new Date().toISOString().slice(0, 10)}.csv`;
      const headers = [
        "Task ID",
        "Title",
        "Date",
        "Time",
        "Project ID",
        "Assignees",
        "Done",
      ];
      const rows = tasks.map((t) => [
        t.taskId || t.id,
        `"${(t.title || "").replace(/"/g, '""')}"`,
        t.date || "",
        t.time || "",
        t.projectId || "",
        `"${(t.assignees || []).join("; ")}"`,
        t.done ? "Yes" : "No",
      ]);
      csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    }

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloaded ${filename}`);
  };

  return (
    <Shell currentUser={currentUser}>
      <div>
        {/* Head */}
        <div className="phead">
          <div className="ph-l">
            <span className="eyebrow">Data export</span>
            <h1>Export Records</h1>
            <p className="sub">
              Download clean CSV spreadsheets for reports, auditing, and client reviews.
            </p>
          </div>
        </div>

        {/* Export Grid: Main Preview (Left) + Options Card (Right) */}
        <div className="exgrid">
          {/* Preview Card */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                Data Preview ({sheet === "tasks" ? tasks.length : filteredOrders.length} records)
              </h3>
              <button
                type="button"
                className="btn dark"
                onClick={handleDownload}
              >
                <Icon name="download" size={16} /> Download CSV
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              {sheet === "projects" ? (
                <table className="dtable xs">
                  <thead>
                    <tr>
                      <th>Order No</th>
                      <th>Client</th>
                      <th>Project</th>
                      <th>City</th>
                      <th>Deal Date</th>
                      <th>Handover</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id || o.orderId}>
                        <td><b>{o.orderNo}</b></td>
                        <td>{o.client?.name || "—"}</td>
                        <td>{o.site?.project || "—"}</td>
                        <td>{o.site?.city || "—"}</td>
                        <td>{o.dealDate ? fd(o.dealDate) : "—"}</td>
                        <td>{o.handoverBy ? fd(o.handoverBy) : "—"}</td>
                        <td>
                          <span className="chip sm">{stateOf(o)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : sheet === "timeline" ? (
                <table className="dtable xs">
                  <thead>
                    <tr>
                      <th>Order No</th>
                      <th>Step</th>
                      <th>Team</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Due Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.slice(0, 15).map((o) => {
                      const tl = timeline(o);
                      const ci = cur(o);
                      const r = tl.steps[Math.min(ci, STAGES.length - 1)];
                      const g = STAGES[Math.min(ci, STAGES.length - 1)];
                      return (
                        <tr key={o.id || o.orderId}>
                          <td><b>{o.orderNo}</b></td>
                          <td>Step {ci + 1}: {g.s}</td>
                          <td>{g.team}</td>
                          <td>{tl.plan[Math.min(ci, STAGES.length - 1)]}d</td>
                          <td>{r.status}</td>
                          <td>{r.due ? fd(r.due) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="dtable xs">
                  <thead>
                    <tr>
                      <th>Task Title</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Project</th>
                      <th>Assignees</th>
                      <th>Done</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => (
                      <tr key={t.taskId || t.id}>
                        <td><b>{t.title}</b></td>
                        <td>{t.date ? fd(t.date) : "—"}</td>
                        <td>{t.time || "—"}</td>
                        <td>{t.projectId || "General"}</td>
                        <td>{(t.assignees || []).join(", ") || "—"}</td>
                        <td>{t.done ? "Yes" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Options Sidebar */}
          <aside className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
              Export Options
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <label className="f">
                Select dataset
                <select
                  className="selp wide"
                  value={sheet}
                  onChange={(e) => setSheet(e.target.value)}
                >
                  <option value="projects">Projects Overview</option>
                  <option value="timeline">10-Step Timeline &amp; Signatures</option>
                  <option value="tasks">Tasks &amp; Assignments</option>
                </select>
              </label>

              {sheet !== "tasks" && (
                <label className="f">
                  Filter status
                  <select
                    className="selp wide"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All projects</option>
                    <option value="open">Open projects only</option>
                    <option value="od">Delayed projects only</option>
                    <option value="fin">Completed / Handed over</option>
                  </select>
                </label>
              )}

              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn dark"
                  style={{ width: "100%", justifyContent: "center" }}
                  onClick={handleDownload}
                >
                  <Icon name="download" size={16} /> Download .CSV File
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <Toast toast={toast} />
    </Shell>
  );
}
