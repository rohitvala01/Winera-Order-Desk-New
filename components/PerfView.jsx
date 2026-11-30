"use client";

import { useState } from "react";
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
  const nFin = all.filter((x) => x.st === "fin").length;

  // Aggregate stats by team and by person
  const T = {};
  const P = {};
  const add = (M, k) => (M[k] = M[k] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 });

  for (const o of orders) {
    if (o.status === "cancelled") continue;
    timeline(o, config).steps.forEach((r) => {
      const g = STAGES[r.i];
      const d = (o.stages || {})[g.k];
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
  }

  const isTeam = perfBy !== "person";
  const rows = isTeam
    ? TEAMS.map((t) => [t, add(T, t)])
    : Object.entries(P).sort((a, b) => b[1].done - a[1].done);

  return (
    <main className="wrap">
      {/* Page Header */}
      <div className="phead">
        <div>
          <h1>Performance</h1>
          <p>How every step and team is doing against the timeline</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpis">
        <div className="kpi">
          <span>Open orders</span>
          <b>{open.length}</b>
          <small>In progress or on hold</small>
        </div>

        <div className={`kpi ${nOd ? "bad" : ""}`}>
          <span>Delayed</span>
          <b>{nOd}</b>
          <small>Step overdue or past target</small>
        </div>

        <div className={`kpi ${rt.c}`}>
          <span>Steps on time</span>
          <b>{avg == null ? "—" : `${avg}%`}</b>
          <small>{rt.l}</small>
        </div>

        <div className="kpi ok">
          <span>Handed over</span>
          <b>{nFin}</b>
          <small>Completed projects</small>
        </div>
      </div>

      {/* Pipeline: open orders waiting at each step */}
      <div className="card">
        <h4>Open orders waiting at each step</h4>
        <div className="pipewrap">
          <div className="pipe">
            {STAGES.map((s, i) => {
              const count = counts[i];
              return (
                <button
                  key={s.k}
                  data-act="gostep"
                  data-i={i}
                  className={count ? "" : "zero"}
                  onClick={() => onSelectStage && onSelectStage(i)}
                >
                  <span className="n">{pad(i + 1)}</span>
                  <span className="l">{s.s}</span>
                  <span className="c">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step performance Card matching Image 1 */}
      {all.length > 0 ? (
        <section className="card perfcard">
          <h4>
            Step performance
            <span className="seg">
              <button
                type="button"
                data-act="perfby"
                data-v="team"
                aria-pressed={isTeam}
                onClick={() => setPerfBy("team")}
              >
                By team
              </button>
              <button
                type="button"
                data-act="perfby"
                data-v="person"
                aria-pressed={!isTeam}
                onClick={() => setPerfBy("person")}
              >
                By person
              </button>
            </span>
          </h4>

          <p className="hint" style={{ margin: "-4px 0 10px" }}>
            A step is on time when it is done within its allowed days. A late
            step counts as poor.{" "}
            {isTeam
              ? "Overdue now = steps waiting past their due date today."
              : "Person = who signed the step."}
          </p>

          <div className="tblwrap">
            <table className="ptable">
              <thead>
                <tr>
                  <th>{isTeam ? "Team" : "Person"}</th>
                  <th className="n">Steps done</th>
                  <th className="n">On time</th>
                  <th className="n">Late</th>
                  <th className="n">Avg delay</th>
                  {isTeam && <th className="n">Overdue now</th>}
                  <th>On-time %</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={isTeam ? 8 : 7} className="muted">
                      No signed steps yet.
                    </td>
                  </tr>
                ) : (
                  rows.map(([k, a]) => {
                    const evVal = a.done + (isTeam ? a.od : 0);
                    const score = evVal ? Math.round((a.ok / evVal) * 100) : null;
                    const rowRt = rate(score);
                    const displayName = isTeam ? k : nm(k);

                    return (
                      <tr key={k}>
                        <td>{displayName}</td>
                        <td className={`n ${a.done ? "" : "zero"}`}>{a.done}</td>
                        <td className={`n ${a.ok ? "" : "zero"}`}>{a.ok}</td>
                        <td className={`n ${a.late ? "" : "zero"}`}>{a.late}</td>
                        <td className={`n ${a.late ? "" : "zero"}`}>
                          {a.late ? `${(a.lateDays / a.late).toFixed(1)} d` : "—"}
                        </td>
                        {isTeam && (
                          <td className={`n ${a.od ? "" : "zero"}`}>{a.od}</td>
                        )}
                        <td>
                          <div className="sc">
                            <div className="bar">
                              <i
                                className={rowRt.c}
                                style={{ width: `${score || 0}%` }}
                              />
                            </div>
                            <span className="mono">
                              {score == null ? "—" : `${score}%`}
                            </span>
                          </div>
                        </td>
                        <td className={rowRt.c ? `${rowRt.c}-t` : "muted"}>
                          <b>{rowRt.l}</b>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="empty">
          <h3>No orders yet</h3>
          <p className="muted">Performance appears once steps are signed.</p>
        </div>
      )}

      {/* Rules of Winera Order Desk */}
      <section className="rules" aria-label="Team rules">
        <div className="rule">
          <span className="n">1</span>
          <b>One file per order</b>
          Everything about the order lives here: client, items, value, promises, T&amp;C.
        </div>
        <div className="rule">
          <span className="n">2</span>
          <b>Sign your own step, same day</b>
          The person who did the work marks it done. Each step has allowed days; a late step turns red.
        </div>
        <div className="rule">
          <span className="n">3</span>
          <b>Check before you answer</b>
          Before replying to a client, open the order here. Use &ldquo;Client update&rdquo; so everyone sends the same status.
        </div>
        <div className="rule">
          <span className="n">4</span>
          <b>Log every client call</b>
          Add it under Activity as Client communication, so the next person knows what was said.
        </div>
      </section>
    </main>
  );
}
