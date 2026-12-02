"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import { ExportSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";
import LuxuryDropdown from "@/components/LuxuryDropdown";
import { useAuth } from "@/lib/auth";
import { STAGES, PRODUCTS, PL, TEAMS, STATE_LABEL, NOTE_TYPES } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  progOf,
  rate,
  today,
  fd,
  fds,
  fdt,
  pad,
  nm,
  num,
  taskSort,
  fieldVal,
} from "@/lib/helpers";

const EX_SHEETS = [
  ["projects", "Projects", "One row per project"],
  ["steps", "Step details", "One row per project and step: dates, signs, details"],
  ["tasks", "Tasks", "Calendar tasks"],
  ["activity", "Activity log", "Notes, client updates, every change"],
  ["files", "Files", "Photos, videos and PDFs uploaded to steps"],
  ["perf", "Performance", "On-time % by team and by person"],
  ["users", "Users", "Users, roles and permissions (admins only)"],
];

const SST = {
  ontime: "On time",
  late: "Late",
  overdue: "Overdue",
  today: "Due today",
  due: "Pending",
  future: "Not started",
  na: "Not applicable",
};

// day dates as UTC midnight, so Excel stores the exact day whatever the computer's time zone
const xd = (s) => {
  if (!s) return "";
  const parts = String(s).slice(0, 10).split("-");
  if (parts.length < 3) return "";
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return "";
  return new Date(Date.UTC(y, m - 1, d));
};

const EXC = [
  ["no", "Order no.", (c) => c.o.orderNo || ""],
  ["client", "Client", (c) => c.c.name || ""],
  ["contact", "Contact person", (c) => c.c.contact || ""],
  ["phone", "Phone", (c) => c.c.phone || ""],
  ["email", "Email", (c) => c.c.email || ""],
  ["gst", "GST no.", (c) => c.c.gst || ""],
  ["billing", "Billing address", (c) => c.c.billing || ""],
  ["project", "Project / brand", (c) => c.s.project || ""],
  ["site", "Site address", (c) => c.s.address || ""],
  ["city", "City", (c) => c.s.city || ""],
  ["state", "State", (c) => c.s.state || ""],
  ["area", "Area (sq ft)", (c) => (num(c.s.area) == null ? "" : num(c.s.area))],
  ["products", "Product lines", (c) => (c.o.products || []).map((p) => PL[p] || p).join(", ")],
  [
    "items",
    "Items",
    (c) =>
      (c.o.items || [])
        .filter((i) => i.name)
        .map((i) => i.name + (i.qty !== "" && i.qty != null ? " × " + i.qty : ""))
        .join("; "),
  ],
  ["sales", "Sales person", (c) => c.o.salesPerson || ""],
  ["team", "Project team", (c) => (c.o.team || []).join(", ")],
  ["status", "Status", (c) => STATE_LABEL[c.x.st] || c.x.st],
  ["step", "Current step", (c) => (c.x.ci < STAGES.length ? `${c.x.ci + 1}. ${STAGES[c.x.ci].s}` : "Handed over")],
  [
    "stepTeam",
    "Current step team",
    (c) =>
      c.x.ci < STAGES.length
        ? ((c.o.stepTeam || {})[STAGES[c.x.ci].k] || []).join(", ")
        : "",
  ],
  ["stepDue", "Current step due", (c) => (c.r ? xd(c.r.due) : "")],
  ["late", "Days overdue", (c) => (c.r && c.r.status === "overdue" ? c.r.late : 0)],
  ["progress", "Progress %", (c) => c.pg.pct],
  ["done", "Steps done", (c) => c.pg.n],
  ["ontime", "Steps on time %", (c) => (c.pf.score == null ? "" : c.pf.score)],
  ["rating", "Rating", (c) => (c.pf.score == null ? "" : c.pf.rating.l)],
  ["deal", "Deal date", (c) => xd(c.o.dealDate)],
  ["target", "Target handover", (c) => xd(c.o.handoverBy)],
  ["planned", "Planned handover", (c) => (c.x.st === "fin" ? "" : xd(c.tl.end))],
  ["handed", "Handed over on", (c) => xd(((c.o.stages || {}).handover || {}).date)],
  ["promises", "Promised to client", (c) => c.o.promises || ""],
  ["files", "Files", (c) => (c.o.files || []).length],
  ["created", "Created on", (c) => xd(c.o.createdAt ? c.o.createdAt.slice(0, 10) : "")],
  ["createdBy", "Created by", (c) => nm(c.o.createdBy)],
];

