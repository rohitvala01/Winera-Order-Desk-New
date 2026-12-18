"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import LuxuryDropdown from "./LuxuryDropdown";
import {
  STAGES,
  N,
  PL,
  PCOLOR,
  TEAM_COLOR,
  DEFAULT_PLAN,
} from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  progOf,
  rate,
  fd,
  fds,
  dayz,
  pad,
  initials,
  hue,
} from "@/lib/helpers";
import "@/styles/projects.css";

export default function OrdersView({
  orders = [],
  tasks = [],
  members = {},
  searchQuery = "",
  setSearchQuery,
  stageFilter = -1,
  setStageFilter,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
  canCreate = true,
  allProjects = true,
  onSelectOrder,
  onNewOrder,
}) {
  const [localActiveTab, setLocalActiveTab] = useState("open");
  const activeTab = propActiveTab !== undefined ? propActiveTab : localActiveTab;
  const setActiveTab = propSetActiveTab !== undefined ? propSetActiveTab : setLocalActiveTab;
  const [vmode, setVmode] = useState("board"); // "board" or "list"

  // Process rows
  const all = orders.map((o) => ({
    id: o.id || o.orderId,
    o,
    ci: cur(o),
    st: stateOf(o),
  }));

  const tabs = [
    ["open", "Open"],
    ["od", "Delayed"],
    ["hold", "On hold"],
    ["fin", "Handed over"],
    ["all", "All"],
  ];
  if (all.some((x) => x.st === "can")) {
    tabs.splice(4, 0, ["can", "Cancelled"]);
  }

  const inTab = (x, k) => {
    if (k === "all") return true;
    if (k === "open") return x.st !== "can" && x.st !== "fin";
    return x.st === k;
  };

  const q = (searchQuery || "").trim().toLowerCase();
  const rows = all.filter((x) => {
    if (!inTab(x, activeTab)) return false;
    if (vmode === "list" && stageFilter >= 0 && x.ci !== stageFilter) return false;
    if (!q) return true;
    const c = x.o.client || {};
    const s = x.o.site || {};
    const hay = [
      x.o.orderNo,
      c.name,
      c.contact,
      c.phone,
      s.project,
      s.city,
      s.state,
      x.o.salesPerson,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  rows.sort((a, b) => {
    const aOd = a.st === "od" ? 0 : 1;
    const bOd = b.st === "od" ? 0 : 1;
    if (aOd !== bOd) return aOd - bOd;
    const aDue = (curStep(a.o) || {}).due || "9";
    const bDue = (curStep(b.o) || {}).due || "9";
    return String(aDue).localeCompare(String(bDue));
  });

  function curStep(o) {
    const tl = timeline(o);
    const ci = cur(o);
    return ci < N ? tl.steps[ci] : null;
  }

  const openCount = all.filter((x) => inTab(x, "open")).length;
  const nOd = all.filter((x) => x.st === "od").length;

  const todayStr = new Date().toISOString().slice(0, 10);
  const tToday = tasks.filter((t) => t.date === todayStr && !t.done).length;

  let okCount = 0;
  let evCount = 0;
  all.forEach((x) => {
    if (x.st === "can") return;
    const p = perfOf(timeline(x.o));
    okCount += p.ok;
    evCount += p.ev;
  });
  const pct = evCount ? Math.round((okCount / evCount) * 100) : null;
  const rt = rate(pct);

  const getMemberName = (mid) => {
    if (members[mid]) return members[mid].name;
    return mid || "Team member";
  };

  // 10 columns for Kanban
  const colIndices =
    activeTab === "fin"
      ? [N]
      : activeTab === "all"
      ? [...Array(N).keys(), N]
      : [...Array(N).keys()];

  return (
    <div>
      {/* Page Header */}
      <div className="phead">
        <div className="ph-l">
          <span className="eyebrow">Order tracking</span>
          <h1>Project Pipeline</h1>
          <div className="frow">
            <div className="tabs-scroll">
              {tabs.map(([k, label]) => {
                const count = all.filter((x) => inTab(x, k)).length;
                const isAlert = k === "od" && count > 0 && activeTab !== k;
                return (
                  <button
                    key={k}
                    type="button"
                    className={`pill ${activeTab === k ? "on" : ""} ${
                      isAlert ? "alert" : ""
                    }`}
                    onClick={() => setActiveTab(k)}
                  >
                    {label}
                    <span className="cnt">{count}</span>
                  </button>
                );
              })}
            </div>

            <span className="vr" />

            <div className="tools-row">
              {/* View Mode Toggle */}
              <button
                type="button"
                className="circ"
                aria-pressed={vmode === "board"}
                title="Board view"
                onClick={() => setVmode("board")}
                style={{
                  background: vmode === "board" ? "var(--ink)" : undefined,
                  color: vmode === "board" ? "#fff" : undefined,
                }}
              >
                <Icon name="board" size={17} />
              </button>
              <button
                type="button"
                className="circ"
                aria-pressed={vmode === "list"}
                title="List view"
                onClick={() => setVmode("list")}
                style={{
                  background: vmode === "list" ? "var(--ink)" : undefined,
                  color: vmode === "list" ? "#fff" : undefined,
                }}
              >
                <Icon name="list" size={17} />
              </button>

              {/* Search Input */}
              <label className="searchp">
                <Icon name="search" size={16} />
                <input
                  id="q"
                  type="search"
                  placeholder="Search projects"
                  value={searchQuery}
                  onChange={(e) =>
                    setSearchQuery ? setSearchQuery(e.target.value) : null
                  }
                  aria-label="Search projects"
                />
              </label>

              {/* Step Filter (in list view) */}
              {vmode === "list" && (
                <LuxuryDropdown
                  id="fstep"
                  variant="pill"
                  ariaLabel="Filter by step"
                  value={stageFilter}
                  onChange={(val) =>
                    setStageFilter ? setStageFilter(Number(val)) : null
                  }
                  options={[
                    { value: -1, label: "Any step" },
                    ...STAGES.map((g, i) => ({
                      value: i,
                      label: `Step ${i + 1}: ${g.s}`,
                      sub: g.team,
                    })),
                  ]}
                />
              )}

              {/* New Project Button */}
              {canCreate && (
                <button
                  type="button"
                  className="btn dark"
                  onClick={onNewOrder}
                >
                  <Icon name="plus" size={16} />
                  New project
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Header Stats */}
        <div className="stats">
          <div className="stat">
            <span>Open projects</span>
            <b>{openCount}</b>
          </div>
          <div className={`stat ${nOd ? "bad" : ""}`}>
            <span>Delayed</span>
            <b>{nOd}</b>
          </div>
          <div className="stat">
            <span>Tasks today</span>
            <b>{tToday}</b>
          </div>
          <div className={`stat ${rt.c}`}>
            <span>Steps on time</span>
            <b>{pct == null ? "—" : `${pct}%`}</b>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="legend">
        <span>
          <i style={{ background: "#fff" }} />
          On track
        </span>
        <span>
          <i style={{ background: "var(--yel)" }} />
          Due within 2 days
        </span>
        <span>
          <i style={{ background: "var(--pink)" }} />
          Delayed
        </span>
        <span>
          <i style={{ background: "var(--grey)" }} />
          On hold
        </span>
        <span>
          <i style={{ background: "var(--lav)" }} />
          Handed over
        </span>
        <span>
          <i
            style={{
              background: "var(--red)",
              borderColor: "var(--red)",
            }}
          />
          Late step on progress bar
        </span>
      </div>

      {/* Main View Area */}
      {all.length === 0 ? (
        <div className="empty">
          <h3>No projects yet</h3>
          <p>
            {allProjects
              ? "Create the first project when a deal closes. Every step after that gets signed here."
              : "You have not been added to a project team yet."}
          </p>
          {canCreate && (
            <button type="button" className="btn dark" onClick={onNewOrder}>
              New project
            </button>
          )}
        </div>
      ) : vmode === "list" ? (
        rows.length ? (
          <div className="ltable">
            <div className="lrow lh">
              <span>Project</span>
              <span>Current step</span>
              <span>Progress</span>
              <span>Team</span>
              <span>Target</span>
            </div>
            {rows.map((x) => renderRow(x))}
          </div>
        ) : (
          <div className="empty">
            <h3>No matching projects</h3>
            <p>Try another tab, step or search.</p>
          </div>
        )
      ) : (
        /* Kanban Board View */
        <div className="boardwrap">
          <div className="board" style={{ "--cols": colIndices.length }}>
            {colIndices.map((ci) => {
              const isHandoverCol = ci === N;
              const g = isHandoverCol ? null : STAGES[ci];
              const items = rows.filter((x) => Math.min(x.ci, N) === ci);
              const color = isHandoverCol ? "var(--lav2)" : TEAM_COLOR[g.team];
              const headTitle = isHandoverCol ? "Handed over" : g.s;
              const headSub = isHandoverCol
                ? "Completed projects"
                : `${g.team} · ${dayz(DEFAULT_PLAN[ci])}`;

              return (
                <section key={ci} className="col" aria-label={headTitle}>
                  <div className="cbar" style={{ background: color }} />
                  <header className="ch">
                    <div>
                      {isHandoverCol ? (
                        <span className="cn">✓</span>
                      ) : (
                        <span className="cn">{pad(ci + 1)}</span>
                      )}
                      <b>{headTitle}</b>
                      <small>{headSub}</small>
                    </div>
                    <span className="cnt">{items.length}</span>
                  </header>

                  <div className="cl">
                    {items.length ? (
                      items.map((x) => renderCard(x))
                    ) : (
                      <div className="hatch">
                        {ci === 0 && activeTab === "open" && canCreate ? (
                          <button
                            type="button"
                            className="circ"
                            onClick={onNewOrder}
                            title="New project"
                            aria-label="New project"
                          >
                            <Icon name="plus" size={17} />
                          </button>
                        ) : (
                          <span>No projects</span>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  // Render Kanban Card
  function renderCard(x) {
    const o = x.o;
    const c = o.client || {};
    const s = o.site || {};
    const st = o.stages || {};
    const tl = timeline(o);
    const r = x.ci < N ? tl.steps[x.ci] : null;
    const pg = progOf(o);

    let tone = "white";
    let chip = null;
    if (x.st === "can") {
      tone = "grey";
      chip = <span className="chip">Cancelled</span>;
    } else if (x.st === "fin") {
      tone = "lav";
      chip = (
        <span className="chip ok">
          Done {fds(st.handover && st.handover.date)}
        </span>
      );
    } else if (x.st === "hold") {
      tone = "grey";
      chip = <span className="chip">On hold</span>;
    } else if (x.st === "od") {
      tone = "pink";
      chip =
        r && r.status === "overdue" ? (
          <span className="chip bad">Overdue {dayz(r.late)}</span>
        ) : (
          <span className="chip bad">Past target</span>
        );
    } else if (
      r &&
      (r.status === "today" || (r.status === "due" && -r.late <= 2))
    ) {
      tone = "yel";
      chip = (
        <span className="chip">
          {r.status === "today" ? "Due today" : `${dayz(-r.late)} left`}
        </span>
      );
    } else if (r && r.status === "due") {
      chip = <span className="chip">{dayz(-r.late)} left</span>;
    }

    const stIds =
      x.ci < N
        ? ((o.stepTeam || {})[STAGES[x.ci].k] || []).filter(
            (id) => members[id]
          )
        : [];
    const team = stIds.length
      ? stIds
      : (o.team || []).filter((id) => members[id]);
    const pk = (o.products || [])[0] || "other";
    const dueStr =
      x.st === "fin"
        ? `Handed over ${fds(st.handover && st.handover.date)}`
        : r && r.due
        ? `Due ${fds(r.due)}`
        : "";

    const where = [s.project, s.city].filter(Boolean).join(" · ");
    const leadMid = team.length ? team[0] : null;
    const leadName = leadMid ? getMemberName(leadMid) : o.salesPerson || "No team yet";

    return (
      <Link
        key={x.id}
        className={`pcard t-${tone}`}
        href={`/projects/${x.id}`}
        onClick={(e) => {
          if (onSelectOrder) {
            e.preventDefault();
            onSelectOrder(x.id);
          }
        }}
      >
        <div className="pc-top">
          <span className="pc-no">{o.orderNo}</span>
          <span
            className="pc-ic"
            style={{ color: PCOLOR[pk] || PCOLOR.other }}
            title={PL[pk] || "Other"}
          >
            <Icon name={pk} size={16} />
          </span>
        </div>

        <h3>{c.name || "Unnamed client"}</h3>
        {where && <p className="pc-sub">{where}</p>}

        {/* 10-step Segments Bar */}
        <div className="seg" aria-hidden="true">
          {tl.steps.map((stObj, idx) => {
            const isDoneStep = stObj.status === "done";
            const isLate =
              stObj.status === "overdue" ||
              (isDoneStep && stObj.late > 0);
            const isNext = idx === x.ci;
            const cls = isLate ? "l" : isDoneStep ? "f" : isNext ? "n" : "";
            return <i key={idx} className={cls} />;
          })}
        </div>

        <div className="pc-mid">
          <span className="pc-pct">{pg.pct}%</span>
          {chip}
        </div>

        <div className="pc-foot">
          {leadMid ? (
            <span
              className="av"
              style={{
                background: hue(leadMid),
                color: "#fff",
              }}
            >
              {initials(leadName)}
            </span>
          ) : (
            <span className="av ghost">
              <Icon name="user" size={14} />
            </span>
          )}
          <div>
            <b>{leadName}</b>
            <small>
              {team.length > 1 ? `+${team.length - 1} more · ` : ""}
              {dueStr}
            </small>
          </div>
        </div>
      </Link>
    );
  }

  // Render Table Row
  function renderRow(x) {
    const o = x.o;
    const c = o.client || {};
    const s = o.site || {};
    const st = o.stages || {};
    const tl = timeline(o);
    const r = x.ci < N ? tl.steps[x.ci] : null;
    const pg = progOf(o);

    let chip = null;
    if (x.st === "can") chip = <span className="chip">Cancelled</span>;
    else if (x.st === "fin")
      chip = (
        <span className="chip ok">
          Done {fds(st.handover && st.handover.date)}
        </span>
      );
    else if (x.st === "hold") chip = <span className="chip">On hold</span>;
    else if (x.st === "od")
      chip = (
        <span className="chip bad">
          {r && r.status === "overdue"
            ? `Overdue ${dayz(r.late)}`
            : "Past target"}
        </span>
      );
    else if (
      r &&
      (r.status === "today" || (r.status === "due" && -r.late <= 2))
    )
      chip = (
        <span className="chip warn">
          {r.status === "today" ? "Due today" : `${dayz(-r.late)} left`}
        </span>
      );

    const team = (o.team || []).filter((id) => members[id]);
    const where = [s.project, s.city].filter(Boolean).join(" · ");
    const stepLabel =
      x.ci >= N
        ? "Handed over"
        : `Step ${x.ci + 1}: ${STAGES[x.ci].s}`;
    const targetStr =
      x.st === "fin"
        ? fds(st.handover && st.handover.date)
        : o.handoverBy
        ? fds(o.handoverBy)
        : "—";

    return (
      <Link
        key={x.id}
        className={`lrow ${x.st === "od" ? "od" : ""}`}
        href={`/projects/${x.id}`}
        onClick={(e) => {
          if (onSelectOrder) {
            e.preventDefault();
            onSelectOrder(x.id);
          }
        }}
      >
        <div>
          <b>
            <span className="mono" style={{ marginRight: 6 }}>
              {o.orderNo}
            </span>{" "}
            {c.name || "Unnamed"}
          </b>
          <small>{where || "—"}</small>
        </div>

        <div>
          <b>{stepLabel}</b>
          <small>{chip || (r && r.due ? `Due ${fds(r.due)}` : "—")}</small>
        </div>

        <div className="lprog">
          <div className="pbar">
            <div
              className="pfill"
              style={{
                width: `${pg.pct}%`,
                background: x.st === "od" ? "var(--red)" : "var(--ink)",
              }}
            />
          </div>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
            {pg.pct}%
          </span>
        </div>

        <div>
          {team.length > 0 ? (
            <div style={{ display: "flex", gap: -4 }}>
              {team.slice(0, 3).map((mid) => (
                <span
                  key={mid}
                  className="av"
                  title={getMemberName(mid)}
                  style={{
                    background: hue(mid),
                    color: "#fff",
                    width: 24,
                    height: 24,
                    fontSize: 10,
                  }}
                >
                  {initials(getMemberName(mid))}
                </span>
              ))}
            </div>
          ) : (
            <small>{o.salesPerson || "—"}</small>
          )}
        </div>

        <div>
          <b>{targetStr}</b>
          <small>{x.st === "fin" ? "Completed" : "Target"}</small>
        </div>
      </Link>
    );
  }
}
