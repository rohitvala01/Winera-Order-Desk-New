"use client";

import { useState } from "react";
import Link from "next/link";
import { STAGES, TEAMS } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  rate,
  pad,
  nm,
} from "@/lib/helpers";
import "@/styles/performance.css";

export default function PerfView({ orders = [], config, onSelectStage }) {
  const [perfBy, setPerfBy] = useState("team"); // "team" | "person"

  const all = orders.map((o) => ({
    id: o.id || o.orderId,
    o,
    ci: cur(o),
    st: stateOf(o),
  }));

  const inTab = (x, k) => {
    if (k === "all") return true;
    if (k === "open") return x.st !== "can" && x.st !== "fin";
    return x.st === k;
  };

  const open = all.filter((x) => inTab(x, "open"));
  const counts = STAGES.map((s, i) => open.filter((x) => x.ci === i).length);

  let ok = 0;
  let ev = 0;
  all.forEach((x) => {
    if (x.st === "can") return;
    const p = perfOf(timeline(x.o, config));
    ok += p.ok;
    ev += p.ev;
  });

  const avg = ev ? Math.round((ok / ev) * 100) : null;
  const rt = rate(avg);
  const nOd = all.filter((x) => x.st === "od").length;

  // Aggregate stats by team and by person
  const T = {};
  const P = {};
  const add = (M, k) =>
    (M[k] = M[k] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 });

  for (const o of orders) {
    if (o.status === "can") continue;
    timeline(o, config).steps.forEach((r) => {
      const g = STAGES[r.i];
      if (!g) return;
      const d = (o.stages || {})[g.k];
      if (r.status === "done") {
        const isLate = r.late > 0;
        [add(T, g.team), add(P, (d && d.by) || "")].forEach((a) => {
          a.done++;
          if (!isLate) a.ok++;
          else {
            a.late++;
            a.lateDays += r.late;
          }
        });
      } else if (r.status === "overdue") {
        add(T, g.team).od++;
        add(P, (d && d.by) || "").od++;
      }
    });
  }

  const rows =
    perfBy === "team"
      ? TEAMS.map((k) => [k, T[k] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 }])
      : Object.keys(P)
          .filter(Boolean)
          .sort((a, b) => nm(a).localeCompare(nm(b)))
          .map((k) => [nm(k), P[k]]);

  return (
    <div>
      {/* Performance Head */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Analytics</span>
          <h1>Team Performance</h1>
          <p className="sub">
            Track on-time signing across all 10 stages of the pipeline.
          </p>
        </div>

        <div className="stats">
          <div className="stat">
            <span>Steps evaluated</span>
            <b>{ev}</b>
          </div>
          <div className={`stat ${rt.c}`}>
            <span>On-time rate</span>
            <b>{avg == null ? "—" : `${avg}%`}</b>
          </div>
          <div className={`stat ${nOd ? "bad" : ""}`}>
            <span>Overdue now</span>
            <b>{nOd}</b>
          </div>
        </div>
      </div>

      {/* 10-Step Pipeline Flow */}
      <div className="card" style={{ marginBottom: 18 }}>
        <h4 style={{ marginBottom: 10, fontSize: 14 }}>
          Open orders waiting at each step
        </h4>
        <div className="pipe">
          {STAGES.map((s, i) => {
            const cnt = counts[i];
            return (
              <button
                key={s.k}
                type="button"
                className={cnt === 0 ? "zero" : ""}
                onClick={() => onSelectStage && onSelectStage(i)}
                title={`Filter orders at step ${i + 1}: ${s.s}`}
              >
                <span className="n">{pad(i + 1)}</span>
                <span className="l">{s.s}</span>
                <span className="c">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Breakdown Card */}
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Step performance
            </h3>
            <p className="hint">
              A step is on time when it is done within its allowed days. A late step
              counts as poor.
            </p>
          </div>

          <div className="segc">
            <button
              type="button"
              aria-pressed={perfBy === "team"}
              onClick={() => setPerfBy("team")}
            >
              By team
            </button>
            <button
              type="button"
              aria-pressed={perfBy === "person"}
              onClick={() => setPerfBy("person")}
            >
              By person
            </button>
          </div>
        </div>

        <table className="ptable">
          <thead>
            <tr>
              <th>{perfBy === "team" ? "Team" : "Person"}</th>
              <th className="n">Steps done</th>
              <th className="n">On time</th>
              <th className="n">Late</th>
              <th className="n">Avg delay</th>
              <th className="n">Overdue now</th>
              <th>On-time %</th>
              <th>Rating</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, s]) => {
              const totalDone = s.done;
              const pct = totalDone ? Math.round((s.ok / totalDone) * 100) : null;
              const r = rate(pct);
              const avgDelay = s.late
                ? `${(s.lateDays / s.late).toFixed(1)} d`
                : "—";

              return (
                <tr key={label}>
                  <td>
                    <b>{label}</b>
                  </td>
                  <td className={`n ${totalDone === 0 ? "zero" : ""}`}>
                    {totalDone}
                  </td>
                  <td className={`n ${s.ok === 0 ? "zero" : ""}`}>{s.ok}</td>
                  <td className={`n ${s.late === 0 ? "zero" : "bad-t"}`}>
                    {s.late}
                  </td>
                  <td className="n">{avgDelay}</td>
                  <td className={`n ${s.od === 0 ? "zero" : "bad-t"}`}>
                    {s.od}
                  </td>
                  <td>
                    <div className="sc">
                      <div className="bar">
                        <i
                          className={r.c}
                          style={{ width: pct == null ? 0 : `${pct}%` }}
                        />
                      </div>
                      <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                        {pct == null ? "—" : `${pct}%`}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`chip ${r.c}`}>{r.l}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Rules Grid */}
      <div className="rules">
        <div className="rule">
          <span className="n">1</span>
          <b>One file per order</b>
          Everything about the order lives here: client, items, value, promises, and T&amp;C.
        </div>
        <div className="rule">
          <span className="n">2</span>
          <b>Sign your own step, same day</b>
          The person who did the work marks it done. Each step has allowed days; a late step turns red.
        </div>
        <div className="rule">
          <span className="n">3</span>
          <b>Check before you answer</b>
          Before replying to a client, open the order here. Everyone sends the same status.
        </div>
        <div className="rule">
          <span className="n">4</span>
          <b>Log every client call</b>
          Add it under Activity as Client communication, so the next person knows what was said.
        </div>
      </div>
    </div>
  );
}