const EX_PRESETS = [
  ["all", "Everything"],
  ["delayed", "Delayed projects"],
  ["logistics", "Shipping & customs"],
  ["handover", "Handed over"],
  ["tasks", "Open tasks"],
  ["perf", "Team performance"],
];

function exDefaults() {
  return {
    status: "all",
    prod: "",
    step: -1,
    member: "",
    from: "",
    to: "",
    q: "",
    tasksExtra: true,
    tFrom: "",
    tTo: "",
    tStatus: "all",
    fname: "",
    sheets: {
      projects: true,
      steps: true,
      tasks: true,
      activity: false,
      files: false,
      perf: false,
      users: false,
    },
    cols: Object.fromEntries(EXC.map((c) => [c[0], true])),
    stepSel: Object.fromEntries(STAGES.map((g) => [g.k, true])),
    preset: "all",
  };
}

export default function ExportPage() {
  const auth = useAuth();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);
  const [ex, setEx] = useState(exDefaults);
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState({ message: "", visible: false });

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };
  const isAdmin = auth.isAdmin;

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const [resO, resT, resM] = await Promise.all([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()).catch(() => ({})),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);
      setOrders(Object.values(resO.orders || resO || {}));
      setConfig(resO.config || {});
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

  const activeMembersList = useMemo(() => {
    return Object.values(members).filter((m) => m && m.active !== false);
  }, [members]);

  const memberName = useCallback(
    (id) => {
      if (!id) return "";
      return members[id]?.name || nm(id);
    },
    [members]
  );

  const applyPreset = (presetKey) => {
    const e = exDefaults();
    const only = (obj, keys) => {
      Object.keys(obj).forEach((k) => {
        obj[k] = keys.indexOf(k) >= 0;
      });
    };

    if (presetKey === "all") {
      Object.keys(e.sheets).forEach((k) => {
        e.sheets[k] = k !== "users" || isAdmin;
      });
    } else if (presetKey === "delayed") {
      e.status = "od";
      only(e.sheets, ["projects", "tasks"]);
      only(e.cols, [
        "no",
        "client",
        "city",
        "phone",
        "sales",
        "team",
        "status",
        "step",
        "stepTeam",
        "stepDue",
        "late",
        "progress",
        "target",
        "planned",
      ]);
    } else if (presetKey === "logistics") {
      e.status = "open";
      only(e.sheets, ["projects", "steps"]);
      only(e.cols, ["no", "client", "city", "state", "products", "step", "stepDue", "late", "planned"]);
      only(e.stepSel, ["shipped", "customs", "warehouse", "dispatch"]);
    } else if (presetKey === "handover") {
      e.status = "fin";
      only(e.sheets, ["projects", "files"]);
      only(e.cols, [
        "no",
        "client",
        "project",
        "city",
        "products",
        "sales",
        "team",
        "deal",
        "target",
        "handed",
        "ontime",
        "rating",
        "files",
      ]);
    } else if (presetKey === "tasks") {
      only(e.sheets, ["tasks"]);
      e.tStatus = "open";
    } else if (presetKey === "perf") {
      only(e.sheets, ["perf", "projects"]);
      only(e.cols, ["no", "client", "status", "progress", "done", "ontime", "rating"]);
    }
    e.preset = presetKey;
    setEx(e);
  };

  const resetAll = () => {
    setEx(exDefaults());
  };

  const ordersMap = useMemo(() => {
    const m = {};
    orders.forEach((o) => {
      m[o.id || o.orderId] = o;
    });
    return m;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    return auth.authReady ? orders.filter((o) => auth.orderVisible(o)) : [];
  }, [orders, auth.authReady, auth.user]);

  const visibleTasks = useMemo(() => {
    return auth.authReady ? tasks.filter((t) => auth.taskVisible(t, ordersMap)) : [];
  }, [tasks, ordersMap, auth.authReady, auth.user]);

  // Filter orders matching form controls
  const filteredOrders = useMemo(() => {
    const q = (ex.q || "").trim().toLowerCase();
    return visibleOrders
      .map((o) => ({
        id: o.id || o.orderId,
        o,
        ci: cur(o),
        st: stateOf(o, config),
      }))
      .filter((x) => {
        // Status filter
        if (ex.status === "open" && (x.st === "can" || x.st === "fin")) return false;
        if (ex.status !== "all" && ex.status !== "open" && x.st !== ex.status) return false;

        // Product line filter
        if (ex.prod && (x.o.products || []).indexOf(ex.prod) < 0) return false;

        // Step filter
        if (ex.step >= 0 && x.ci !== ex.step) return false;

        // Member filter
        if (ex.member) {
          const inTeam = (x.o.team || []).indexOf(ex.member) >= 0;
          const inStepTeam = Object.values(x.o.stepTeam || {}).some(
            (arr) => (arr || []).indexOf(ex.member) >= 0
          );
          if (!inTeam && !inStepTeam) return false;
        }

        // Deal date range
        if (ex.from && (x.o.dealDate || "") < ex.from) return false;
        if (ex.to && (x.o.dealDate || "") > ex.to) return false;

        // Search text
        if (q) {
          const hay = [
            x.o.orderNo,
            (x.o.client || {}).name,
            (x.o.site || {}).city,
            (x.o.site || {}).project,
            x.o.salesPerson,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }

        return true;
      })
      .sort((a, b) => String(a.o.orderNo || "").localeCompare(String(b.o.orderNo || "")));
  }, [visibleOrders, config, ex.status, ex.prod, ex.step, ex.member, ex.from, ex.to, ex.q]);

  const orderSet = useMemo(() => new Set(filteredOrders.map((x) => x.id)), [filteredOrders]);

  // Tasks matching filter
  const filteredTasks = useMemo(() => {
    const td = today();
    return visibleTasks
      .filter((t) => {
        if (t.projectId) {
          if (!orderSet.has(t.projectId)) return false;
        } else if (!ex.tasksExtra) {
          return false;
        }
        if (ex.tFrom && t.date < ex.tFrom) return false;
        if (ex.tTo && t.date > ex.tTo) return false;
        if (ex.tStatus === "open" && t.done) return false;
        if (ex.tStatus === "done" && !t.done) return false;
        if (ex.tStatus === "overdue" && (t.done || t.date >= td)) return false;
        return true;
      })
      .sort(taskSort);
  }, [visibleTasks, orderSet, ex.tasksExtra, ex.tFrom, ex.tTo, ex.tStatus]);

  // Build sheets data
  const builtSheets = useMemo(() => {
    const sheets = [];
    const N = STAGES.length;

    // 1. Projects Sheet
    if (ex.sheets.projects) {
      const activeCols = EXC.filter((c) => ex.cols[c[0]]);
      const head = activeCols.map((c) => c[1]);
      const rows = filteredOrders.map((x) => {
        const tl = timeline(x.o, config);
        const cx = {
          x,
          id: x.id,
          o: x.o,
          c: x.o.client || {},
          s: x.o.site || {},
          tl,
          pf: perfOf(tl),
          pg: progOf(x.o),
          r: x.ci < N && x.st !== "can" ? tl.steps[x.ci] : null,
        };
        return activeCols.map((c) => c[2](cx));
      });
      sheets.push({ name: "Projects", head, rows });
    }

    // 2. Step Details Sheet
    if (ex.sheets.steps) {
      const sel = STAGES.filter((g) => ex.stepSel[g.k]);
      const sep = sel.length <= 3;
      const fcols = sep ? sel.flatMap((g) => g.f.map((fl) => ({ g, fl }))) : [];
      const head = [
        "Order no.",
        "Client",
        "Step no.",
        "Step",
        "Team",
        "Allowed days",
        "Started",
        "Due",
        "Done on",
        "Status",
        "Days late",
        "Signed by",
        "Signed at",
        "Step team",
      ]
        .concat(sep ? fcols.map((f) => (sel.length > 1 ? f.g.s + ": " : "") + f.fl.l) : ["Details"])
        .concat(["Remarks", "Files"]);

      const rows = [];
      filteredOrders.forEach((x) => {
        const tl = timeline(x.o, config);
        const st = x.o.stages || {};
        sel.forEach((g) => {
          const i = STAGES.indexOf(g);
          const r = tl.steps[i];
          const d = st[g.k] || {};
          const done = d.st === "done" || d.st === "na";
          const det = sep
            ? fcols.map((f) => (f.g.k === g.k ? fieldVal(f.fl, (d.f || {})[f.fl.k]) : ""))
            : [
                g.f
                  .map((fl) => {
                    const v = fieldVal(fl, (d.f || {})[fl.k]);
                    return v ? fl.l + ": " + v : "";
                  })
                  .filter(Boolean)
                  .join("; "),
              ];
          const stepTeamStr = ((x.o.stepTeam || {})[g.k] || []).map(memberName).join(", ");
          rows.push(
            [
              x.o.orderNo || "",
              (x.o.client || {}).name || "",
              i + 1,
              g.t,
              g.team,
              r.status === "na" ? "" : r.days,
              r.status === "future" || r.status === "na" ? "" : xd(r.start),
              xd(r.due),
              done ? xd(d.date) : "",
              SST[r.status] || "",
              r.status === "late" || r.status === "overdue" ? r.late : 0,
              done && d.by ? nm(d.by) : "",
              done && d.at ? fdt(d.at) : "",
              stepTeamStr,
            ]
              .concat(det)
              .concat([d.note || "", (x.o.files || []).filter((f) => f.step === g.k).length])
          );
        });
      });
      sheets.push({ name: "Step details", head, rows });
    }

    // 3. Tasks Sheet
    if (ex.sheets.tasks) {
      const head = [
        "Date",
        "Time",
        "Task",
        "Order no.",
        "Client",
        "Step",
        "Assigned to",
        "Status",
        "Done by",
        "Done at",
        "Notes",
        "Created by",
      ];
      const rows = filteredTasks.map((t) => {
        const o = t.projectId ? orders.find((ord) => ord.id === t.projectId || ord.orderId === t.projectId) : null;
        const g = (t.stepKey || t.step) ? STAGES.find((st) => st.k === (t.stepKey || t.step)) : null;
        return [
          xd(t.date),
          t.time || "",
          t.title || "",
          o ? o.orderNo || "" : "Additional task",
          o ? (o.client || {}).name || "" : "",
          g ? g.s : "",
          (t.assignees || []).map(memberName).join(", "),
          t.done ? "Done" : t.date < today() ? "Overdue" : "Open",
          t.done ? nm(t.doneBy, members) : "",
          t.done ? fdt(t.doneAt) : "",
          t.note || "",
          nm(t.createdBy, members),
        ];
      });
      sheets.push({ name: "Tasks", head, rows });
    }

    // 4. Files Sheet
    if (ex.sheets.files) {
      const head = [
        "Order no.",
        "Client",
        "Step",
        "File name",
        "Type",
        "Size (KB)",
        "Uploaded by",
        "Uploaded at",
        "Link",
      ];
      const rows = [];
      filteredOrders.forEach((x) => {
        (x.o.files || []).forEach((m) => {
          const sk = m.stepKey || m.step;
          const g = STAGES.find((st) => st.k === sk);
          rows.push([
            x.o.orderNo || "",
            (x.o.client || {}).name || "",
            g ? `${STAGES.indexOf(g) + 1}. ${g.s}` : "",
            m.name || "File",
            m.fileType || m.type || "",
            Math.round((m.size || 0) / 1024),
            nm(m.by, members),
            fdt(m.at),
            m.url || (m.data ? "Embedded" : ""),
          ]);
        });
      });
      sheets.push({ name: "Files", head, rows });
    }

    // 5. Performance Sheet
    if (ex.sheets.perf) {
      const T = {};
      const P = {};
      const add = (M, k) => (M[k] = M[k] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 });
      filteredOrders.forEach((x) => {
        if (x.st === "can") return;
        timeline(x.o, config).steps.forEach((r) => {
          const g = STAGES[r.i];
          if (!g) return;
          const d = (x.o.stages || {})[g.k];
          if (r.status === "ontime" || r.status === "late") {
            [add(T, g.team), add(P, (d && d.by) || "")].forEach((a) => {
              a.done++;
              if (r.status === "ontime") a.ok++;
              else {
                a.late++;
                a.lateDays += r.late;
              }
            });
          } else if (r.status === "overdue") {
            add(T, g.team).od++;
          }
        });
      });

      const makeRow = (k, a, isT) => {
        const ev = a.done + (isT ? a.od : 0);
        const sc = ev ? Math.round((a.ok / ev) * 100) : "";
        return [
          isT ? k : nm(k),
          a.done,
          a.ok,
          a.late,
          a.late ? +(a.lateDays / a.late).toFixed(1) : "",
          isT ? a.od : "",
          sc,
          sc === "" ? "" : rate(sc).l,
        ];
      };

      const head = ["Name", "Steps done", "On time", "Late", "Avg delay (days)", "Overdue now", "On-time %", "Rating"];
      const teamRows = TEAMS.map((t) => makeRow(t, add(T, t), true));
      const personRows = Object.entries(P)
        .sort((a, b) => b[1].done - a[1].done)
        .map(([k, a]) => makeRow(k, a, false));

      sheets.push({ name: "Team performance", head, rows: teamRows });
      sheets.push({ name: "Person performance", head, rows: personRows });
    }

    // 6. Users Sheet
    if (ex.sheets.users && isAdmin) {
      const head = [
        "Name",
        "Role",
        "Department",
        "Phone",
        "Email",
        "Active",
      ];
      const rows = Object.values(members).map((m) => [
        m.name || "",
        m.role || "Member",
        m.team || "",
        m.phone || "",
        m.email || "",
        m.active === false ? "No" : "Yes",
      ]);
      sheets.push({ name: "Users", head, rows });
    }

    return sheets;
  }, [ex.sheets, ex.cols, ex.stepSel, filteredOrders, filteredTasks, orders, config, memberName, isAdmin, members]);

  // Load external XLSX CDN
  const loadXLSX = () => {
    if (typeof window !== "undefined" && window.XLSX) {
      return Promise.resolve(window.XLSX);
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      script.onload = () => resolve(window.XLSX);
      script.onerror = () => reject(new Error("Failed to load xlsx library"));
      document.head.appendChild(script);
    });
  };

  // Download Excel Workbook
  const handleDownload = async () => {
    setDownloading(true);
    const fname =
      ((ex.fname || "").trim() || "Winera-report-" + today())
        .replace(/[^A-Za-z0-9 _.-]+/g, "-")
        .replace(/\.xlsx$/i, "") + ".xlsx";

    try {
      const XLSX = await loadXLSX();
      const wb = XLSX.utils.book_new();

      const exportSheets = [...builtSheets];

      // Fetch Activity Logs dynamically on download if selected
      if (ex.sheets.activity && filteredOrders.length > 0) {
        const logResponses = await Promise.all(
          filteredOrders.map((x) =>
            fetch(`/api/orders/${x.id}/logs`)
              .then((r) => r.json())
              .then((d) => ({ x, logs: d.logs || [] }))
              .catch(() => ({ x, logs: [] }))
          )
        );
        const logRows = [];
        logResponses.forEach(({ x, logs }) => {
          logs.forEach((l) => {
            logRows.push({
              at: l.at || "",
              row: [
                fdt(l.at),
                x.o.orderNo || "",
                (x.o.client || {}).name || "",
                l.type || "note",
                l.kind ? NOTE_TYPES[l.kind] || l.kind : "",
                l.text || "",
                nm(l.by, members),
              ],
            });
          });
        });
        logRows.sort((a, b) => String(b.at).localeCompare(String(a.at)));
        exportSheets.push({
          name: "Activity log",
          head: ["When", "Order no.", "Client", "Type", "Kind", "Details", "By"],
          rows: logRows.map((r) => r.row),
        });
      }

      // Report Info Sheet
      const statusLabel =
        { all: "All", open: "Open", od: "Delayed", hold: "On hold", fin: "Handed over", can: "Cancelled" }[
          ex.status
        ] || "All";
      const info = [
        ["Winera Order Desk · export"],
        [],
        ["Exported on", fdt(new Date().toISOString())],
        ["Exported by", currentUser.name],
        [],
        ["Filters"],
        ["Status", statusLabel],
        ["Product line", ex.prod ? PL[ex.prod] || ex.prod : "All"],
        ["Current step", ex.step >= 0 ? `${ex.step + 1}. ${STAGES[ex.step].s}` : "Any"],
        ["Team member", ex.member ? memberName(ex.member) : "Anyone"],
        ["Deal date", (ex.from ? fd(ex.from) : "any") + " to " + (ex.to ? fd(ex.to) : "any")],
        ["Search", ex.q || "—"],
        [],
        ["Sheet", "Rows"],
      ].concat(exportSheets.map((s) => [s.name, s.rows.length]));

      const wi = XLSX.utils.aoa_to_sheet(info);
      wi["!cols"] = [{ wch: 18 }, { wch: 42 }];
      XLSX.utils.book_append_sheet(wb, wi, "Report info");

      // Append each data sheet
      exportSheets.forEach((s) => {
        const EPOCH = Date.UTC(1899, 11, 30);
        const dcells = [];
        const rows = s.rows.map((r, ri) =>
          r.map((v, ci) => {
            if (v instanceof Date) {
              dcells.push([ri + 1, ci]);
              return Math.round((v.getTime() - EPOCH) / 864e5);
            }
            return v;
          })
        );
        const ws = XLSX.utils.aoa_to_sheet([s.head].concat(rows));
        dcells.forEach(([r, c]) => {
          const cell = ws[XLSX.utils.encode_cell({ r, c })];
          if (cell) {
            cell.t = "n";
            cell.z = "dd-mmm-yyyy";
          }
        });
        ws["!cols"] = s.head.map((h, i) => {
          let w = String(h).length;
          s.rows.slice(0, 300).forEach((r) => {
            const v = r[i];
            const l = v instanceof Date ? 11 : String(v == null ? "" : v).length;
            if (l > w) w = l;
          });
          return { wch: Math.min(50, Math.max(8, w + 2)) };
        });
        if (s.rows.length) {
          ws["!autofilter"] = { ref: ws["!ref"] };
        }
        XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
      });

      // Write array buffer and trigger download
      const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([buf], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast(`Excel file saved: ${fname}`);
    } catch (err) {
      console.error(err);
      showToast("Couldn't create the Excel file. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const previewSheet = builtSheets[0];

  if (loading) {
    return (
      <Shell auth={auth} requiredTab="export" currentUser={currentUser}>
        <ExportSkeleton />
      </Shell>
    );
  }

  return (
    <Shell auth={auth} requiredTab="export" currentUser={currentUser}>
      <div className="export-page">
      {toast.visible && <Toast message={toast.message} onClose={() => setToast({ visible: false })} />}

      {/* Page Header */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Reports</span>
          <h1>Export to Excel</h1>
          <p className="sub">
            Choose the projects, sheets and columns you need, then download one Excel file. Quick reports fill the
            choices for you.
          </p>
          <div className="frow">
            {EX_PRESETS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`btn ${ex.preset === k ? "on" : ""}`}
                onClick={() => applyPreset(k)}
                aria-pressed={ex.preset === k}
              >
                {label}
              </button>
            ))}
            <button type="button" className="btn" onClick={resetAll}>
              Reset
            </button>
          </div>
        </div>

        <div className="stats">
          <div className="stat">
            <span>Projects</span>
            <b>{filteredOrders.length}</b>
          </div>
          {builtSheets
            .filter((s) => s.name !== "Projects")
            .slice(0, 2)
            .map((s) => (
              <div key={s.name} className="stat">
                <span>{s.name}</span>
                <b>{s.rows.length}</b>
              </div>
            ))}
        </div>
      </div>

      {/* Main Grid: Left Controls & Right Summary */}
      <div className="exgrid">
        <div>
          {/* Card: Which Projects */}
          <section className="card">
            <h4>Which projects</h4>
            <div className="g3">
              <label className="f" htmlFor="ex-status">
                Status
                <LuxuryDropdown
                  id="ex-status"
                  value={ex.status}
                  onChange={(val) => setEx((prev) => ({ ...prev, status: val, preset: "" }))}
                  options={[
                    { value: "all", label: "All projects" },
                    { value: "open", label: "Open" },
                    { value: "od", label: "Delayed", dot: "#e11d48" },
                    { value: "hold", label: "On hold", dot: "#94a3b8" },
                    { value: "fin", label: "Handed over", dot: "#10b981" },
                    { value: "can", label: "Cancelled" },
                  ]}
                />
              </label>

              <label className="f" htmlFor="ex-prod">
                Product line
                <LuxuryDropdown
                  id="ex-prod"
                  value={ex.prod}
                  onChange={(val) => setEx((prev) => ({ ...prev, prod: val, preset: "" }))}
                  options={[
                    { value: "", label: "All product lines" },
                    ...PRODUCTS.map((p) => ({ value: p.k, label: p.l })),
                  ]}
                />
              </label>

              <label className="f" htmlFor="ex-step">
                Current step
                <LuxuryDropdown
                  id="ex-step"
                  value={ex.step}
                  onChange={(val) => setEx((prev) => ({ ...prev, step: Number(val), preset: "" }))}
                  options={[
                    { value: -1, label: "Any step" },
                    ...STAGES.map((g, i) => ({ value: i, label: `${i + 1}. ${g.s}`, sub: g.team })),
                  ]}
                />
              </label>

              <label className="f" htmlFor="ex-member">
                Team member
                <LuxuryDropdown
                  id="ex-member"
                  value={ex.member}
                  onChange={(val) => setEx((prev) => ({ ...prev, member: val, preset: "" }))}
                  options={[
                    { value: "", label: "Anyone" },
                    ...activeMembersList.map((m) => ({ value: m.id, label: m.name, sub: m.team })),
                  ]}
                />
              </label>

              <label className="f" htmlFor="ex-from">
                Deal date from
                <input
                  id="ex-from"
                  type="date"
                  value={ex.from}
                  onChange={(e) => setEx((prev) => ({ ...prev, from: e.target.value, preset: "" }))}
                />
              </label>

              <label className="f" htmlFor="ex-to">
                Deal date to
                <input
                  id="ex-to"
                  type="date"
                  value={ex.to}
                  onChange={(e) => setEx((prev) => ({ ...prev, to: e.target.value, preset: "" }))}
                />
              </label>
            </div>

            <label className="f" htmlFor="ex-q" style={{ marginTop: "12px" }}>
              Search (client, city, order no., sales person)
              <input
                id="ex-q"
                type="search"
                placeholder="Type to filter"
                value={ex.q}
                onChange={(e) => setEx((prev) => ({ ...prev, q: e.target.value, preset: "" }))}
              />
            </label>
          </section>

          {/* Card: Sheets in the file */}
          <section className="card">
            <h4>Sheets in the file</h4>
            <div className="cbx-grid">
              {EX_SHEETS.filter((s) => s[0] !== "users" || isAdmin).map(([key, label, desc]) => (
                <label key={key} className="cbx">
                  <input
                    type="checkbox"
                    checked={!!ex.sheets[key]}
                    onChange={(e) =>
                      setEx((prev) => ({
                        ...prev,
                        sheets: { ...prev.sheets, [key]: e.target.checked },
                        preset: "",
                      }))
                    }
                  />
                  <span>
                    {label}
                    <small>{desc}</small>
                  </span>
                </label>
              ))}
            </div>

            {/* Sub-section: Projects Sheet Columns */}
            {ex.sheets.projects && (
              <div className="ex-subbox">
                <div className="sub2">
                  <span>
                    Projects sheet: columns ({EXC.filter((c) => ex.cols[c[0]]).length} of {EXC.length})
                  </span>
                  <span className="ex-pill-acts">
                    <button
                      type="button"
                      className="ex-mini-btn"
                      onClick={() =>
                        setEx((prev) => ({
                          ...prev,
                          cols: Object.fromEntries(EXC.map((c) => [c[0], true])),
                          preset: "",
                        }))
                      }
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className="ex-mini-btn"
                      onClick={() =>
                        setEx((prev) => ({
                          ...prev,
                          cols: Object.fromEntries(EXC.map((c) => [c[0], false])),
                          preset: "",
                        }))
                      }
                    >
                      None
                    </button>
                  </span>
                </div>
                <div className="cbx-grid tight">
                  {EXC.map(([key, colLabel]) => (
                    <label key={key} className="cbx tight-item">
                      <input
                        type="checkbox"
                        checked={!!ex.cols[key]}
                        onChange={(e) =>
                          setEx((prev) => ({
                            ...prev,
                            cols: { ...prev.cols, [key]: e.target.checked },
                            preset: "",
                          }))
                        }
                      />
                      <span>{colLabel}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-section: Step Details Sheet */}
            {ex.sheets.steps && (
              <div className="ex-subbox">
                <div className="sub2">
                  <span>Step details sheet: steps</span>
                  <span className="ex-pill-acts">
                    <button
                      type="button"
                      className="ex-mini-btn"
                      onClick={() =>
                        setEx((prev) => ({
                          ...prev,
                          stepSel: Object.fromEntries(STAGES.map((g) => [g.k, true])),
                          preset: "",
                        }))
                      }
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className="ex-mini-btn"
                      onClick={() =>
                        setEx((prev) => ({
                          ...prev,
                          stepSel: Object.fromEntries(STAGES.map((g) => [g.k, false])),
                          preset: "",
                        }))
                      }
                    >
                      None
                    </button>
                  </span>
                </div>
                <div className="cbx-grid tight">
                  {STAGES.map((g, i) => (
                    <label key={g.k} className="cbx tight-item">
                      <input
                        type="checkbox"
                        checked={!!ex.stepSel[g.k]}
                        onChange={(e) =>
                          setEx((prev) => ({
                            ...prev,
                            stepSel: { ...prev.stepSel, [g.k]: e.target.checked },
                            preset: "",
                          }))
                        }
                      />
                      <span>
                        {pad(i + 1, 2)} · {g.s}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="hint" style={{ marginTop: "8px" }}>
                  Pick up to 3 steps to get each detail (for example BL no., ETA, Bill of entry no.) in its own column.
                </p>
              </div>
            )}

            {/* Sub-section: Tasks Sheet */}
            {ex.sheets.tasks && (
              <div className="ex-subbox">
                <div className="sub2">
                  <span>Tasks sheet</span>
                </div>
                <div className="g3">
                  <label className="f" htmlFor="ex-tStatus">
                    Task status
                    <LuxuryDropdown
                      id="ex-tStatus"
                      value={ex.tStatus}
                      onChange={(val) => setEx((prev) => ({ ...prev, tStatus: val, preset: "" }))}
                      options={[
                        { value: "all", label: "All tasks" },
                        { value: "open", label: "Open" },
                        { value: "overdue", label: "Overdue", dot: "#e11d48" },
                        { value: "done", label: "Done", dot: "#10b981" },
                      ]}
                    />
                  </label>

                  <label className="f" htmlFor="ex-tFrom">
                    Task date from
                    <input
                      id="ex-tFrom"
                      type="date"
                      value={ex.tFrom}
                      onChange={(e) => setEx((prev) => ({ ...prev, tFrom: e.target.value, preset: "" }))}
                    />
                  </label>

                  <label className="f" htmlFor="ex-tTo">
                    Task date to
                    <input
                      id="ex-tTo"
                      type="date"
                      value={ex.tTo}
                      onChange={(e) => setEx((prev) => ({ ...prev, tTo: e.target.value, preset: "" }))}
                    />
                  </label>
                </div>
                <label className="chk" style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <input
                    type="checkbox"
                    id="ex-tasksExtra"
                    checked={ex.tasksExtra}
                    onChange={(e) => setEx((prev) => ({ ...prev, tasksExtra: e.target.checked, preset: "" }))}
                  />
                  <span>Include additional tasks (not linked to a project)</span>
                </label>
              </div>
            )}
          </section>
        </div>

        {/* Right Aside: File Summary & Live Preview */}
        <aside>
          <section className="card exfile">
            <h4>Your Excel file</h4>
            <label className="f" htmlFor="ex-fname">
              File name
              <input
                id="ex-fname"
                type="text"
                placeholder={`Winera-report-${today()}`}
                value={ex.fname}
                onChange={(e) => setEx((prev) => ({ ...prev, fname: e.target.value }))}
              />
            </label>

            <ul className="dlist" style={{ marginTop: "12px" }}>
              <li>
                <span>Report info</span>
                <b>filters &amp; date</b>
              </li>
              {builtSheets.map((s) => (
                <li key={s.name}>
                  <span>{s.name}</span>
                  <b>
                    {s.rows.length} row{s.rows.length === 1 ? "" : "s"}
                  </b>
                </li>
              ))}
              {ex.sheets.activity && (
                <li>
                  <span>Activity log</span>
                  <b>loaded on download</b>
                </li>
              )}
            </ul>

            <button
              type="button"
              className="btn dark"
              style={{ width: "100%", marginTop: "14px" }}
              disabled={downloading || (!builtSheets.length && !ex.sheets.activity)}
              onClick={handleDownload}
            >
              <Icon name="download" size={16} />
              {downloading ? "Preparing file…" : "Download Excel (.xlsx)"}
            </button>
            <p className="hint" style={{ marginTop: "8px" }}>
              Opens in Excel, Google Sheets or WPS. Dates are real dates and every sheet has filters on the header row.
            </p>
          </section>

          {/* Mini Table Preview */}
          {previewSheet && (
            <section className="card">
              <h4>
                Preview · {previewSheet.name}
                <span className="hint">
                  first {Math.min(6, previewSheet.rows.length)} of {previewSheet.rows.length}
                </span>
              </h4>
              <div className="tblwrap">
                <table className="dtable xs">
                  <thead>
                    <tr>
                      {previewSheet.head.slice(0, 5).map((h, i) => (
                        <th key={i}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewSheet.rows.length ? (
                      previewSheet.rows.slice(0, 6).map((r, ri) => (
                        <tr key={ri}>
                          {r.slice(0, 5).map((v, ci) => (
                            <td key={ci}>
                              {v instanceof Date ? fds(v.toISOString().slice(0, 10)) : String(v == null ? "" : v)}
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="muted">
                          No rows match these filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {previewSheet.head.length > 5 && (
                <p className="hint" style={{ marginTop: "6px" }}>
                  +{previewSheet.head.length - 5} more columns in the file
                </p>
              )}
            </section>
          )}
        </aside>
      </div>
      </div>
    </Shell>
  );
}
