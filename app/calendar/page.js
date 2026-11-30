"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Shell from "@/components/Shell";
import Icon from "@/components/Icon";
import TaskModal from "@/components/modals/TaskModal";
import Toast from "@/components/Toast";
import { MONTHS, DOW, STAGES } from "@/lib/constants";
import {
  today,
  pad,
  fd,
  cur,
  timeline,
  keyDates,
} from "@/lib/helpers";
import "@/styles/calendar.css";

function CalendarPageContent() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState({});

  const now = new Date();
  const [curYear, setCurYear] = useState(now.getFullYear());
  const [curMonth, setCurMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today());

  const [taskModal, setTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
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
      showToast("Error loading calendar events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("newTask") === "1") {
      setEditingTask(null);
      setTaskModal(true);
    }
  }, [searchParams]);

  // Calendar calculations
  const firstDayOfMonth = new Date(curYear, curMonth, 1);
  const daysInMonth = new Date(curYear, curMonth + 1, 0).getDate();
  const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0

  const prevMonthDays = new Date(curYear, curMonth, 0).getDate();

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

  // Collect dues and key dates
  const dues = [];
  const keys = [];
  orders.forEach((o) => {
    if (o.status === "hold" || o.status === "can") return;
    const tl = timeline(o);
    const ci = cur(o);
    if (ci < STAGES.length) {
      const r = tl.steps[ci];
      if (r && r.due) {
        dues.push({
          date: r.due,
          order: o,
          stepName: STAGES[ci].s,
          late: r.late,
          status: r.status,
        });
      }
    }
    const kd = keyDates(o);
    kd.forEach((k) => {
      keys.push({
        date: k.date,
        order: o,
        label: `${o.orderNo}: ${k.l}`,
      });
    });
  });

  const getItemsForDate = (dateStr) => {
    const dayTasks = tasks.filter((t) => t.date === dateStr);
    const dayDues = dues.filter((d) => d.date === dateStr);
    const dayKeys = keys.filter((k) => k.date === dateStr);
    return { dayTasks, dayDues, dayKeys };
  };

  // Toggle Task
  const handleToggleTask = async (taskId, done) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          done,
          doneBy: done ? currentUser.name : null,
          doneAt: done ? new Date().toISOString() : null,
        }),
      });
      const data = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t.taskId === taskId || t.id === taskId ? data : t))
      );
    } catch {
      showToast("Failed to update task.");
    }
  };

  // Save Task
  const handleSaveTask = async (taskData) => {
    try {
      const isEdit = !!taskData.taskId;
      const url = isEdit ? `/api/tasks/${taskData.taskId}` : "/api/tasks";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taskData),
      });
      const data = await res.json();

      if (isEdit) {
        setTasks((prev) =>
          prev.map((t) =>
            t.taskId === taskData.taskId || t.id === taskData.taskId ? data : t
          )
        );
      } else {
        setTasks((prev) => [data, ...prev]);
      }

      setTaskModal(false);
      setEditingTask(null);
      showToast(isEdit ? "Task updated." : "Task created.");
    } catch {
      showToast("Failed to save task.");
    }
  };

  // Selected Day Items
  const selItems = getItemsForDate(selectedDate);

  // Render day cells
  const dayCells = [];

  // Previous month trailing days
  for (let i = 0; i < startDayOfWeek; i++) {
    const dayNum = prevMonthDays - startDayOfWeek + 1 + i;
    const pMonth = curMonth === 0 ? 12 : curMonth;
    const pYear = curMonth === 0 ? curYear - 1 : curYear;
    const dStr = `${pYear}-${pad(pMonth)}-${pad(dayNum)}`;
    dayCells.push({ dayNum, dStr, isCurrentMonth: false });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${curYear}-${pad(curMonth + 1)}-${pad(d)}`;
    dayCells.push({ dayNum: d, dStr, isCurrentMonth: true });
  }

  // Next month leading days to complete full grid weeks
  const totalCells = Math.ceil(dayCells.length / 7) * 7;
  const remaining = totalCells - dayCells.length;
  for (let i = 1; i <= remaining; i++) {
    const nMonth = curMonth === 11 ? 1 : curMonth + 2;
    const nYear = curMonth === 11 ? curYear + 1 : curYear;
    const dStr = `${nYear}-${pad(nMonth)}-${pad(i)}`;
    dayCells.push({ dayNum: i, dStr, isCurrentMonth: false });
  }

  return (
    <>
      <Shell
        currentUser={currentUser}
        onNewTask={() => {
          setEditingTask(null);
          setTaskModal(true);
        }}
      >
        <div>
          {/* Calendar Header */}
          <div className="phead">
            <div className="ph-l">
              <span className="eyebrow">Schedule &amp; Deadlines</span>
              <h1>Calendar</h1>
              <div className="frow">
                <button
                  type="button"
                  className="btn"
                  onClick={prevMonth}
                  title="Previous month"
                >
                  <Icon name="back" size={16} />
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={goToday}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={nextMonth}
                  title="Next month"
                >
                  <Icon name="next" size={16} />
                </button>
                <b style={{ fontSize: 18, marginLeft: 8 }}>
                  {MONTHS[curMonth]} {curYear}
                </b>
                <button
                  type="button"
                  className="btn dark"
                  onClick={() => {
                    setEditingTask({ date: selectedDate });
                    setTaskModal(true);
                  }}
                  style={{ marginLeft: "auto" }}
                >
                  <Icon name="plus" size={16} /> Add task
                </button>
              </div>
            </div>
          </div>

          {/* Calendar 2-Column Grid */}
          <div className="calgrid">
            {/* Calendar Main Grid */}
            <div className="cal">
              <div className="cal-in">
                {/* Day of Week Headers */}
                {DOW.map((d) => (
                  <div key={d} className="dow">
                    {d}
                  </div>
                ))}

                {/* Day Cells */}
                {dayCells.map(({ dayNum, dStr, isCurrentMonth }) => {
                  const { dayTasks, dayDues, dayKeys } = getItemsForDate(dStr);
                  const isToday = dStr === today();
                  const isSelected = dStr === selectedDate;

                  return (
                    <div
                      key={dStr}
                      className={`day ${isCurrentMonth ? "" : "out"} ${
                        isToday ? "today" : ""
                      } ${isSelected ? "sel" : ""}`}
                      onClick={() => setSelectedDate(dStr)}
                    >
                      <span className="dn">{dayNum}</span>

                      {/* Tasks Pills */}
                      {dayTasks.slice(0, 2).map((t) => (
                        <div
                          key={t.taskId || t.id}
                          className={`cchip ${t.done ? "done" : ""}`}
                          style={{
                            background: t.done
                              ? "var(--line2)"
                              : "var(--lav)",
                          }}
                          title={t.title}
                        >
                          {t.title}
                        </div>
                      ))}

                      {/* Step Dues */}
                      {dayDues.slice(0, 2).map((du, idx) => (
                        <div
                          key={idx}
                          className={`cchip due ${
                            du.status === "overdue" ? "bad" : ""
                          }`}
                          title={`${du.order.orderNo}: ${du.stepName}`}
                        >
                          {du.order.orderNo}: {du.stepName}
                        </div>
                      ))}

                      {dayTasks.length + dayDues.length > 3 && (
                        <span className="more">
                          +{dayTasks.length + dayDues.length - 2} more
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Drawer (Right Side) */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>
                    {fd(selectedDate)}
                  </h3>
                  <small className="muted">
                    {selectedDate === today() ? "Today" : "Selected day"}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn sm"
                  onClick={() => {
                    setEditingTask({ date: selectedDate });
                    setTaskModal(true);
                  }}
                >
                  + Task
                </button>
              </div>

              {/* Tasks List for Day */}
              <div style={{ marginBottom: 16 }}>
                <b style={{ fontSize: 13, display: "block", marginBottom: 8 }}>
                  Tasks ({selItems.dayTasks.length})
                </b>
                {selItems.dayTasks.length === 0 ? (
                  <p className="hint">No tasks for this day.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {selItems.dayTasks.map((t) => (
                      <label
                        key={t.taskId || t.id}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 10,
                          padding: "8px 10px",
                          background: "var(--bg)",
                          borderRadius: 10,
                          cursor: "pointer",
                          fontSize: 13,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={!!t.done}
                          onChange={() =>
                            handleToggleTask(t.taskId || t.id, !t.done)
                          }
                          style={{ marginTop: 3, width: "auto" }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <b
                            style={{
                              textDecoration: t.done ? "line-through" : "none",
                            }}
                          >
                            {t.title}
                          </b>
                          <small
                            style={{
                              display: "block",
                              color: "var(--muted)",
                              fontSize: 11,
                            }}
                          >
                            {t.time ? `At ${t.time} · ` : ""}
                            {t.projectId ? `Project: ${t.projectId}` : "General"}
                          </small>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Pipeline Deadlines for Day */}
              <div>
                <b style={{ fontSize: 13, display: "block", marginBottom: 8 }}>
                  Project Deadlines ({selItems.dayDues.length})
                </b>
                {selItems.dayDues.length === 0 ? (
                  <p className="hint">No project steps due today.</p>
                ) : (
                  <ul className="dpl">
                    {selItems.dayDues.map((du, idx) => (
                      <li key={idx}>
                        <Link href={`/projects/${du.order.id || du.order.orderId}`}>
                          <b>
                            {du.order.orderNo} · {du.stepName}
                          </b>
                          <small>
                            {du.order.client?.name || "Unnamed client"}
                          </small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </Shell>

      {/* Task Modal */}
      {taskModal && (
        <TaskModal
          task={editingTask}
          projects={orders}
          members={members}
          defaultProjectId={editingTask?.projectId}
          onSave={handleSaveTask}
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
