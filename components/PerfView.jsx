"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { STAGES, TEAMS, TEAM_COLOR } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  rate,
  pad,
  nm,
  hue,
  initials,
} from "@/lib/helpers";
import "@/styles/performance.css";

export default function PerfView({
  orders = [],
  members = {},
  config,
  onSelectStage,
}) {
  const router = useRouter();
  const [perfBy, setPerfBy] = useState("team"); // "team" | "person"

  const all = useMemo(() => {
    return orders.map((o) => ({
      id: o.id || o.orderId,
      o,
      ci: cur(o),
      st: stateOf(o, config),
    }));
  }, [orders, config]);

  const inTab = (x, k) => {
    if (k === "all") return true;
    if (k === "open") return x.st !== "can" && x.st !== "fin";
    return x.st === k;
  };

  const open = useMemo(() => {
    return all.filter((x) => inTab(x, "open"));
  }, [all]);

  const counts = useMemo(() => {
    return STAGES.map((s, i) => open.filter((x) => x.ci === i).length);
  }, [open]);

  // Overall statistics
  const { avg, rt, nOd, nFin } = useMemo(() => {
    let ok = 0;
    let ev = 0;
    all.forEach((x) => {
      if (x.st === "can") return;
      const p = perfOf(timeline(x.o, config));
      ok += p.ok;
      ev += p.ev;
    });

    const average = ev ? Math.round((ok / ev) * 100) : null;
    const rating = rate(average);
    const delayedCount = all.filter((x) => x.st === "od").length;
    const handedOverCount = all.filter((x) => x.st === "fin").length;

    return {
      avg: average,
      rt: rating,
      nOd: delayedCount,
      nFin: handedOverCount,
    };
  }, [all, config]);

  // Aggregate stats by team and by person
  const { T, P } = useMemo(() => {
    const teamMap = {};
    const personMap = {};
    const add = (M, k) =>
      (M[k] = M[k] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 });

    TEAMS.forEach((t) => add(teamMap, t));

    all.forEach((x) => {
      if (x.st === "can") return;
      timeline(x.o, config).steps.forEach((r) => {
        const g = STAGES[r.i];
        if (!g) return;
        const d = (x.o.stages || {})[g.k];
        const signer = (d && d.by) || "";

        if (r.status === "ontime" || r.status === "late") {
          const targets = [add(teamMap, g.team)];
          if (signer) targets.push(add(personMap, signer));

          targets.forEach((a) => {
            a.done++;
            if (r.status === "ontime") {
              a.ok++;
            } else {
              a.late++;
              a.lateDays += r.late;
            }
          });
        } else if (r.status === "overdue") {
          add(teamMap, g.team).od++;
          if (signer) add(personMap, signer).od++;
        }
      });
    });

    return { T: teamMap, P: personMap };
  }, [all, config]);

  const isTeam = perfBy === "team";

  const rows = useMemo(() => {
    if (isTeam) {
      return TEAMS.map((t) => [t, T[t] || { done: 0, ok: 0, late: 0, lateDays: 0, od: 0 }]);
    }
    return Object.entries(P).sort((a, b) => b[1].done - a[1].done);
  }, [isTeam, T, P]);

  const handleStageClick = (stageIdx) => {
    if (onSelectStage) {
      onSelectStage(stageIdx);
    } else {
      router.push(`/projects?stage=${stageIdx}`);
    }
  };

  const getMemberName = (idOrName) => {
    if (!idOrName) return "—";
    if (members[idOrName]?.name) return members[idOrName].name;
    return nm(idOrName);
  };

  return (
    <div>
      {/* Performance Head */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Timeline</span>
          <h1>Performance</h1>
          <p className="sub">
            How every step, team and person is doing against the allowed days.
          </p>
        </div>

        <div className="stats">
          <div className="stat">
            <span>Open projects</span>
            <b>{open.length}</b>
          </div>
          <div className={`stat ${nOd > 0 ? "bad" : ""}`}>
            <span>Delayed</span>
            <b>{nOd}</b>
          </div>
          <div className={`stat ${rt.c}`}>
            <span>Steps on time</span>
            <b>{avg == null ? "—" : `${avg}%`}</b>
          </div>
          <div className="stat ok">
            <span>Handed over</span>
            <b>{nFin}</b>
          </div>
        </div>
      </div>

      {/* 10-Step Pipeline Flow Card */}
      <div className="card">
        <h4>Open projects waiting at each step</h4>
        <div className="pipe">
          {STAGES.map((s, i) => {
            const cnt = counts[i];
            return (
              <button
                key={s.k}
                type="button"
                className={cnt === 0 ? "zero" : ""}
                onClick={() => handleStageClick(i)}
                title={`Filter projects at Step ${i + 1}: ${s.s}`}
              >
                <span className="n">{pad(i + 1, 2)}</span>
                <span className="l">{s.s}</span>
                <span className="c">{cnt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Performance Breakdown Card */}
      <section className="card">
        <h4>
          <span>Step performance</span>
          <span className="segc">
            <button
              type="button"
              aria-pressed={isTeam}
              onClick={() => setPerfBy("team")}
            >
              By team
            </button>
            <button
              type="button"
              aria-pressed={!isTeam}
              onClick={() => setPerfBy("person")}
            >
              By person
            </button>
          </span>
        </h4>
        <p className="hint">
          A step is on time when it is done within its allowed days. A late step counts as poor.{" "}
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
                  <td
                    colSpan={isTeam ? 8 : 7}
                    className="text-center text-[#6f6e69] py-6"
                  >
                    No signed steps yet.
                  </td>
                </tr>
              ) : (
                rows.map(([key, a]) => {
                  const ev = a.done + (isTeam ? a.od : 0);
                  const score = ev ? Math.round((a.ok / ev) * 100) : null;
                  const itemRt = rate(score);
                  const avgDelay = a.late
                    ? `${(a.lateDays / a.late).toFixed(1)} d`
                    : "—";

                  return (
                    <tr key={key}>
                      <td>
                        {isTeam ? (
                          <span style={{ display: "inline-flex", alignItems: "center" }}>
                            <span
                              style={{
                                display: "inline-block",
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                background: TEAM_COLOR[key] || "#151515",
                                marginRight: 8,
                                flexShrink: 0,
                              }}
                            />
                            {key}
                          </span>
                        ) : (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <span
                              className="av sm"
                              style={{ backgroundColor: hue(key) }}
                            >
                              {initials(getMemberName(key))}
                            </span>
                            {getMemberName(key)}
                          </span>
                        )}
                      </td>
                      <td className={`n ${a.done === 0 ? "zero" : ""}`}>
                        {a.done}
                      </td>
                      <td className={`n ${a.ok === 0 ? "zero" : ""}`}>{a.ok}</td>
                      <td className={`n ${a.late === 0 ? "zero" : ""}`}>{a.late}</td>
                      <td className={`n ${a.late === 0 ? "zero" : ""}`}>
                        {avgDelay}
                      </td>
                      {isTeam && (
                        <td className={`n ${a.od === 0 ? "zero" : ""}`}>
                          {a.od}
                        </td>
                      )}
                      <td>
                        <div className="sc">
                          <div className="bar">
                            <i
                              className={itemRt.c}
                              style={{ width: `${score || 0}%` }}
                            />
                          </div>
                          <span className="mono">
                            {score == null ? "—" : `${score}%`}
                          </span>
                        </div>
                      </td>
                      <td className={itemRt.c ? `${itemRt.c}-t` : "muted"}>
                        <b>{itemRt.l}</b>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Rules Section */}
      <section className="rules" aria-label="Team rules">
        <div className="rule">
          <span className="n">1</span>
          <b>One file per project</b>
          Client, items, promises, team, tasks and T&amp;C live in one place.
        </div>
        <div className="rule">
          <span className="n">2</span>
          <b>Sign your own step, same day</b>
          Each step has allowed days. A late step turns red and counts as poor.
        </div>
        <div className="rule">
          <span className="n">3</span>
          <b>Set the next step&apos;s days</b>
          When you sign, confirm how many days the next team gets.
        </div>
        <div className="rule">
          <span className="n">4</span>
          <b>Check before you answer</b>
          Open the project and use Client update so everyone gives the same status.
        </div>
      </section>
    </div>
  );
}
