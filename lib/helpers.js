import { STAGES, DEFAULT_PLAN, MONTHS, STATE_LABEL, DEMO_NAMES, AVCOL, PL } from "./constants.js";

export const pad = (n, w = 2) => String(n).padStart(w, "0");

export function today() {
  const d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

export function fd(s) {
  if (!s) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
  if (!m) return "—";
  return Number(m[3]) + " " + MONTHS[Number(m[2]) - 1] + " " + m[1];
}

export function fdt(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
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

export const num = (v) => (v === "" || v == null || isNaN(Number(v)) ? null : Number(v));

export const inr = (v) =>
  num(v) == null ? "—" : "₹" + Number(v).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const isDone = (d) => !!d && (d.st === "done" || d.st === "na");

export function cur(o) {
  const st = o.stages || {};
  for (let i = 0; i < STAGES.length; i++) {
    if (!isDone(st[STAGES[i].k])) return i;
  }
  return STAGES.length;
}

export function total(o) {
  const v = num(o.value && o.value.amount) || 0;
  const g = num(o.value && o.value.gst) || 0;
  return Math.round(v + (v * g) / 100);
}

export function finished(o) {
  return cur(o) >= STAGES.length;
}

export function overdue(o) {
  if (o.status === "cancelled" || finished(o)) return false;
  if (o.handoverBy && o.handoverBy < today()) return true;
  const c = curStep(o);
  return !!(c && c.status === "overdue");
}

export function stateOf(o) {
  if (o.status === "cancelled") return "can";
  if (finished(o)) return "fin";
  if (o.status === "hold") return "hold";
  if (overdue(o)) return "od";
  return "act";
}

export function nm(id) {
  if (!id) return "Team member";
  return DEMO_NAMES[id] || "Team member";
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
  return Math.round((Date.UTC(y[0], y[1] - 1, y[2]) - Date.UTC(x[0], x[1] - 1, x[2])) / 86400000);
}

export function localYmd(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d.getTime())) return "";
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

export function validPlan(p) {
  return Array.isArray(p) && p.length === STAGES.length && p.every((n) => num(n) != null && Number(n) >= 0);
}

export function defaultPlan(config) {
  const p = config && config.planDays;
  return validPlan(p) ? p.map(Number) : DEFAULT_PLAN.slice();
}

export function planOf(o, config) {
  return validPlan(o.plan) ? o.plan.map(Number) : defaultPlan(config);
}

export function timeline(o, config) {
  const plan = planOf(o, config);
  const st = o.stages || {};
  const t = today();
  let start = o.dealDate || localYmd(o.createdAt) || t;
  let found = false;
  let end = "";

  const steps = STAGES.map((g, i) => {
    const d = st[g.k];
    const due = addDays(start, plan[i]);
    const r = { i, k: g.k, days: plan[i], start, due, status: "future", late: 0, doneOn: "" };

    if (d && d.st === "done") {
      r.doneOn = d.date || localYmd(d.at) || due;
      r.late = daysBetween(due, r.doneOn);
      r.status = r.late > 0 ? "late" : "ontime";
      start = r.doneOn;
      end = r.doneOn;
    } else if (d && d.st === "na") {
      r.status = "na";
      r.due = "";
    } else if (!found && o.status !== "cancelled") {
      found = true;
      r.late = daysBetween(due, t);
      r.status = r.late > 0 ? "overdue" : r.late === 0 ? "today" : "due";
      start = r.late > 0 ? t : due;
      end = start;
    } else {
      start = due;
      end = due;
    }
    return r;
  });

  return { steps, plan, end, total: plan.reduce((a, b) => a + b, 0) };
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
    od = 0;
  tl.steps.forEach((r) => {
    if (r.status === "ontime") {
      done++;
      ok++;
    } else if (r.status === "late") {
      done++;
      late++;
    } else if (r.status === "overdue") {
      od = 1;
    }
  });
  const ev = done + od;
  const score = ev ? Math.round((ok / ev) * 100) : null;
  return { done, ok, late, od, ev, score, rating: rate(score) };
}

export function curStep(o, config) {
  return timeline(o, config).steps.find((r) => r.status === "overdue" || r.status === "today" || r.status === "due") || null;
}

export function fieldVal(fl, v) {
  if (v === undefined || v === null || v === "") return "";
  if (fl.d) return fd(v);
  if (fl.n) return inr(v);
  return String(v);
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

export function paymentsOf(logs = []) {
  return logs
    .filter((l) => l.type === "payment")
    .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
}

export function nowText(o, ci) {
  const st = o.stages || {};
  const F = (k) => (st[k] && st[k].f) || {};
  if (ci >= STAGES.length) return "";
  switch (STAGES[ci].k) {
    case "deal":
      return "Your order is being processed";
    case "pi":
      return "Proforma invoice is being prepared";
    case "vendor":
      return "Order is being placed with the factory";
    case "mfg":
      return "Manufacturing in progress" + (F("vendor").readyBy ? ", expected ready by " + fd(F("vendor").readyBy) : "");
    case "shipped":
      return "Manufacturing done, shipment being arranged";
    case "warehouse":
      return "In transit to India" + (F("shipped").eta ? ", ETA " + fd(F("shipped").eta) : "");
    case "dispatch":
      return "Dispatch to your site is being arranged";
    case "install":
      return "On the way to your site" + (F("dispatch").deliveryBy ? ", expected delivery " + fd(F("dispatch").deliveryBy) : "");
    case "handover":
      return "Installation in progress" + (F("install").doneBy ? ", expected completion " + fd(F("install").doneBy) : "");
  }
  return "";
}

export function generateClientUpdate(o) {
  const st = o.stages || {};
  const ci = cur(o);
  const c = o.client || {};
  const s = o.site || {};
  const L = [];
  L.push("Hello " + (c.contact || c.name || "Sir / Madam") + ",", "");
  L.push(
    "Status update for your order " +
      o.orderNo +
      (s.project ? " (" + s.project + (s.city ? ", " + s.city : "") + ")" : s.city ? " (" + s.city + ")" : "") +
      " from Winera International:",
    ""
  );
  STAGES.forEach((g) => {
    const d = st[g.k];
    if (d && d.st === "done") L.push("✅ " + g.client + " – " + fd(d.date));
  });
  if (o.status === "hold" && ci < STAGES.length) L.push("⏸️ Order is currently on hold");
  else if (ci < STAGES.length) L.push("➡️ Now: " + nowText(o, ci));
  if (ci < STAGES.length && o.handoverBy) L.push("🎯 Target handover: " + fd(o.handoverBy));
  if (ci >= STAGES.length && st.handover && st.handover.f && st.handover.f.warranty)
    L.push("🛡️ Warranty starts: " + fd(st.handover.f.warranty));
  L.push("", "For any query, please contact " + (o.salesPerson || "your Winera coordinator") + ".", "– Team Winera International");
  return L.join("\n");
}
