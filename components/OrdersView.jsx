"use client";

import { useState } from "react";
import Icon from "./Icon";
import { STAGES, PL, PCOLOR } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  fd,
  dayz,
  isDone,
  nm,
  hue,
  initials,
} from "@/lib/helpers";

export default function OrdersView({
  orders = [],
  config,
  searchQuery = "",
  stageFilter = -1,
  setStageFilter,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
  onSelectOrder,
  onNewOrder,
}) {
  const [localActiveTab, setLocalActiveTab] = useState("open"); // open | od | hold | fin | can | all
  const activeTab = propActiveTab !== undefined ? propActiveTab : localActiveTab;
  const setActiveTab = propSetActiveTab !== undefined ? propSetActiveTab : setLocalActiveTab;
  const [vmode, setVmode] = useState("grid"); // grid | list

  // Map orders with computed state
  const all = orders.map((o) => ({
    id: o.id || o.orderId,
    o,
    ci: cur(o),
    st: stateOf(o),
  }));

  // Define tab list exactly matching original HTML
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

  // Filter orders matching tab, stage, and search query
  const filtered = all.filter((x) => {
    if (!inTab(x, activeTab)) return false;
    if (stageFilter >= 0 && x.ci !== stageFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const o = x.o;
      const c = o.client || {};
      const s = o.site || {};
      const hay = [
        o.orderNo,
        c.name,
        c.contact,
        c.phone,
        s.project,
        s.city,
        s.state,
        o.salesPerson,
        (o.products || []).map((p) => PL[p]).join(" "),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Sorting
  if (activeTab === "fin" || activeTab === "can") {
    filtered.sort((a, b) =>
      String(b.o.updatedAt || "").localeCompare(String(a.o.updatedAt || ""))
    );
  } else {
    filtered.sort(
      (a, b) =>
        (a.st === "od" ? 0 : 1) - (b.st === "od" ? 0 : 1) ||
        String(a.o.handoverBy || "9999").localeCompare(String(b.o.handoverBy || "9999"))
    );
  }

  const openCount = all.filter((x) => inTab(x, "open")).length;

  return (
    <main className="wrap">
      {/* Page Header */}
      <div className="phead">
        <div>
          <h1>Orders</h1>
          <p>
            {all.length
              ? `${openCount} open of ${all.length} order files`
              : "Every order file in one place"}
          </p>
        </div>

        <button
          className="fab"
          onClick={onNewOrder}
          aria-label="New order file"
          title="New order file"
        >
          <Icon name="plus" size={22} />
        </button>
      </div>

      {/* Tabs and Controls Bar */}
      <div className="ptabs" role="toolbar" aria-label="Filter orders">
        {tabs.map(([k, l]) => {
          const n = all.filter((x) => inTab(x, k)).length;
          const isActive = activeTab === k;
          const isAlert = k === "od" && n > 0;
          return (
            <button
              key={k}
              className={`tabb ${isActive ? "on" : ""} ${isAlert ? "alert" : ""}`}
              onClick={() => {
                setActiveTab(k);
                setStageFilter && setStageFilter(-1);
              }}
              aria-pressed={isActive}
            >
              <span>{l}</span>
              <span className="cnt">{n}</span>
            </button>
          );
        })}

        <span className="sp"></span>

        {/* Filter by Step Dropdown */}
        <label className="morebtn">
          <Icon name="sliders" size={16} />
          <select
            id="fstep"
            value={stageFilter}
            onChange={(e) => setStageFilter && setStageFilter(Number(e.target.value))}
            aria-label="Filter by step"
          >
            <option value="-1">Any step</option>
            {STAGES.map((g, i) => (
              <option key={g.k} value={i}>
                At step {i + 1}: {g.s}
              </option>
            ))}
          </select>
        </label>

        {/* View toggle (Grid / List) */}
        <div className="vt">
          <button
            type="button"
            aria-pressed={vmode === "grid"}
            onClick={() => setVmode("grid")}
            title="Card view"
          >
            <Icon name="grid" size={17} />
          </button>
          <button
            type="button"
            aria-pressed={vmode === "list"}
            onClick={() => setVmode("list")}
            title="List view"
          >
            <Icon name="list" size={17} />
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="empty">
          <h3>No matching orders</h3>
          <p className="muted">Try another tab, step or search.</p>
        </div>
      ) : vmode === "list" ? (
        /* List View */
        <div className="list">
          {filtered.map((x) => {
            const o = x.o;
            const c = o.client || {};
            const s = o.site || {};
            const st = o.stages || {};
            const tl = timeline(o, config);
            const pf = perfOf(tl);
            const cs = tl.steps[x.ci];

            let nowText;
            if (x.st === "fin") {
              nowText = (
                <>
                  Handed over on <b>{fd(st.handover && st.handover.date)}</b>
                </>
              );
            } else if (x.st === "can") {
              nowText = "Cancelled";
            } else {
              nowText = (
                <>
                  Next: <b>{STAGES[x.ci]?.todo}</b>{" "}
                  <span className="muted">· {STAGES[x.ci]?.team}</span> ·{" "}
                  {cs?.status === "overdue" ? (
                    <span className="due bad">Overdue by {dayz(cs.late)}</span>
                  ) : cs?.status === "today" ? (
                    <span className="due warn">Due today</span>
                  ) : (
                    <span className="due">Due {fd(cs?.due)}</span>
                  )}
                  {x.st === "hold" && <span className="pill hold ml-1.5">On hold</span>}
                </>
              );
            }

            return (
              <div
                key={x.id}
                className={`row ${x.st} cursor-pointer`}
                onClick={() => onSelectOrder(x.id)}
              >
                <div className="r-id">
                  <span className="ono">{o.orderNo}</span>
                  <b>{c.name || "Unnamed client"}</b>
                  <small>{[s.project, s.city].filter(Boolean).join(" · ") || "—"}</small>
                  <div className="pchips">
                    {(o.products || []).map((p) => (
                      <span key={p} className="pc">
                        {PL[p] || p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="r-prog">
                  <div className="mini">
                    {STAGES.map((g, i) => {
                      const d = st[g.k];
                      const cls =
                        d && d.st === "done"
                          ? "d"
                          : d && d.st === "na"
                          ? "na"
                          : i === x.ci
                          ? "c"
                          : "";
                      return <i key={g.k} className={cls} title={g.t} />;
                    })}
                  </div>
                  <div className="now">{nowText}</div>
                </div>

                <div className="r-meta">
                  <div className="tgt">
                    {o.handoverBy ? `Target ${fd(o.handoverBy)}` : "No target date"}
                  </div>
                  <small>{o.salesPerson || "—"}</small>
                  {pf.score != null && (
                    <small className={`${pf.rating.c}-t`}>
                      Performance {pf.score}% · {pf.rating.l}
                    </small>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Original HTML 1:1 Floating Circle Cards View */
        <div className="cards">
          {filtered.map((x) => {
            const o = x.o;
            const c = o.client || {};
            const s = o.site || {};
            const st = o.stages || {};
            const pk = (o.products || [])[0] || "other";
            const col = PCOLOR[pk] || PCOLOR.other;
            const tl = timeline(o, config);
            const pf = perfOf(tl);
            const doneN = STAGES.filter((g) => isDone(st[g.k])).length;
            const prog = Math.round((doneN / STAGES.length) * 100);

            let line2;
            if (x.st === "fin") {
              line2 = (
                <span className="ok-t">
                  Handed over {fd(st.handover && st.handover.date)}
                </span>
              );
            } else if (x.st === "can") {
              line2 = "Cancelled";
            } else {
              const r = tl.steps[x.ci];
              const sn = STAGES[x.ci]?.s || "";
              if (r.status === "overdue") {
                line2 = (
                  <span className="bad-t">
                    {sn} · overdue by {dayz(r.late)}
                  </span>
                );
              } else if (r.status === "today") {
                line2 = (
                  <span className="warn-t">{sn} · due today</span>
                );
              } else {
                line2 = `${sn} · ${dayz(-r.late)} left`;
              }
              if (x.st === "hold") {
                line2 = (
                  <>
                    {line2} · <span className="warn-t">on hold</span>
                  </>
                );
              }
            }

            const signers = [
              ...new Set(STAGES.map((g) => st[g.k] && st[g.k].by).filter(Boolean)),
            ];

            const flag =
              x.st === "od" ? (
                <span className="flag">Delayed</span>
              ) : x.st === "hold" ? (
                <span className="flag hold">On hold</span>
              ) : x.st === "fin" ? (
                <span className="flag fin">Done</span>
              ) : null;

            return (
              <div
                key={x.id}
                className={`ocard ${x.st} cursor-pointer`}
                onClick={() => onSelectOrder(x.id)}
              >
                {/* Floating Round Product Icon Badge */}
                <span
                  className="oicon"
                  style={{ "--c": col, background: col }}
                  title={PL[pk] || "Other"}
                >
                  <Icon name={pk} size={24} />
                </span>

                {/* Delayed / Hold / Done Flag */}
                {flag}

                {/* Order Number & Client Name */}
                <span className="ono">{o.orderNo}</span>
                <h3>{c.name || "Unnamed client"}</h3>

                {/* Location & Status lines with Target & Clock icons */}
                <div className="olines">
                  <div className="ol">
                    <Icon name="target" size={15} />
                    <span>{[s.project, s.city].filter(Boolean).join(" · ") || "—"}</span>
                  </div>
                  <div className="ol">
                    <Icon name="clock" size={15} />
                    <span>{line2}</span>
                  </div>
                </div>

                {/* Footer: Signed by, Progress %, On time % */}
                <div className="ofoot">
                  <div>
                    <span>Signed by</span>
                    <div className="avs">
                      {signers.length ? (
                        <>
                          {signers.slice(0, 3).map((uid) => (
                            <span
                              key={uid}
                              className="av"
                              style={{ background: hue(uid) }}
                              title={nm(uid)}
                            >
                              {initials(nm(uid))}
                            </span>
                          ))}
                          {signers.length > 3 && (
                            <span className="av more">+{signers.length - 3}</span>
                          )}
                        </>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span>Progress</span>
                    <b>{prog}%</b>
                  </div>

                  <div>
                    <span>On time</span>
                    <b className={pf.rating.c ? `${pf.rating.c}-t` : ""}>
                      {pf.score == null ? "—" : `${pf.score}%`}
                    </b>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
