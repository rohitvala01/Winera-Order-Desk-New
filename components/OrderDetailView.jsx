"use client";

import Icon from "./Icon";
import { STAGES, PL, STATE_LABEL, NOTE_TYPES } from "@/lib/constants";
import {
  cur,
  stateOf,
  timeline,
  perfOf,
  curStep,
  fd,
  fdt,
  inr,
  total,
  num,
  nm,
  fieldVal,
  dayz,
  pad,
  paymentsOf,
} from "@/lib/helpers";

export default function OrderDetailView({
  order,
  logs = [],
  config,
  onBack,
  onEditOrder,
  onOpenClientUpdate,
  onOpenOrderFile,
  onOpenTimelineModal,
  onOpenStageModal,
  onOpenNaModal,
  onOpenReopenModal,
  onOpenPaymentModal,
  onOpenNoteModal,
  onDeletePayment,
  onDeleteLog,
  onDeleteOrder,
}) {
  const c = order.client || {};
  const s = order.site || {};
  const st = order.stages || {};
  const ci = cur(order);
  const state = stateOf(order);
  const tl = timeline(order, config);
  const pf = perfOf(tl);
  const cs = curStep(order, config);

  const pays = paymentsOf(logs);
  const paid = pays.reduce((a, p) => a + (num(p.amount) || 0), 0);
  const tot = total(order);
  const balance = Math.max(0, tot - paid);

  const fin = state === "fin";
  const lateEnd = !fin && order.handoverBy && tl.end > order.handoverBy;

  return (
    <main className="wrap">
      {/* Breadcrumb */}
      <div className="crumb">
        <button onClick={onBack}>← All orders</button>
      </div>

      {/* Detail Header */}
      <section className="dhead">
        <div>
          <span className="ono">{order.orderNo}</span>{" "}
          <span className={`pill ${state}`}>{STATE_LABEL[state]}</span>
          <h1>{c.name || "Unnamed client"}</h1>
          <p>
            {[s.project, [s.city, s.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—"}
            {order.salesPerson ? ` · Sales: ${order.salesPerson}` : ""}
            {order.handoverBy && !fin ? ` · Target handover ${fd(order.handoverBy)}` : ""}
          </p>
        </div>

        <div className="dact">
          <button className="btn dark" onClick={onOpenClientUpdate}>
            Client update
          </button>
          <button className="btn" onClick={onOpenOrderFile}>
            Order file
          </button>
          <button className="btn" onClick={onEditOrder}>
            Edit order
          </button>
        </div>
      </section>

      {/* Visual 9-stage tracker */}
      <div className="trackwrap">
        <div className="track">
          {tl.steps.map((r, i) => {
            const g = STAGES[i];
            let cls = "";
            let dt = "";

            if (r.status === "ontime") {
              cls = "d";
              dt = "✓ " + fd(r.doneOn);
            } else if (r.status === "late") {
              cls = "d late";
              dt = fd(r.doneOn) + " · +" + r.late + "d";
            } else if (r.status === "na") {
              cls = "na";
              dt = "N/A";
            } else if (r.status === "overdue") {
              cls = "c od";
              dt = "Overdue +" + r.late + "d";
            } else if (r.status === "today") {
              cls = "c";
              dt = "Due today";
            } else if (r.status === "due") {
              cls = "c";
              dt = "Due " + fd(r.due);
            } else {
              dt = "By " + fd(r.due);
            }

            return (
              <div key={g.k} className={`tc ${cls}`}>
                <div className="n">{pad(i + 1)}</div>
                <div className="l">{g.s}</div>
                <div className="dt">{dt}</div>
                <div className="dy">{r.status === "na" ? "\u00A0" : dayz(r.days)}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Performance strip */}
      <div className="perf">
        <div>
          <span>Performance</span>
          <b className={pf.rating.c ? `${pf.rating.c}-t` : ""}>
            {pf.score == null ? "—" : `${pf.score}% · ${pf.rating.l}`}
          </b>
          <small>
            {pf.score == null
              ? "Shows after the first step is signed"
              : `${pf.ok} of ${pf.ev} steps on time`}
          </small>
        </div>

        <div>
          <span>Current step</span>
          {fin ? (
            <b className="ok-t">Completed</b>
          ) : order.status === "cancelled" ? (
            <b>Cancelled</b>
          ) : cs ? (
            <b className={cs.status === "overdue" ? "bad-t" : cs.status === "today" ? "warn-t" : ""}>
              {cs.status === "overdue"
                ? `Overdue by ${dayz(cs.late)}`
                : cs.status === "today"
                ? "Due today"
                : `${dayz(-cs.late)} left`}
            </b>
          ) : (
            <b>—</b>
          )}
          <small>
            {fin
              ? "All steps completed"
              : cs
              ? `${STAGES[cs.i]?.s} · due ${fd(cs.due)}`
              : ""}
          </small>
        </div>

        <div>
          <span>{fin ? "Handed over" : "Planned handover"}</span>
          <b className={lateEnd ? "bad-t" : ""}>{fd(tl.end)}</b>
          <small>
            {tl.total}-day plan
            {order.handoverBy ? ` · target ${fd(order.handoverBy)}` : ""}
            {lateEnd ? " · after target" : ""}
          </small>
        </div>

        <div>
          <button className="btn sm" onClick={onOpenTimelineModal}>
            Edit timeline
          </button>
        </div>
      </div>

      {/* 2-Column Detail Grid */}
      <div className="dgrid">
        {/* Left Column: 9 Stage Cards */}
        <section>
          <h2 className="colhead">Order progress · signed steps</h2>
          <div className="steps">
            {STAGES.map((g, i) => {
              const r = tl.steps[i];
              const d = st[g.k];
              const done = d && d.st === "done";
              const na = d && d.st === "na";
              const isCurrent = i === ci && !fin && order.status !== "cancelled";
              const isOverdue = isCurrent && r.status === "overdue";

              let articleClass = "stage";
              if (done) articleClass += r && r.status === "late" ? " d lt" : " d";
              else if (na) articleClass += " na";
              else if (isCurrent) articleClass += isOverdue ? " c odc" : " c";
              else articleClass += " f";

              return (
                <article key={g.k} className={articleClass}>
                  <div className="sn">{pad(i + 1)}</div>

                  <div>
                    {/* Header */}
                    <div className="sh">
                      <h3>{g.t}</h3>
                      <span className="team">{g.team}</span>
                    </div>

                    {/* Stage Done View */}
                    {done && (
                      <>
                        <dl className="kv">
                          <div>
                            <dt>{g.dl}</dt>
                            <dd>{fd(d.date)}</dd>
                          </div>
                          {g.f.map((fl) => {
                            const val = (d.f || {})[fl.k];
                            const disp = fieldVal(fl, val);
                            if (!disp) return null;
                            const isMono =
                              fl.k === "tracking" ||
                              fl.k === "piNo" ||
                              fl.k === "vendorInv" ||
                              fl.k === "lr";
                            return (
                              <div key={fl.k}>
                                <dt>
                                  {fl.l}
                                  {fl.i ? <em>internal</em> : null}
                                </dt>
                                <dd className={isMono ? "mono" : ""}>{disp}</dd>
                              </div>
                            );
                          })}
                        </dl>

                        {/* Timeline Information BELOW the fields */}
                        {r.status === "ontime" && (
                          <div className="tline">
                            Allowed {dayz(r.days)} · Due {fd(r.due)} · Done {fd(r.doneOn)}{" "}
                            <span className="badge ok">On time</span>
                          </div>
                        )}
                        {r.status === "late" && (
                          <div className="tline">
                            Allowed {dayz(r.days)} · Due {fd(r.due)} · Done {fd(r.doneOn)}{" "}
                            <span className="badge bad">Late by {dayz(r.late)} · Poor</span>
                          </div>
                        )}

                        {d.note && <p className="note">{d.note}</p>}

                        <div className="stamp">
                          <b>✓ SIGNED</b> {nm(d.by)} · {fdt(d.at)}
                        </div>

                        {d.ea && (
                          <span className="edited">
                            Details edited by {nm(d.eb)} · {fdt(d.ea)}
                          </span>
                        )}

                        <div className="sact">
                          <button
                            className="btn sm"
                            onClick={() => onOpenStageModal(g.k, "edit")}
                          >
                            Edit details
                          </button>
                          <button
                            className="btn sm ghost"
                            onClick={() => onOpenReopenModal(g.k)}
                          >
                            Reopen step
                          </button>
                        </div>
                      </>
                    )}

                    {/* Stage N/A View */}
                    {na && (
                      <>
                        {d.note && <p className="note">{d.note}</p>}
                        <div className="stamp">
                          <b>NOT APPLICABLE</b> {nm(d.by)} · {fdt(d.at)}
                        </div>
                        <div className="sact">
                          <button
                            className="btn sm ghost"
                            onClick={() => onOpenReopenModal(g.k)}
                          >
                            Reopen step
                          </button>
                        </div>
                      </>
                    )}

                    {/* Stage Current / Open View */}
                    {isCurrent && (
                      <>
                        <p className="wait">
                          Waiting for <b>{g.team}</b>: {g.todo.toLowerCase()}.
                          {order.status === "hold" && (
                            <span className="pill hold ml-2">Order on hold</span>
                          )}
                        </p>

                        {r.status === "overdue" && (
                          <div className="tline">
                            Allowed {dayz(r.days)} · Started {fd(r.start)} · Due {fd(r.due)}{" "}
                            <span className="badge bad">Overdue by {dayz(r.late)}</span>
                          </div>
                        )}
                        {r.status === "today" && (
                          <div className="tline">
                            Allowed {dayz(r.days)} · Started {fd(r.start)}{" "}
                            <span className="badge warn">Due today</span>
                          </div>
                        )}
                        {r.status === "due" && (
                          <div className="tline">
                            Allowed {dayz(r.days)} · Started {fd(r.start)} · Due {fd(r.due)}{" "}
                            <span className="badge">{dayz(-r.late)} left</span>
                          </div>
                        )}

                        {d && d.st === "open" && d.ra && (
                          <span className="edited">
                            Reopened by {nm(d.ro)} · {fdt(d.ra)}
                          </span>
                        )}

                        <div className="sact">
                          <button
                            className="btn primary"
                            onClick={() => onOpenStageModal(g.k, "sign")}
                          >
                            Sign &amp; mark done
                          </button>
                          <button
                            className="btn ghost"
                            onClick={() => onOpenNaModal(g.k)}
                          >
                            Not applicable
                          </button>
                        </div>
                      </>
                    )}

                    {/* Future Stage View */}
                    {!done && !na && !isCurrent && (
                      <div className="tline">
                        Allowed {dayz(r.days)} · Expected by {fd(r.due)}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Right Column: Aside Cards Matching Image 1 */}
        <aside>
          {/* Project file Card */}
          <div className="card">
            <h4>
              <span>Project file</span>
              <button className="linkbtn" onClick={onEditOrder}>
                Edit
              </button>
            </h4>

            <dl className="info">
              {c.contact && (
                <>
                  <dt>Contact</dt>
                  <dd>{c.contact}</dd>
                </>
              )}
              {c.phone && (
                <>
                  <dt>Phone</dt>
                  <dd>{c.phone}</dd>
                </>
              )}
              {c.email && (
                <>
                  <dt>Email</dt>
                  <dd>{c.email}</dd>
                </>
              )}
              {c.gst && (
                <>
                  <dt>GST no.</dt>
                  <dd>{c.gst}</dd>
                </>
              )}
              {c.billing && (
                <>
                  <dt>Billing</dt>
                  <dd>{c.billing}</dd>
                </>
              )}
              <dt>Site</dt>
              <dd>{[s.address, s.city, s.state].filter(Boolean).join(", ") || "—"}</dd>

              {s.area ? (
                <>
                  <dt>Area</dt>
                  <dd>{s.area} sq ft</dd>
                </>
              ) : null}

              {order.dealDate && (
                <>
                  <dt>Deal date</dt>
                  <dd>{fd(order.dealDate)}</dd>
                </>
              )}

              {order.handoverBy && (
                <>
                  <dt>Target</dt>
                  <dd>{fd(order.handoverBy)}</dd>
                </>
              )}

              {order.createdAt && (
                <>
                  <dt>Created</dt>
                  <dd>
                    {nm(order.createdBy)} · {fd(order.createdAt)}
                  </dd>
                </>
              )}
            </dl>

            {/* Product Chips */}
            {(order.products || []).length > 0 && (
              <div className="pchips" style={{ marginTop: "10px" }}>
                {order.products.map((p) => (
                  <span key={p} className="pc">
                    {PL[p] || p}
                  </span>
                ))}
              </div>
            )}

            {/* Equipment Items List */}
            {(order.items || []).filter((it) => it.name).length > 0 && (
              <>
                <div className="sub">Items</div>
                <div className="tblwrap">
                  <table className="items">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Vendor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(order.items || [])
                        .filter((it) => it.name)
                        .map((it, idx) => (
                          <tr key={idx}>
                            <td>
                              {it.name}
                              {it.note && (
                                <>
                                  <br />
                                  <span className="muted text-xs">{it.note}</span>
                                </>
                              )}
                            </td>
                            <td className="q">{it.qty}</td>
                            <td>{it.vendor || "—"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* Promised to client */}
            {order.promises && (
              <>
                <div className="sub">Promised to client</div>
                <div className="promise">{order.promises}</div>
              </>
            )}
          </div>

          {/* Payments Card */}
          <div className="card">
            <h4>
              <span>Payments</span>
              <button className="linkbtn" onClick={onOpenPaymentModal}>
                + Add payment
              </button>
            </h4>

            <div className="money">
              <div>
                <span>Order value incl. GST</span>
                <b>{inr(tot || null)}</b>
              </div>
              <div>
                <span>Received</span>
                <b>{inr(paid)}</b>
              </div>
              <div className={`bal ${tot && balance <= 0 ? "zero" : ""}`}>
                <span>Balance</span>
                <b>{tot ? inr(balance) : "—"}</b>
              </div>
            </div>

            {order.value && num(order.value.amount) != null && (
              <p className="hint" style={{ margin: "-4px 0 8px" }}>
                {inr(order.value.amount)} + GST {order.value.gst || 0}%
              </p>
            )}

            {pays.length > 0 ? (
              <ul className="plist">
                {pays.map((p) => (
                  <li key={p.id}>
                    <div>
                      {p.ptype || "Payment"} · {p.mode || ""}{" "}
                      {p.ref ? `· ${p.ref}` : ""}
                      <small>
                        {fd(p.date)} · entered by {nm(p.by)}
                      </small>
                    </div>
                    <div>
                      <span className="amt">{inr(p.amount)}</span>{" "}
                      <button
                        className="linkbtn ml-2 text-rose-600"
                        onClick={() => onDeletePayment(p.id)}
                        aria-label="Remove payment"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hint">No payments entered yet.</p>
            )}
          </div>

          {/* Activity Feed Card */}
          <div className="card">
            <h4>
              <span>Activity</span>
              <button className="linkbtn" onClick={onOpenNoteModal}>
                + Add note
              </button>
            </h4>

            {logs.length === 0 ? (
              <p className="hint">No activity yet.</p>
            ) : (
              <ul className="feed">
                {logs.map((l) => {
                  let dot = "";
                  let tag = null;
                  let textNode = <span className="t">{l.text || ""}</span>;

                  if (
                    l.type === "stage" ||
                    l.type === "na" ||
                    l.type === "reopen" ||
                    l.type === "created"
                  ) {
                    dot = "stage";
                  }
                  if (l.type === "note") {
                    dot = l.kind === "client" ? "client" : l.kind === "issue" ? "issue" : "";
                    tag = (
                      <span className={`ktag ${l.kind || "client"}`}>
                        {NOTE_TYPES[l.kind] || "Note"}
                      </span>
                    );
                  }
                  if (l.type === "payment") {
                    dot = "pay";
                    textNode = (
                      <span className="t">
                        Payment entered: <b>{inr(l.amount)}</b> · {l.ptype || ""} ·{" "}
                        {l.mode || ""} ({fd(l.date)})
                      </span>
                    );
                  }

                  return (
                    <li key={l.id}>
                      <span className={`dot ${dot ? "d-" + dot : ""}`}></span>
                      <div>
                        {tag}
                        {textNode}
                        <small>
                          {nm(l.by)} · {fdt(l.at)}
                        </small>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Terms & Conditions Card Matching Original HTML */}
          <div className="card">
            <h4>
              <span>Terms &amp; conditions</span>
              <button className="linkbtn" onClick={onEditOrder}>
                Change
              </button>
            </h4>

            {(!order.tnc || order.tnc.length === 0) && !order.extraTerms ? (
              <p className="hint">No T&amp;C attached to this order.</p>
            ) : (
              <>
                {(order.tnc || []).map((sec, idx) => (
                  <details key={sec.key || idx} className="tn" open>
                    <summary>{sec.title}</summary>
                    <ol>
                      {String(sec.text || "")
                        .split("\n")
                        .filter((x) => x.trim())
                        .map((line, lIdx) => (
                          <li key={lIdx}>{line}</li>
                        ))}
                    </ol>
                  </details>
                ))}

                {order.extraTerms && (
                  <details className="tn" open>
                    <summary>Order-specific terms</summary>
                    <ol>
                      {String(order.extraTerms)
                        .split("\n")
                        .filter((x) => x.trim())
                        .map((line, lIdx) => (
                          <li key={lIdx}>{line}</li>
                        ))}
                    </ol>
                  </details>
                )}
              </>
            )}
          </div>

          {/* Danger Zone */}
          <div className="card">
            <h4>Danger zone</h4>
            <button className="btn danger sm w-full" onClick={onDeleteOrder}>
              Delete this order file
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
