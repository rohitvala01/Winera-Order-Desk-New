"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import { CalendarSkeleton } from "@/components/Skeletons";
import Toast from "@/components/Toast";
import LuxuryDropdown from "@/components/LuxuryDropdown";

const TaskModal = dynamic(() => import("@/components/modals/TaskModal"), { ssr: false });
import { useAuth } from "@/lib/auth";
import {
  MONTHS,
  MONTHS_FULL,
  DOW,
  DOW_FULL,
  STAGES,
} from "@/lib/constants";
import {
  today,
  pad,
  fd,
  fds,
  ymdOf,
  addDays,
  dayz,
  cur,
  stateOf,
  timeline,
  curStep,
  keyDates,
  todayChecks,
  toneFor,
  taskSort,
  hue,
  initials,
} from "@/lib/helpers";
import "@/styles/calendar.css";

function CalendarPageContent() {
  const searchParams = useSearchParams();
  const auth = useAuth();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});
  const [config, setConfig] = useState(null);

  // Calendar view state
  const now = new Date();
  const [curYear, setCurYear] = useState(now.getFullYear());
  const [curMonth, setCurMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today());

  // Filters state
  const [mineOnly, setMineOnly] = useState(false);
  const [projFilter, setProjFilter] = useState("");
  const [showSteps, setShowSteps] = useState(true);
  const [showKeys, setShowKeys] = useState(true);

  // Modals state
  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [toast, setToast] = useState({ message: "", visible: false });

  const showToast = (message) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: "", visible: false }), 4000);
  };

  const currentUser = auth.user || { id: "m0", name: "You (Main admin)", role: "Main admin" };

  const loadData = useCallback(async () => {
    try {
      const [resO, resT, resM] = await Promise.all([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/tasks").then((r) => r.json()).catch(() => ({})),
        fetch("/api/members").then((r) => r.json()).catch(() => ({})),
      ]);
      const ordList = Object.values(resO.orders || resO || {});
      setOrders(ordList);
      setConfig(resO.config || null);
      setTasks(Object.values(resT || {}));
      setMembers(resM || {});
    } catch {
      showToast("Error loading calendar events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("newTask") === "1" && auth.authReady && auth.can("addTasks") && !auth.isPreview) {
      setEditingTask({ date: selectedDate });
      setTaskModal(true);
    }
  }, [searchParams, selectedDate, auth.authReady, auth.user?.id]);

  // Calendar month navigation
  const prevMonth = () => {
    if (curMonth === 0) {
      setCurMonth(11);
      setCurYear((y) => y - 1);
    } else {
      setCurMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (curMonth === 11) {
      setCurMonth(0);
      setCurYear((y) => y + 1);
    } else {
      setCurMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const t = new Date();
    setCurYear(t.getFullYear());
    setCurMonth(t.getMonth());
    setSelectedDate(today());
  };

  // Filtered Orders & Tasks based on Role/Permissions
  const mid = currentUser.id || currentUser.memberId;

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

  const filteredTasks = useMemo(() => {
    return visibleTasks.filter((t) => {
      if (mineOnly && mid && !(t.assignees || []).includes(mid)) return false;
      if (projFilter) {
        if (projFilter === "_none") return !t.projectId;
        return t.projectId === projFilter;
      }
      return true;
    });
  }, [visibleTasks, mineOnly, mid, projFilter]);

  // Compute step dues
  const stepDues = useMemo(() => {
    if (!showSteps || projFilter === "_none") return [];
    const dues = [];
    visibleOrders.forEach((o) => {
      const st = stateOf(o, config);
      const id = o.id || o.orderId;
      if (st === "fin" || st === "can") return;
      if (projFilter && id !== projFilter) return;
      if (mineOnly && mid && !(o.team || []).includes(mid)) return;
      const r = curStep(o, config);
      if (r && r.due) dues.push({ date: r.due, order: o, orderId: id, r });
    });
    return dues;
  }, [visibleOrders, showSteps, projFilter, mineOnly, mid, config]);

  // Compute project milestone key dates
  const milestoneKeys = useMemo(() => {
    if (!showKeys || projFilter === "_none") return [];
    const keys = [];
    visibleOrders.forEach((o) => {
      const id = o.id || o.orderId;
      if (projFilter && id !== projFilter) return;
      if (mineOnly && mid && !(o.team || []).includes(mid)) return;
      keyDates(o).forEach((k) => {
        keys.push({ date: k.date, order: o, orderId: id, k });
      });
    });
    return keys;
  }, [visibleOrders, showKeys, projFilter, mineOnly, mid]);

  // Group items by date for the calendar
  const itemsByDate = useMemo(() => {
    const map = {};
    const put = (d, it) => {
      if (!map[d]) map[d] = [];
      map[d].push(it);
    };
    filteredTasks.forEach((t) => put(t.date, { type: "task", task: t }));
    milestoneKeys.forEach((k) => put(k.date, { type: "key", kd: k }));
    stepDues.forEach((d) => put(d.date, { type: "due", d }));
    return map;
  }, [filteredTasks, milestoneKeys, stepDues]);

  // Calendar matrix calculations
  const firstDay = new Date(curYear, curMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInCurMonth = new Date(curYear, curMonth + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInCurMonth) / 7) * 7;
  const td = today();

  const calendarDays = useMemo(() => {
    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const d = new Date(curYear, curMonth, 1 - startOffset + i);
      const key = ymdOf(d);
      const isOut = d.getMonth() !== curMonth;
      const isToday = key === td;
      const isSel = key === selectedDate;

      const rawItems = itemsByDate[key] || [];
      const sortedItems = [...rawItems].sort((a, b) => {
        const orderWeight = { task: 0, key: 1, due: 2 };
        const wDiff = orderWeight[a.type] - orderWeight[b.type];
        if (wDiff !== 0) return wDiff;
        if (a.type === "task" && b.type === "task") {
          return taskSort(a.task, b.task);
        }
        return 0;
      });

      cells.push({
        d,
        dayNum: d.getDate(),
        key,
        isOut,
        isToday,
        isSel,
        items: sortedItems,
      });
    }
    return cells;
  }, [curYear, curMonth, startOffset, totalCells, itemsByDate, td, selectedDate]);

  // Stats Counters
  const tdDate = today();
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const wkStart = ymdOf(monday);
  const wkEnd = addDays(wkStart, 6);

  const nToday = visibleTasks.filter((t) => t.date === tdDate && !t.done).length;
  const nWeek = visibleTasks.filter(
    (t) => t.date >= wkStart && t.date <= wkEnd && !t.done
  ).length;
  const nLate = visibleTasks.filter((t) => !t.done && t.date < tdDate).length;

  // Selected Day items
  const selDateObj = useMemo(() => {
    return new Date(selectedDate + "T00:00:00");
  }, [selectedDate]);

  const selDayTasks = useMemo(() => {
    return filteredTasks
      .filter((t) => t.date === selectedDate)
      .sort(taskSort);
  }, [filteredTasks, selectedDate]);

  const selDayKeys = useMemo(() => {
    return milestoneKeys.filter((k) => k.date === selectedDate);
  }, [milestoneKeys, selectedDate]);

  const selDayDues = useMemo(() => {
    return stepDues.filter((d) => d.date === selectedDate);
  }, [stepDues, selectedDate]);

  // "Today to check" cards calculation
  const checks = useMemo(() => {
    return todayChecks(visibleOrders, visibleTasks, config);
  }, [visibleOrders, visibleTasks, config]);

  // Project select options
  const projectOptions = useMemo(() => {
    return visibleOrders
      .filter((o) => o.status !== "can")
      .sort((a, b) => String(a.orderNo).localeCompare(String(b.orderNo)));
  }, [visibleOrders]);

  // Toggle Task Status Live
  const handleToggleTask = async (taskId, nextDone) => {
    const tObj = tasks.find((t) => (t.taskId || t.id) === taskId);
    const allowed = auth.can("addTasks") || (tObj && mid && (tObj.assignees || []).includes(mid));
    if (!allowed) {
      showToast("You don't have permission to update this task.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    // Optimistic update
    setTasks((prev) =>
      prev.map((t) =>
        (t.taskId === taskId || t.id === taskId)
          ? {
              ...t,
              done: nextDone,
              doneBy: nextDone ? currentUser.name : null,
              doneAt: nextDone ? new Date().toISOString() : null,
            }
          : t
      )
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          done: nextDone,
          doneBy: nextDone ? currentUser.name : null,
          doneAt: nextDone ? new Date().toISOString() : null,
        }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t.taskId === taskId || t.id === taskId ? updated : t))
      );
    } catch {
      showToast("Failed to update task.");
      loadData();
    }
  };

  // Save Task (Create or Edit)
  const handleSaveTask = async (taskData) => {
    if (!auth.can("addTasks")) {
      showToast("You don't have permission to add or edit tasks.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    const isEdit = !!taskData.taskId;
    const url = isEdit ? `/api/tasks/${taskData.taskId}` : "/api/tasks";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit ? taskData : { ...taskData, createdBy: mid }
        ),
      });
      if (!res.ok) throw new Error();
      const saved = await res.json();

      if (isEdit) {
        setTasks((prev) =>
          prev.map((t) =>
            t.taskId === taskData.taskId || t.id === taskData.taskId ? saved : t
          )
        );
        showToast("Task updated.");
      } else {
        setTasks((prev) => [saved, ...prev]);
        showToast("Task added.");
      }

      setTaskModal(false);
      setEditingTask(null);
    } catch {
      showToast("Failed to save task.");
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId) => {
    if (!auth.can("addTasks")) {
      showToast("You don't have permission to delete tasks.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setTasks((prev) =>
        prev.filter((t) => t.taskId !== taskId && t.id !== taskId)
      );
      setTaskModal(false);
      setEditingTask(null);
      showToast("Task deleted.");
    } catch {
      showToast("Failed to delete task.");
    }
  };

  // Find project name for tasks
  const getProjectName = (pid) => {
    const p = orders.find((o) => (o.id || o.orderId) === pid);
    if (!p) return "";
  return (p.client && p.client.name) || p.orderNo || pid;
  };

  const getStepName = (stepKey) => {
    const s = STAGES.find((st) => st.k === stepKey);
    return s ? s.s : "";
  };

  const openAddTask = (taskObj) => {
    if (!auth.can("addTasks")) {
      showToast("You don't have permission to add or edit tasks.");
      return;
    }
    if (auth.isPreview) {
      showToast("This is a preview of what they can do. Exit preview to make changes.");
      return;
    }
    setEditingTask(taskObj);
    setTaskModal(true);
  };

  if (loading) {
    return (
      <Shell auth={auth} requiredTab="calendar" currentUser={currentUser}>
        <CalendarSkeleton />
      </Shell>
    );
  }

  return (
    <>
      <Shell
        auth={auth}
        requiredTab="calendar"
        currentUser={currentUser}
        onNewTask={() => openAddTask({ date: selectedDate })}
      >
        <div className="flex flex-col gap-5">
          {/* Calendar Header */}
          <div className="phead">
            <div className="ph-l">
              <span className="eyebrow">Task schedule</span>
              <h1>
                {MONTHS_FULL[curMonth]} {curYear}
              </h1>
              <div className="frow">
                {/* All tasks / My tasks Segmented Control */}
                <div className="inline-flex bg-[#ebe9e0] rounded-full p-[3px] gap-[2px]">
                  <button
                    type="button"
                    className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                      !mineOnly
                        ? "bg-[#151515] text-white shadow-sm"
                        : "text-[#151515] hover:text-black"
                    }`}
                    onClick={() => setMineOnly(false)}
                  >
                    All tasks
                  </button>
                  <button
                    type="button"
                    className={`px-3 py-1.5 rounded-full text-[13px] font-semibold transition-all ${
                      mineOnly
                        ? "bg-[#151515] text-white shadow-sm"
                        : "text-[#151515] hover:text-black"
                    }`}
                    onClick={() => setMineOnly(true)}
                  >
                    My tasks
                  </button>
                </div>

                {/* Filter by Project Select */}
                <LuxuryDropdown
                  variant="pill"
                  ariaLabel="Filter by project"
                  value={projFilter}
                  onChange={(val) => setProjFilter(val)}
                  searchable={true}
                  options={[
                    { value: "", label: "All projects" },
                    { value: "_none", label: "Additional tasks only" },
                    ...projectOptions.map((o) => ({
                      value: o.id || o.orderId,
                      label: `${o.orderNo} · ${(o.client && o.client.name) || "Project"}`,
                    })),
                  ]}
                />

                {/* Step due dates toggle */}
                <button
                  type="button"
                  aria-pressed={showSteps}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-all inline-flex items-center gap-1.5 ${
                    showSteps
                      ? "bg-[#151515] text-white border-[#151515]"
                      : "bg-white text-[#151515] border-[#e5e4de] hover:border-[#151515]"
                  }`}
                  onClick={() => setShowSteps((s) => !s)}
                >
                  <Icon name="clock" size={15} />
                  <span>Step due dates</span>
                </button>

                {/* Project dates toggle */}
                <button
                  type="button"
                  aria-pressed={showKeys}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-all inline-flex items-center gap-1.5 ${
                    showKeys
                      ? "bg-[#151515] text-white border-[#151515]"
                      : "bg-white text-[#151515] border-[#e5e4de] hover:border-[#151515]"
                  }`}
                  onClick={() => setShowKeys((k) => !k)}
                >
                  <span>◆ Project dates</span>
                </button>

                <span className="vr" />

                {/* Month navigation + Add task */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className="circ"
                      onClick={prevMonth}
                      aria-label="Previous month"
                      title="Previous month"
                    >
                      <Icon name="back" size={17} />
                    </button>
                    <button
                      type="button"
                      className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-[#e5e4de] bg-white text-[12.5px] sm:text-[13px] font-semibold text-[#151515] hover:bg-[#f4f3ef] transition-colors"
                      onClick={goToday}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      className="circ"
                      onClick={nextMonth}
                      aria-label="Next month"
                      title="Next month"
                    >
                      <Icon name="next" size={17} />
                    </button>
                  </div>

                  {/* Add task button */}
                  {auth.can("addTasks") && (
                    <button
                      type="button"
                      className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#151515] text-white text-[12.5px] sm:text-[13px] font-semibold hover:bg-black transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                      onClick={() => openAddTask({ date: selectedDate })}
                    >
                      <Icon name="plus" size={15} />
                      <span>Add task</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Top Right Stats */}
            <div className="stats">
              <div className="stat">
                <span>Open today</span>
                <b>{nToday}</b>
              </div>
              <div className="stat">
                <span>This week</span>
                <b>{nWeek}</b>
              </div>
              <div className={`stat ${nLate > 0 ? "bad" : ""}`}>
                <span>Overdue tasks</span>
                <b>{nLate}</b>
              </div>
            </div>
          </div>

          {/* Today to Check Top Card Section (checksHTML) */}
          <section className="checks">
            <h4>
              <span>
                Today to check · {DOW_FULL[new Date().getDay()]}, {fds(today())}
              </span>
              <span className="hint">
                {checks.list.length} {checks.list.length === 1 ? "project" : "projects"}
                {checks.other.length > 0 &&
                  ` · ${checks.other.length} other ${
                    checks.other.length === 1 ? "task" : "tasks"
                  }`}
              </span>
            </h4>
            {checks.list.length === 0 && checks.other.length === 0 ? (
              <p className="text-[13px] text-[#6f6e69] m-0">
                Nothing due today. No overdue steps, dates or tasks.
              </p>
            ) : (
              <div className="ckgrid">
                {checks.list.map((g) => (
                  <Link
                    key={g.x.id}
                    href={`/projects/${g.x.id}`}
                    className={`ckcard ${g.bad ? "t-pink" : "t-yel"}`}
                  >
                    <span className="pc-no">{g.x.o.orderNo}</span>
                    <b>{(g.x.o.client && g.x.o.client.name) || g.x.o.orderNo}</b>
                    <ul>
                      {g.items.slice(0, 4).map((it, idx) => (
                        <li key={idx} className={it.bad ? "bad" : ""}>
                          {it.text}
                        </li>
                      ))}
                      {g.items.length > 4 && (
                        <li>+{g.items.length - 4} more</li>
                      )}
                    </ul>
                  </Link>
                ))}

                {checks.other.length > 0 && (
                  <div className="ckcard t-white">
                    <span className="pc-no">ADDITIONAL</span>
                    <b>Other tasks</b>
                    <ul>
                      {checks.other.slice(0, 4).map((t) => {
                        const isLate = t.date < tdDate;
  return (
                          <li key={t.taskId || t.id} className={isLate ? "bad" : ""}>
                            <button
                              type="button"
                              className="text-left font-semibold hover:underline"
                              onClick={() => {
                                setEditingTask(t);
                                setTaskModal(true);
                              }}
                            >
                              {t.title}
                            </button>
                            {isLate && " · overdue"}
                          </li>
                        );
                      })}
                      {checks.other.length > 4 && (
                        <li>+{checks.other.length - 4} more</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Calendar 2-Column Grid */}
          <div className="calgrid">
            {/* Calendar Main Grid */}
            <div className="cal">
              <div className="cal-in">
                {/* Day of week headers */}
                {DOW.map((d) => (
                  <div key={d} className="dow">
                    {d}
                  </div>
                ))}

                {/* Month Day Cells */}
                {calendarDays.map((cell) => (
                  <div
                    key={cell.key}
                    className={`day ${cell.isOut ? "out" : ""} ${
                      cell.isToday ? "today" : ""
                    } ${cell.isSel ? "sel" : ""}`}
                    onClick={() => setSelectedDate(cell.key)}
                  >
                    <button
                      type="button"
                      className="dn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDate(cell.key);
                      }}
                      aria-label={`${cell.dayNum} ${
                        cell.items.length ? `, ${cell.items.length} items` : ""
                      }`}
                    >
                      {cell.dayNum}
                    </button>

                    {/* Chips inside day */}
                    {cell.items.slice(0, 3).map((it, idx) => {
                      if (it.type === "key") {
                        const { kd } = it;
  return (
                          <Link
                            key={`k-${idx}`}
                            href={`/projects/${kd.orderId}`}
                            className={`cchip key ${kd.k.late ? "bad" : ""}`}
                            title={`${kd.k.label} · ${(kd.order.client && kd.order.client.name) || kd.order.orderNo}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            ◆ {kd.k.label} · {(kd.order.client && kd.order.client.name) || kd.order.orderNo}
                          </Link>
                        );
                      }

                      if (it.type === "task") {
                        const { task } = it;
                        const isLate = !task.done && task.date < tdDate;
                        const tone = toneFor(task.projectId);
  return (
                          <button
                            key={task.taskId || task.id}
                            type="button"
                            className={`cchip t-${tone} ${task.done ? "done" : ""} ${
                              isLate ? "late" : ""
                            }`}
                            title={task.title}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingTask(task);
                              setTaskModal(true);
                            }}
                          >
                            {task.time ? `${task.time} ` : ""}
                            {task.title}
                          </button>
                        );
                      }

                      if (it.type === "due") {
                        const { d } = it;
                        const isBad = d.r.status === "overdue";
                        const stepObj = STAGES[d.r.i];
  return (
                          <Link
                            key={`d-${idx}`}
                            href={`/projects/${d.orderId}`}
                            className={`cchip due ${isBad ? "bad" : ""}`}
                            title={`Step due: ${stepObj?.s || ""} · ${(d.order.client && d.order.client.name) || d.order.orderNo}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            ◷ {stepObj?.s || ""} · {(d.order.client && d.order.client.name) || d.order.orderNo}
                          </Link>
                        );
                      }

                      return null;
                    })}

                    {cell.items.length > 3 && (
                      <span className="more">
                        +{cell.items.length - 3} more
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Day Drawer (Right Side Panel) */}
            <aside className="aside-card">
              <h4>
                <span>
                  {DOW_FULL[selDateObj.getDay()]}, {fds(selectedDate)}
                </span>
                {auth.can("addTasks") && (
                  <button
                    type="button"
                    className="circ sm dark"
                    aria-label="Add task on this day"
                    title="Add task on this day"
                    onClick={() => openAddTask({ date: selectedDate })}
                  >
                    <Icon name="plus" size={15} />
                  </button>
                )}
              </h4>

              {/* Tasks List */}
              {selDayTasks.length > 0 ? (
                <ul className="tlist">
                  {selDayTasks.map((t) => {
                    const isLate = !t.done && t.date < tdDate;
                    const pName = t.projectId ? getProjectName(t.projectId) : "Additional task";
                    const sName = t.stepKey ? getStepName(t.stepKey) : "";
                    const where = `${pName}${sName ? " · " + sName : ""}`;
                    const assigneesList = (t.assignees || []).map(
                      (mid) => members[mid] || { id: mid, name: mid }
                    );

  return (
                      <li
                        key={t.taskId || t.id}
                        className={`trow ${t.done ? "done" : ""}`}
                      >
                        <button
                          type="button"
                          className="tick"
                          aria-pressed={!!t.done}
                          aria-label={t.done ? "Mark not done" : "Mark done"}
                          onClick={() =>
                            handleToggleTask(t.taskId || t.id, !t.done)
                          }
                        >
                          <Icon name="check" size={13} />
                        </button>

                        <button
                          type="button"
                          className="tt"
                          onClick={() => {
                            setEditingTask(t);
                            setTaskModal(true);
                          }}
                        >
                          <b>{t.title}</b>
                          <small className={isLate ? "bad-t" : ""}>
                            {isLate ? "Overdue · " : ""}
                            {fd(t.date)}
                            {t.time ? ` · ${t.time}` : ""}
                            {where ? ` · ${where}` : ""}
                          </small>
                        </button>

                        <span className="avs">
                          {assigneesList.slice(0, 3).map((m) => (
                            <span
                              key={m.id || m.memberId}
                              className="av sm"
                              style={{ backgroundColor: hue(m.id || m.memberId) }}
                              title={m.name}
                            >
                              {initials(m.name)}
                            </span>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-[13px] text-[#6f6e69] m-0">
                  No tasks on this day.
                </p>
              )}

              {/* Project Dates */}
              {selDayKeys.length > 0 && (
                <div>
                  <div className="sub2">Project dates</div>
                  <ul className="dpl">
                    {selDayKeys.map((item, idx) => (
                      <li key={idx}>
                        <Link href={`/projects/${item.orderId}`}>
                          <b>
                            ◆ {item.k.label} · {(item.order.client && item.order.client.name) || item.order.orderNo}
                          </b>
                          <small className={item.k.late ? "bad-t" : ""}>
                            Entered in step {item.k.step + 1}: {STAGES[item.k.step].s}
                            {item.k.late ? " · date passed, not done yet" : ""}
                          </small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Project Steps Due */}
              {selDayDues.length > 0 && (
                <div>
                  <div className="sub2">Project steps due</div>
                  <ul className="dpl">
                    {selDayDues.map((item, idx) => {
                      const isOd = item.r.status === "overdue";
                      const stg = STAGES[item.r.i];
  return (
                        <li key={idx}>
                          <Link href={`/projects/${item.orderId}`}>
                            <b>
                              {(item.order.client && item.order.client.name) || item.order.orderNo}
                            </b>
                            <small className={isOd ? "bad-t" : ""}>
                              Step {item.r.i + 1}: {stg.s} · {stg.team}
                              {isOd ? ` · overdue by ${dayz(item.r.late)}` : ""}
                            </small>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </div>
      </Shell>

      {/* Task Modal */}
      {taskModal && (
        <TaskModal
          task={editingTask}
          projects={visibleOrders}
          members={members}
          defaultProjectId={editingTask?.projectId}
          readOnly={!auth.can("addTasks") || auth.isPreview}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onClose={() => {
            setTaskModal(false);
            setEditingTask(null);
          }}
        />
      )}

      <Toast toast={toast} />
    </>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={null}>
      <CalendarPageContent />
    </Suspense>
  );
}
