import {
  STAGES,
  N,
  DEFAULT_PLAN,
  MONTHS,
  ROLES,
  TAB_KEYS,
  PERM_KEYS,
  STEP_KEYS,
  DEMO_NAMES,
  AVCOL,
  STATE_LABEL,
} from "./constants.js";

export function nextOrderNo(orders) {
  const y = new Date().getFullYear();
  const pre = `WIN-${y}-`;
  let max = 0;
  const list = Array.isArray(orders) ? orders : Object.values(orders || {});
  for (const o of list) {
    if (o?.orderNo && o.orderNo.startsWith(pre)) {
      const n = parseInt(o.orderNo.slice(pre.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  }
  return pre + pad(max + 1, 3);
}

export const pad = (n, w = 2) => String(n).padStart(w, "0");

export const ymdOf = (d) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export function today() {
  return ymdOf(new Date());
}

export function fd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  if (!m) return "—";
  return Number(m[3]) + " " + MONTHS[Number(m[2]) - 1] + " " + m[1];
}

export function fds(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? Number(m[3]) + " " + MONTHS[Number(m[2]) - 1] : "—";
}

export function fdt(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return "—";
  let h = d.getHours();
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return (
    d.getDate() +
    " " +
    MONTHS[d.getMonth()] +
    " " +
    d.getFullYear() +
    ", " +
    h +
    ":" +
    pad(d.getMinutes()) +
    " " +
    ap
  );
}

export function ago(iso) {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + " min ago";
  const h = Math.round(m / 60);
  if (h < 24) return h + " h ago";
  const d = Math.round(h / 24);
  if (d < 31) return d + (d === 1 ? " day ago" : " days ago");
  return fd(new Date(t).toISOString());
}

export const num = (v) =>
  v === "" || v == null || isNaN(Number(v)) ? null : Number(v);

export const isDone = (d) => !!d && (d.st === "done" || d.st === "na");

export function cur(o) {
  const st = o.stages || {};
  for (let i = 0; i < STAGES.length; i++) {
    if (!isDone(st[STAGES[i].k])) return i;
  }
  return STAGES.length;
}

export function finished(o) {
  return cur(o) >= STAGES.length;
}

export function overdue(o, config) {
  if (o.status === "cancelled" || finished(o)) return false;
  if (o.handoverBy && o.handoverBy < today()) return true;
  const c = curStep(o, config);
  return !!(c && c.status === "overdue");
}

export function stateOf(o, config) {
  if (o.status === "cancelled") return "can";
  if (finished(o)) return "fin";
  if (o.status === "hold") return "hold";
  if (overdue(o, config)) return "od";
  return "act";
}

export const dayz = (n) => n + (Math.abs(n) === 1 ? " day" : " days");

export function ymd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function addDays(s, n) {
  const a = ymd(s);
  if (!a) return "";
  return new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)).toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  const x = ymd(a),
    y = ymd(b);
  if (!x || !y) return 0;
  return Math.round(
    (Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000
  );
}

export function localYmd(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return "";
  return ymdOf(d);
}

/* Plans saved before the Custom Clearance step existed have 9 entries: insert its default days */
export function normPlan(p) {
  return Array.isArray(p) && p.length === N - 1
    ? p.slice(0, 5).concat([DEFAULT_PLAN[5]], p.slice(5))
    : p;
}

export function validPlan(p) {
  return (
    Array.isArray(p) &&
    p.length === N &&
    p.every((n) => num(n) != null && Number(n) >= 0)
  );
}

export function defaultPlan(config) {
  const p = normPlan(config && config.planDays);
  return validPlan(p) ? p.map(Number) : DEFAULT_PLAN.slice();
}

export function planOf(o, config) {
  const p = normPlan(o && o.plan);
  return validPlan(p) ? p.map(Number) : defaultPlan(config);
}

export function chain(start, plan) {
  let s = start || today();
  return plan.map((d) => {
    s = addDays(s, d);
    return s;
  });
}

export function timeline(o, config) {
  const plan = planOf(o, config),
    st = (o && o.stages) || {},
    t = today();
  let start = (o && o.dealDate) || localYmd(o && o.createdAt) || t,
    found = false,
    end = "";

  const steps = STAGES.map((g, i) => {
    const d = st[g.k],
      due = addDays(start, plan[i]);
    const r = {
      i,
      k: g.k,
      days: plan[i],
      start,
      due,
      status: "future",
      late: 0,
      doneOn: "",
    };

    if (d && d.st === "done") {
      r.doneOn = d.date || localYmd(d.at) || due;
      r.late = daysBetween(due, r.doneOn);
      r.status = r.late > 0 ? "late" : "ontime";
      start = r.doneOn;
      end = r.doneOn;
    } else if (d && d.st === "na") {
      r.status = "na";
      r.doneOn = d.date || localYmd(d.at) || start;
      start = r.doneOn;
      end = r.doneOn;
    } else if (!found) {
      found = true;
      r.late = daysBetween(due, t);
      if (r.late > 0) r.status = "overdue";
      else if (due === t) r.status = "today";
      else r.status = "due";
      start = due;
      end = due;
    } else {
      r.status = "future";
      start = due;
      end = due;
    }
    return r;
  });

  const total = plan.reduce((a, b) => a + b, 0);
  return { steps, end, total, plan };
}

export function rate(score) {
  if (score == null) return { l: "No data yet", c: "" };
  if (score >= 90) return { l: "Good", c: "ok" };
  if (score >= 70) return { l: "Average", c: "warn" };
  return { l: "Poor", c: "bad" };
}

export function perfOf(tl) {
  let done = 0,
    ok = 0,
    late = 0,
    lateDays = 0,
    od = 0;
  (tl.steps || []).forEach((r) => {
    if (r.status === "ontime") {
      done++;
      ok++;
    } else if (r.status === "late") {
      done++;
      late++;
      lateDays += r.late;
    } else if (r.status === "overdue") {
      od++;
    }
  });
  const ev = done + od;
  const score = ev ? Math.round((ok / ev) * 100) : null;
  const rating = rate(score);
  return { ok, late, lateDays, od, done, ev, score, rating };
}

export function curStep(o, config) {
  const tl = timeline(o, config);
  const ci = cur(o);
  return tl.steps[ci] || null;
}

export function tlineHTML(r) {
  if (!r || r.status === "na") return "";
  const a = "Allowed " + dayz(r.days);
  if (r.status === "ontime")
    return `${a} · Due ${fd(r.due)} · Done ${fd(r.doneOn)}`;
  if (r.status === "late")
    return `${a} · Due ${fd(r.due)} · Done ${fd(r.doneOn)} · Late by ${dayz(r.late)}`;
  if (r.status === "overdue")
    return `${a} · Started ${fd(r.start)} · Due ${fd(r.due)} · Overdue by ${dayz(r.late)}`;
  if (r.status === "today")
    return `${a} · Started ${fd(r.start)} · Due today`;
  if (r.status === "due")
    return `${a} · Started ${fd(r.start)} · Due ${fd(r.due)} · ${dayz(-r.late)} left`;
  return `${a} · Expected by ${fd(r.due)}`;
}

export function nm(uid, membersMap = {}) {
  if (!uid) return "Team member";
  if (membersMap[uid] && membersMap[uid].name) return membersMap[uid].name;
  if (DEMO_NAMES[uid]) return DEMO_NAMES[uid];
  if (!/^m\d+$/.test(uid) && !/^u\d+$/.test(uid)) return uid;
  return "Team member";
}

export function mname(mid, membersMap = {}) {
  const m = membersMap[mid];
  return m ? m.name || "Unnamed" : DEMO_NAMES[mid] || "Removed user";
}

export function hue(id) {
  let h = 0;
  const s = String(id || "x");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVCOL[h % AVCOL.length];
}

export function initials(n) {
  const w = String(n || "")
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/[\s.]+/)
    .filter(Boolean);
  return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
}

