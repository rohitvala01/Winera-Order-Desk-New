"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import { DashboardSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";

const OrderModal = dynamic(() => import("@/components/modals/OrderModal"), { ssr: false });
const TaskModal = dynamic(() => import("@/components/modals/TaskModal"), { ssr: false });
import { useAuth } from "@/lib/auth";
import { STAGES, TEAMS, DOW_FULL, MONTHS, PRODUCTS } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  curStep,
  rate,
  today,
  addDays,
  pad,
  todayChecks,
  fds,
  fd,
  dayz,
  initials,
  hue,
} from "@/lib/helpers";

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);

  const [orderModal, setOrderModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const auth = useAuth();
  const currentUser = auth.user || {
    id: "m0",
    name: "You (Main admin)",
    role: "Main admin",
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
      showToast("Error loading dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const td = today();
  const dNow = new Date();
  const wk = addDays(td, 7);
  const ym = td.slice(0, 7);

  const ordersMap = {};
  orders.forEach((o) => {
    ordersMap[o.id || o.orderId] = o;
  });

  const visibleOrders = orders.filter((o) => auth.orderVisible(o));
  const visibleTasks = tasks.filter((t) => auth.taskVisible(t, ordersMap));

  const all = visibleOrders.map((o) => ({
    id: o.id || o.orderId,
    o,
    ci: cur(o),
    st: stateOf(o),
  }));

  const open = all.filter((x) => x.st !== "can" && x.st !== "fin");
  const nOd = all.filter((x) => x.st === "od").length;

  const dues = [];
  open.forEach((x) => {
    if (x.st === "hold") return;
    const r = curStep(x.o);
    if (r) dues.push({ x, r });
  });
  dues.sort((a, b) => a.r.due.localeCompare(b.r.due));
  const due7 = dues.filter((d) => d.r.due <= wk);

  const finM = all.filter(
    (x) =>
      x.st === "fin" &&
      String(((x.o.stages || {}).handover || {}).date || "").slice(0, 7) === ym
  ).length;

  let ok = 0;
  let ev = 0;
  all.forEach((x) => {
    if (x.st === "can") return;
    const p = perfOf(timeline(x.o));
    ok += p.ok;
    ev += p.ev;
  });
  const pct = ev ? Math.round((ok / ev) * 100) : null;
  const rt = rate(pct);

  // Today to check
  const checks = todayChecks(visibleOrders, visibleTasks, config);

  // Counts by step
  const countsByStep = STAGES.map(
    (g, i) => open.filter((x) => x.ci === i).length
  );
  const maxStepCount = Math.max(1, ...countsByStep);

  // On-time % by team
  const T = {};
  TEAMS.forEach((t) => {
    T[t] = { ok: 0, ev: 0 };
  });
  all.forEach((x) => {
    if (x.st === "can") return;
    timeline(x.o).steps.forEach((r) => {
      const g = STAGES[r.i];
      if (!g || !T[g.team]) return;
      const teamObj = T[g.team];
      const isDone = r.status === "done";
      const isLate = isDone && r.late > 0;
      if (r.status === "ontime" || (isDone && !isLate)) {
        teamObj.ok++;
        teamObj.ev++;
      } else if (r.status === "late" || r.status === "overdue" || isLate) {
        teamObj.ev++;
      }
    });
  });

  const teamPerfRows = TEAMS.map((t) => {
    const s = T[t].ev ? Math.round((T[t].ok / T[t].ev) * 100) : null;
    const rr = rate(s);
    return {
      team: t,
      pct: s,
      label: rr.l,
      colorClass:
        rr.c === "ok"
          ? "bg-emerald-500"
          : rr.c === "warn"
          ? "bg-amber-400"
          : "bg-rose-500",
    };
  });

  const hr = dNow.getHours();
  const greeting =
    hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";

  const dayOfWeek = DOW_FULL[dNow.getDay()] || "Monday";
  const dateFormatted = `${dNow.getDate()} ${MONTHS[dNow.getMonth()] || "Nov"}`;
  const greetingName = currentUser.name ? currentUser.name.replace(/\s*\(.*?\)/, "") : "You";
  const fullDateSubtitle = `${greeting}, ${greetingName} · ${dayOfWeek}, ${dateFormatted} ${dNow.getFullYear()}`;

  // Delayed projects
  const delayedProjects = all.filter((x) => x.st === "od");

  // Started vs handed over (last 6 months)
  const months = [];
  const dChart = new Date();
  dChart.setDate(1);
  for (let i = 5; i >= 0; i--) {
    const x = new Date(dChart.getFullYear(), dChart.getMonth() - i, 1);
    months.push({
      k: x.getFullYear() + "-" + pad(x.getMonth() + 1),
      l: MONTHS[x.getMonth()],
    });
  }
  months.forEach((mo) => {
    mo.a = all.filter((x) => String(x.o.dealDate || "").slice(0, 7) === mo.k).length;
    mo.b = all.filter(
      (x) =>
        x.st === "fin" &&
        String(((x.o.stages || {}).handover || {}).date || "").slice(0, 7) === mo.k
    ).length;
  });
  const maxMonthVal = Math.max(1, ...months.map((mo) => Math.max(mo.a, mo.b)));

  // Open projects by product line
  const productLines = PRODUCTS.map((p) => ({
    p,
    v: open.filter((x) => (x.o.products || []).indexOf(p.k) >= 0).length,
  }))
    .filter((r) => r.v > 0)
    .sort((a, b) => b.v - a.v);
  const maxProductVal = Math.max(1, ...productLines.map((r) => r.v));

  // My tasks
  const currentUserId = currentUser.id || currentUser.memberId || "m0";
  const tasksTodayCount = visibleTasks.filter((t) => t.date === td && !t.done).length;
  const myTasks = visibleTasks
    .filter(
      (t) =>
        !t.done &&
        t.date <= td &&
        (t.assignees || []).includes(currentUserId)
    )
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  // Create Project
  const handleCreateOrder = async (orderData) => {
    if (!auth.can("createProject")) {
      showToast("You don't have permission to create projects.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...orderData, userId: currentUserId }),
      });
      const result = await res.json();
      if (result.success || result.orderId || result.id) {
        const newO = result.order || result;
        setOrders((prev) => [newO, ...prev]);
        setOrderModal(false);
        showToast(`Project ${newO.orderNo} created.`);
        router.push(`/projects/${newO.orderId || newO.id}`);
      }
    } catch {
      showToast("Failed to create project.");
    }
  };

  // Create Task
  const handleSaveTask = async (taskData) => {
    if (!auth.can("addTasks")) {
      showToast("You don't have permission to add tasks.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...taskData, createdBy: currentUserId }),
      });
      const data = await res.json();
      setTasks((prev) => [data, ...prev]);
      setTaskModal(false);
      showToast("Task created.");
    } catch {
      showToast("Failed to create task.");
    }
  };

  if (loading) {
    return (
      <Shell auth={auth} requiredTab="dashboard" currentUser={currentUser}>
        <DashboardSkeleton />
      </Shell>
    );
  }

  return (
    <>
      <Shell
        auth={auth}
        requiredTab="dashboard"
        currentUser={currentUser}
        onNewProject={() => setOrderModal(true)}
        onNewTask={() => setTaskModal(true)}
      >
        <div className="w-full px-2 sm:px-4 lg:px-6 space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-500">
              {fullDateSubtitle}
            </span>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Dashboard
              </h1>
              <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2.5 w-full sm:w-auto">
                {auth.tabOk("projects") && (
                  <Link
                    href="/projects"
                    className="inline-flex items-center justify-center gap-1 sm:gap-2 h-8 sm:h-9 px-2.5 sm:px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-700 shadow-sm transition-all whitespace-nowrap flex-1 sm:flex-none"
                  >
                    <Icon name="board" size={14} /> Open pipeline
                  </Link>
                )}
                {auth.can("createProject") && (
                  <button
                    type="button"
                    onClick={() => {
                      if (auth.isPreview) {
                        showToast("This is a preview of what they can do. Exit preview to make changes.");
                        return;
                      }
                      setOrderModal(true);
                    }}
                    className="inline-flex items-center justify-center gap-1 sm:gap-1.5 h-8 sm:h-9 px-2.5 sm:px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-[11px] sm:text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap flex-1 sm:flex-none"
                  >
                    <Icon name="plus" size={14} /> New project
                  </button>
                )}
                {auth.can("addTasks") && (
                  <button
                    type="button"
                    onClick={() => {
                      if (auth.isPreview) {
                        showToast("This is a preview of what they can do. Exit preview to make changes.");
                        return;
                      }
                      setTaskModal(true);
                    }}
                    className="inline-flex items-center justify-center gap-1 sm:gap-2 h-8 sm:h-9 px-2.5 sm:px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-slate-700 shadow-sm transition-all whitespace-nowrap flex-1 sm:flex-none"
                  >
                    <Icon name="task" size={14} /> Add task
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 5 Top Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
            {/* 1. Open projects (Hero) */}
            <Link
              href="/projects?tab=open"
              className="col-span-2 md:col-span-1 bg-[#ecdb26] hover:bg-[#e4d31e] rounded-[22px] p-4 sm:p-5 flex flex-col justify-between min-h-[124px] sm:min-h-[148px] shadow-sm hover:shadow-md transition-all"
            >
              <span className="text-xs font-bold text-slate-900">
                Open projects
              </span>
              <div className="text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-950 font-sans my-1">
                {open.length}
              </div>
              <div className="text-xs font-medium text-slate-800">
                {nOd} delayed · {due7.length} steps due in 7 days
              </div>
            </Link>

            {/* 2. Delayed */}
            <Link
              href="/projects?tab=od"
              className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between min-h-[124px] sm:min-h-[148px] hover:shadow-md transition-shadow"
            >
              <span className="text-xs font-bold text-slate-500">
                Delayed
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-rose-500 tracking-tight my-1">
                {nOd}
              </div>
              <div className="text-xs text-slate-500">
                step overdue or past target
              </div>
            </Link>

            {/* 3. Due in 7 days */}
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById("due-in-7-days")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between min-h-[124px] sm:min-h-[148px] hover:shadow-md transition-shadow text-left cursor-pointer"
            >
              <span className="text-xs font-bold text-slate-500">
                Due in 7 days
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight my-1">
                {due7.length}
              </div>
              <div className="text-xs text-slate-500">
                current steps
              </div>
            </button>

            {/* 4. Steps on time */}
            <Link
              href="/performance"
              className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between min-h-[124px] sm:min-h-[148px] hover:shadow-md transition-shadow"
            >
              <span className="text-xs font-bold text-slate-500">
                Steps on time
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-amber-600 tracking-tight my-1">
                {pct == null ? "—" : `${pct}%`}
              </div>
              <div className="text-xs text-slate-500">
                {rt.l}
              </div>
            </Link>

            {/* 5. Handed over */}
            <Link
              href="/projects?tab=fin"
              className="bg-white rounded-[22px] p-4 sm:p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between min-h-[124px] sm:min-h-[148px] hover:shadow-md transition-shadow"
            >
              <span className="text-xs font-bold text-slate-500">
                Handed over
              </span>
              <div className="text-3xl sm:text-4xl font-extrabold text-emerald-600 tracking-tight my-1">
                {finM}
              </div>
              <div className="text-xs text-slate-500">
                this month
              </div>
            </Link>
          </div>

          {/* Section: Today to check · Monday, 30 Nov */}
          <section className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between pb-2.5">
              <h2 className="text-[14px] font-bold text-slate-900 tracking-tight">
                Today to check · {dayOfWeek}, {dateFormatted}
              </h2>
              <span className="text-xs text-slate-400 font-medium">
                {checks.list.length} project{checks.list.length === 1 ? "" : "s"}
              </span>
            </div>

            {checks.list.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Nothing due today. No overdue steps, dates or tasks.
              </p>
            ) : (
              <div className="flex flex-wrap gap-3 mt-1">
                {checks.list.map((g) => {
                  const isBad = g.bad;
                  const cardBg = isBad
                    ? "bg-[#f3c7ee] hover:bg-[#efbfee]"
                    : "bg-[#ecdb26] hover:bg-[#e4d31e]";

  return (
                    <Link
                      key={g.x.id}
                      href={`/projects/${g.x.id}`}
                      className={`${cardBg} w-full sm:w-[260px] md:w-[280px] lg:w-[290px] rounded-[18px] p-3.5 sm:p-4 text-slate-900 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md block`}
                    >
                      <span className="font-mono text-[11px] font-medium text-slate-800/60 block leading-none">
                        {g.x.o.orderNo}
                      </span>

                      <div className="text-[14px] font-bold text-slate-950 mt-1 mb-2 leading-snug truncate">
                        {g.x.o.client?.name || g.x.o.orderNo}
                      </div>

                      <ul className="list-disc pl-4 text-[12.5px] space-y-1">
                        {g.items.map((it, idx) => (
                          <li
                            key={idx}
                            className={`leading-snug ${
                              it.bad
                                ? "text-[#a3141c] font-bold"
                                : "text-slate-900 font-medium"
                            }`}
                          >
                            {it.text}
                          </li>
                        ))}
                      </ul>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bottom 2-Column Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4.5">
            {/* Card 1: Open projects by step */}
            <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900">
                Open projects by step
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
                Where projects are waiting right now. Click a bar to see them.
              </p>

              <div className="space-y-1">
                {STAGES.map((g, i) => {
                  const cnt = countsByStep[i];
                  const barWidth = cnt > 0 ? `${Math.round((cnt / maxStepCount) * 100)}%` : "0%";

  return (
                    <Link
                      key={g.k}
                      href={`/projects?stage=${i}`}
                      className="flex items-center gap-3 py-1 px-1.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors text-xs font-medium group"
                    >
                      <span className="font-mono text-slate-400 w-5 text-right font-semibold">
                        {pad(i + 1)}
                      </span>
                      <span className="w-20 sm:w-24 truncate text-slate-800 group-hover:text-slate-950 font-semibold">
                        {g.s}
                      </span>
                      <div className="flex-1 h-3.5 bg-slate-100/80 rounded-sm overflow-hidden flex items-center">
                        <div
                          className="h-full bg-slate-900 rounded-sm transition-all duration-300"
                          style={{ width: barWidth }}
                        />
                      </div>
                      <span
                        className={`font-mono text-right w-5 text-xs font-bold ${
                          cnt > 0 ? "text-slate-900" : "text-slate-300"
                        }`}
                      >
                        {cnt}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Card 2: On-time % by team */}
            <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900">
                On-time % by team
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
                Steps done within their allowed days, plus steps overdue now.
              </p>

              <div className="space-y-2">
                {teamPerfRows.map((row) => {
                  const hasData = row.pct != null;
                  const barWidth = hasData ? `${row.pct}%` : "0%";

  return (
                    <div
                      key={row.team}
                      className="flex items-center gap-3 py-1 px-1.5 text-xs font-medium"
                    >
                      <span className="w-20 sm:w-24 truncate text-slate-800 font-semibold">
                        {row.team}
                      </span>
                      <div className="flex-1 h-3.5 bg-slate-100/80 rounded-sm overflow-hidden flex items-center">
                        {hasData && (
                          <div
                            className={`h-full ${row.colorClass} rounded-sm transition-all duration-300`}
                            style={{ width: barWidth }}
                          />
                        )}
                      </div>
                      <span className="w-22 sm:w-28 text-right font-mono text-[11px] sm:text-xs font-bold text-slate-800 whitespace-nowrap">
                        {hasData ? `${row.pct}% · ${row.label}` : "— · No data yet"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 3: Steps due in the next 7 days & Delayed projects */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4.5">
            {/* Steps due in next 7 days */}
            <div
              id="due-in-7-days"
              className="lg:col-span-7 bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between scroll-mt-6"
            >
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Steps due in the next 7 days
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">
                    {due7.length}
                  </span>
                </div>

                {due7.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Nothing due in the next 7 days.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 font-bold">
                          <th className="py-2.5 px-2">Project</th>
                          <th className="py-2.5 px-2">Step</th>
                          <th className="py-2.5 px-2">Step team</th>
                          <th className="py-2.5 px-2">Due</th>
                          <th className="py-2.5 px-2 text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {due7.slice(0, 10).map((d) => {
                          const stepObj = STAGES[d.r.i];
                          const assignedIds = (
                            (d.x.o.stepTeam || {})[stepObj.k] || []
                          ).filter((mid) => members[mid]);
                          const isOverdue = d.r.status === "overdue";
                          const isToday = d.r.status === "today";

  return (
                            <tr
                              key={d.x.id}
                              onClick={() => router.push(`/projects/${d.x.id}`)}
                              className="hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <td className="py-3 px-2">
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {d.x.o.client?.name || d.x.o.orderNo}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400 block mt-0.5">
                                  {d.x.o.orderNo}
                                </span>
                              </td>
                              <td className="py-3 px-2">
                                <span className="font-medium text-slate-800 block">
                                  {pad(d.r.i + 1)} · {stepObj.s}
                                </span>
                                <span className="text-[11px] text-slate-400 block">
                                  {stepObj.team}
                                </span>
                              </td>
                              <td className="py-3 px-2">
                                {assignedIds.length > 0 ? (
                                  <div className="flex items-center -space-x-1.5">
                                    {assignedIds.slice(0, 3).map((mid) => (
                                      <span
                                        key={mid}
                                        title={members[mid]?.name || mid}
                                        className="w-5 h-5 rounded-full text-[9px] font-bold text-white flex items-center justify-center ring-1 ring-white"
                                        style={{
                                          backgroundColor: hue(mid),
                                        }}
                                      >
                                        {initials(members[mid]?.name || mid)}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>
                              <td className="py-3 px-2 font-medium text-slate-700 whitespace-nowrap">
                                {fds(d.r.due)}
                              </td>
                              <td className="py-3 px-2 text-right whitespace-nowrap">
                                {isOverdue ? (
                                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500 text-white shadow-xs">
                                    Overdue {dayz(d.r.late)}
                                  </span>
                                ) : isToday ? (
                                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ecdb26] text-slate-950 shadow-xs">
                                    Due today
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200/80">
                                    {dayz(-d.r.late)} left
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Delayed projects */}
            <div className="lg:col-span-5 bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Delayed projects
                  </h3>
                  <span className="text-xs font-semibold text-slate-400">
                    {delayedProjects.length}
                  </span>
                </div>

                {delayedProjects.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No delayed projects. Good work.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 mt-1">
                    {delayedProjects.slice(0, 8).map((x) => {
                      const r = curStep(x.o);
                      const subText =
                        r && r.status === "overdue"
                          ? `Step ${r.i + 1} ${STAGES[r.i]?.s} overdue by ${dayz(r.late)}`
                          : x.o.handoverBy
                          ? `Past target date ${fd(x.o.handoverBy)}`
                          : "Past target date";

  return (
                        <Link
                          key={x.id}
                          href={`/projects/${x.id}`}
                          className="py-3 px-2 block hover:bg-slate-50 rounded-lg transition-colors group"
                        >
                          <div className="font-bold text-xs text-slate-900 group-hover:underline">
                            {x.o.client?.name || x.o.orderNo}
                          </div>
                          <div className="text-[11px] font-semibold text-rose-500 mt-0.5">
                            {subText}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 4: Started vs handed over, Product line, My tasks */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4.5">
            {/* Started vs handed over */}
            <div className="lg:col-span-5 bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Started vs handed over
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-3">
                  Last 6 months, by deal close date and handover date.
                </p>

                <div className="flex items-center gap-4 text-xs font-medium text-slate-600 mb-5">
                  <span className="flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-sm bg-[#3b82f6] inline-block" />
                    Started
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="w-2.5 h-2.5 rounded-sm bg-[#f97316] inline-block" />
                    Handed over
                  </span>
                </div>

                {/* Chart */}
                <div className="flex items-end gap-2 h-36 border-b border-slate-200 px-2">
                  {months.map((mo) => {
                    const heightA = `${Math.round((mo.a / maxMonthVal) * 100)}%`;
                    const heightB = `${Math.round((mo.b / maxMonthVal) * 100)}%`;

  return (
                      <div
                        key={mo.k}
                        className="flex-1 h-full flex justify-center items-end gap-1.5 group"
                      >
                        {/* Started bar */}
                        <div className="w-[18px] max-w-[45%] flex flex-col items-center justify-end h-full">
                          <span className="text-[10px] font-bold text-slate-700 mb-1">
                            {mo.a}
                          </span>
                          <div
                            className="w-full bg-[#3b82f6] rounded-t-sm transition-all duration-300 min-h-[3px]"
                            style={{ height: mo.a > 0 ? heightA : "3px" }}
                          />
                        </div>
                        {/* Handed over bar */}
                        <div className="w-[18px] max-w-[45%] flex flex-col items-center justify-end h-full">
                          <span className="text-[10px] font-bold text-slate-700 mb-1">
                            {mo.b}
                          </span>
                          <div
                            className="w-full bg-[#f97316] rounded-t-sm transition-all duration-300 min-h-[3px]"
                            style={{ height: mo.b > 0 ? heightB : "3px" }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Month labels */}
                <div className="flex gap-2 px-2 pt-2">
                  {months.map((mo) => (
                    <span
                      key={mo.k}
                      className="flex-1 text-center text-xs font-semibold text-slate-400"
                    >
                      {mo.l}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Open projects by product line */}
            <div className="lg:col-span-4 bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Open projects by product line
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
                  A project with two lines counts in both.
                </p>

                {productLines.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No product lines set on open projects.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {productLines.map((r) => {
                      const widthPct = `${Math.round(
                        (r.v / maxProductVal) * 100
                      )}%`;
  return (
                        <div
                          key={r.p.k}
                          className="flex items-center gap-3 text-xs font-medium py-1"
                        >
                          <span className="w-28 truncate text-slate-800 font-semibold">
                            {r.p.l}
                          </span>
                          <div className="flex-1 h-3.5 bg-slate-100 rounded-sm overflow-hidden flex items-center">
                            <div
                              className="h-full bg-slate-900 rounded-sm transition-all duration-300"
                              style={{ width: widthPct }}
                            />
                          </div>
                          <span className="w-6 text-right font-mono font-bold text-slate-900">
                            {r.v}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* My tasks */}
            <div className="lg:col-span-3 bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    My tasks
                  </h3>
                  {auth.can("addTasks") && (
                    <button
                      type="button"
                      onClick={() => {
                        if (auth.isPreview) {
                          showToast("This is a preview of what they can do. Exit preview to make changes.");
                          return;
                        }
                        setTaskModal(true);
                      }}
                      className="w-7 h-7 rounded-full bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center transition-colors"
                      title="Add task"
                    >
                      <Icon name="plus" size={14} />
                    </button>
                  )}
                </div>

                {myTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6">
                    Nothing due today or overdue for you.
                  </p>
                ) : (
                  <div className="space-y-2 mt-2">
                    {myTasks.slice(0, 5).map((t) => (
                      <div
                        key={t.id || t._id}
                        className="text-xs py-1 border-b border-slate-50 last:border-0"
                      >
                        <div className="font-semibold text-slate-900">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {t.projectName || "General task"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-xs text-slate-500 pt-3 border-t border-slate-100 mt-3">
                {tasksTodayCount} open task{tasksTodayCount === 1 ? "" : "s"} today for the team
                {auth.tabOk("calendar") && (
                  <>
                    {" · "}
                    <Link
                      href="/calendar"
                      className="text-slate-900 font-bold hover:underline"
                    >
                      Calendar
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Shell>

      {/* New Project Modal */}
      {orderModal && (
        <OrderModal
          orders={orders}
          members={members}
          config={config}
          currentUser={currentUser}
          onSave={handleCreateOrder}
          onClose={() => setOrderModal(false)}
        />
      )}

      {/* New Task Modal */}
      {taskModal && (
        <TaskModal
          projects={visibleOrders}
          members={members}
          onSave={handleSaveTask}
          onClose={() => setTaskModal(false)}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}