export function roleLabel(m) {
  if (!m) return "";
  const r = ROLES[m.role];
  return r ? r.l : "Custom";
}

export function roleTeam(m) {
  const r = roleLabel(m);
  return m && m.team && m.team !== r ? r + " · " + m.team : r;
}

export function presetOf(role) {
  const r = ROLES[role] || ROLES.custom;
  const set = (keys, on) =>
    Object.fromEntries(keys.map((k) => [k, on.indexOf(k) >= 0]));
  return {
    tabs: set(TAB_KEYS, r.tabs),
    perms: set(PERM_KEYS, r.perms),
    steps: set(STEP_KEYS, r.steps),
  };
}

export const TONES = ["pink", "lav", "yel", "mint", "peach", "sky"];

export function taskSort(a, b) {
  return (
    (a.done ? 1 : 0) - (b.done ? 1 : 0) ||
    String(a.date || "").localeCompare(String(b.date || "")) ||
    String(a.time || "").localeCompare(String(b.time || ""))
  );
}

export function toneFor(pid) {
  if (!pid) return "grey";
  let h = 0;
  for (let i = 0; i < pid.length; i++) h = (h * 31 + pid.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

export function keyDates(param) {
  const o = param && param.o ? param.o : param;
  const st = (o && o.stages) || {};
  const out = [];
  const td = today();
  if (!o || o.status === "cancelled" || (param && param.st === "can")) return out;
  const ci = param && param.ci != null ? param.ci : cur(o);
  STAGES.forEach((g, i) => {
    const d = st[g.k];
    if (!d || d.st !== "done") return;
    g.f.forEach((fl) => {
      if (!fl.d) return;
      const v = (d.f || {})[fl.k];
      if (!ymd(v)) return;
      const ui = fl.until ? STAGES.findIndex((s) => s.k === fl.until) : -1;
      const pending = ui >= 0 && ci <= ui;
      out.push({
        date: String(v).slice(0, 10),
        label: fl.cal || fl.l,
        step: i,
        pending,
        late: pending && String(v).slice(0, 10) < td,
      });
    });
  });
  return out;
}

export function todayChecks(orders = [], tasks = [], config = null) {
  const td = today();
  const G = new Map();
  const add = (x, text, bad) => {
    if (!G.has(x.id)) G.set(x.id, { x, items: [], bad: false });
    const g = G.get(x.id);
    g.items.push({ text, bad });
    if (bad) g.bad = true;
  };

  const list = orders.map((o) => ({
    id: o.id || o.orderId,
    o,
    ci: cur(o),
    st: stateOf(o, config),
  }));

  list.forEach((x) => {
    if (x.st === "fin" || x.st === "can") return;
    const r = curStep(x.o, config);
    if (r && x.st !== "hold") {
      if (r.status === "overdue")
        add(x, `Step ${r.i + 1} ${STAGES[r.i].s} overdue by ${dayz(r.late)}`, true);
      else if (r.status === "today")
        add(x, `Step ${r.i + 1} ${STAGES[r.i].s} due today`, false);
    }
    const kd = keyDates(x.o);
    kd.forEach((k) => {
      if (k.date === td) add(x, `${k.label} today`, false);
      else if (k.late) add(x, `${k.label} was ${fds(k.date)}, not done yet`, true);
    });
  });

  const other = [];
  tasks.forEach((t) => {
    if (t.done || (t.date && t.date > td)) return;
    const isLate = t.date && t.date < td;
    const txt = (isLate ? "Overdue task: " : "Task: ") + t.title + (t.time && !isLate ? " · " + t.time : "");
    if (t.projectId) {
      const x = list.find((item) => item.id === t.projectId);
      if (x && x.st !== "can") {
        add(x, txt, isLate);
      }
    } else {
      other.push(t);
    }
  });

  const resList = [...G.values()].sort(
    (a, b) =>
      (b.bad ? 1 : 0) - (a.bad ? 1 : 0) ||
      String(a.x.o.orderNo).localeCompare(String(b.x.o.orderNo))
  );

  return { list: resList, other };
}

export function progOf(o) {
  const st = (o && o.stages) || {};
  const n = STAGES.filter((g) => isDone(st[g.k])).length;
  return { n, pct: Math.round((n / STAGES.length) * 100) };
}

export function fieldVal(val, fl) {
  if (val === undefined || val === null || val === "") return "";
  if (Array.isArray(val)) return val.filter(Boolean).join(", ");
  if (fl && fl.d) return fd(val);
  return String(val);
}

export function inr(n) {
  const num = Number(n);
  if (isNaN(num)) return "₹0";
  return "₹" + num.toLocaleString("en-IN");
}

export function nowText(o, ci) {
  if (!o || ci >= STAGES.length) return "";
  const st = o.stages || {};
  const F = (k) => (st[k] && st[k].f) || {};
  switch (STAGES[ci]?.k) {
    case "deal":
      return "Your order is being processed";
    case "pi":
      return "Proforma invoice is being prepared";
    case "vendor":
      return "Order is being placed with the factory";
    case "mfg":
      return (
        "Manufacturing in progress" +
        (F("vendor").readyBy ? ", expected ready by " + fd(F("vendor").readyBy) : "")
      );
    case "shipped":
      return "Manufacturing done, shipment being arranged";
    case "warehouse":
      return (
        "In transit to India" +
        (F("shipped").eta ? ", ETA " + fd(F("shipped").eta) : "")
      );
    case "dispatch":
      return "Dispatch to your site is being arranged";
    case "install":
      return (
        "On the way to your site" +
        (F("dispatch").deliveryBy ? ", expected delivery " + fd(F("dispatch").deliveryBy) : "")
      );
    case "handover":
      return (
        "Installation in progress" +
        (F("install").doneBy ? ", expected completion " + fd(F("install").doneBy) : "")
      );
    default:
      return "";
  }
}

export function clientUpdate(o) {
  if (!o) return "";
  const st = o.stages || {},
    ci = cur(o),
    c = o.client || {},
    s = o.site || {};
  const L = [];
  L.push("Hello " + (c.contact || c.name || "Sir / Madam") + ",", "");
  L.push(
    "Status update for your order " +
      (o.orderNo || "") +
      (s.project
        ? " (" + s.project + (s.city ? ", " + s.city : "") + ")"
        : s.city
        ? " (" + s.city + ")"
        : "") +
      " from Winera International:",
    ""
  );
  STAGES.forEach((g) => {
    const d = st[g.k];
    if (d && d.st === "done") L.push("✅ " + (g.client || g.t) + " – " + fd(d.date));
  });
  if (o.status === "hold" && ci < STAGES.length) L.push("⏸️ Order is currently on hold");
  else if (ci < STAGES.length) L.push("➡️ Now: " + nowText(o, ci));
  if (ci < STAGES.length && o.handoverBy) L.push("🎯 Target handover: " + fd(o.handoverBy));
  if (ci >= STAGES.length && st.handover && st.handover.f && st.handover.f.warranty)
    L.push("🛡️ Warranty starts: " + fd(st.handover.f.warranty));
  L.push(
    "",
    "For any query, please contact " + (o.salesPerson || "your Winera coordinator") + ".",
    "– Team Winera International"
  );
  return L.join("\n");
}

export const generateClientUpdate = clientUpdate;

export function paymentsOf(logs = []) {
  return (logs || []).filter((l) => l.type === "payment");
}

export function total(order) {
  return (order?.items || []).reduce((acc, it) => acc + (Number(it.qty) || 1), 0);
}


