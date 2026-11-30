"use client";

import { useState } from "react";
import { STAGES, PL, STATE_LABEL, NOTE_TYPES } from "@/lib/constants";
import {
  fd,
  fdt,
  inr,
  total,
  num,
  paymentsOf,
  timeline,
  perfOf,
  stateOf,
  finished,
  nm,
  fieldVal,
} from "@/lib/helpers";

export function OrderFileModal({ order, logs = [], config, onClose }) {
  const [clientCopy, setClientCopy] = useState(false);

  if (!order) return null;

  const co = config?.company || {};
  const c = order.client || {};
  const s = order.site || {};
  const st = order.stages || {};
  const pays = paymentsOf(logs);
  const paid = pays.reduce((a, p) => a + (num(p.amount) || 0), 0);
  const tot = total(order);

  const tl = timeline(order, config);
  const pf = perfOf(tl);

  const tst = (r) =>
    ({
      ontime: "On time",
      late: `Late +${r.late}d`,
      overdue: `Overdue +${r.late}d`,
      today: "Due today",
      due: "Pending",
      future: "Pending",
      na: "N/A",
    }[r.status]);

  const items = (order.items || []).filter((it) => it.name);
  const noteLogs = clientCopy
    ? []
    : logs.filter((l) => l.type === "note").slice().reverse();

  let secNum = 0;

  const handleDownload = () => {
    // Generate standalone printable HTML matching original fileModal download
    const title = `${order.orderNo || "order"} ${clientCopy ? "Client Copy" : "Order File"}`;
    const fname = `${(order.orderNo || "order").replace(/[^A-Za-z0-9-]+/g, "-")}${
      clientCopy ? "_Client-copy" : "_Order-file"
    }.html`;

    const docEl = document.querySelector(".doc");
    if (!docEl) return;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #e9ecef; font: 13px/1.45 'Segoe UI', Arial, Helvetica, sans-serif; color: #111; }
    .doc { max-width: 820px; margin: 0 auto; background: #fff; padding: 36px 40px; }
    .hd { display: flex; justify-content: space-between; gap: 20px; border-bottom: 3px solid #111; padding-bottom: 14px; }
    .hd h1 { margin: 0; font-size: 20px; font-weight: 700; color: #111; }
    .hd p { margin: 2px 0; color: #444; font-size: 12px; }
    .tt { text-align: right; }
    .tt b { display: block; font-size: 22px; letter-spacing: .06em; font-weight: 700; }
    .tt .no { font-family: Consolas, monospace; font-size: 14px; }
    .tt .tag { display: inline-block; border: 1px solid #111; padding: 2px 6px; font-size: 10px; letter-spacing: .1em; margin-top: 4px; font-weight: 700; }
    .tt p { margin: 4px 0 0; font-size: 11px; color: #666; }
    h2 { font-size: 12.5px; letter-spacing: .12em; text-transform: uppercase; margin: 22px 0 8px; border-bottom: 1px solid #bbb; padding-bottom: 4px; font-weight: 700; color: #111; }
    table { width: 100%; border-collapse: collapse; }
    .kv th { text-align: left; width: 150px; color: #555; font-weight: 600; padding: 3px 8px 3px 0; vertical-align: top; border: 0; }
    .kv td { padding: 3px 0; white-space: pre-wrap; border: 0; color: #111; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .gt th, .gt td { border: 1px solid #bbb; padding: 5px 7px; text-align: left; vertical-align: top; }
    .gt th { background: #f1f3f5; font-size: 11.5px; color: #333; font-weight: 600; }
    .gt td.r { text-align: right; font-family: Consolas, monospace; }
    .gt td.bad { color: #b8262f; font-weight: 700; }
    .gt tr.p td { color: #888; }
    .gt tr.na td { color: #888; font-style: italic; }
    .gt small { color: #666; font-size: 11px; }
    .gt .nt { color: #555; font-style: italic; margin-top: 3px; }
    .box { border-left: 3px solid #111; padding: 6px 10px; background: #f6f6f6; white-space: pre-wrap; font-size: 13px; }
    ol { margin: 4px 0 10px; padding-left: 20px; }
    li { margin-bottom: 3px; }
    .tsh { font-weight: 700; margin-top: 10px; font-size: 13px; }
    .sig { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 44px; }
    .sig .ln { border-top: 1px solid #111; margin-top: 46px; padding-top: 6px; font-size: 12px; line-height: 1.4; }
    .ft { margin-top: 24px; font-size: 11px; color: #777; border-top: 1px solid #ddd; padding-top: 8px; }
    .pb { position: sticky; top: 0; text-align: center; padding: 10px; background: #111; }
    .pb button { font: 600 14px Arial, sans-serif; padding: 8px 18px; border-radius: 6px; border: 0; cursor: pointer; background: #fff; color: #111; }
    @media print {
      body { background: #fff; }
      .doc { padding: 0; max-width: none; }
      .pb { display: none; }
      h2 { break-after: avoid; }
      tr { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="pb"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="doc">${docEl.innerHTML}</div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="ov"
      onClick={(e) => e.target.classList.contains("ov") && onClose()}
    >
      <div className="modal wide" role="dialog" aria-modal="true">
        {/* Modal Header */}
        <div className="mh">
          <span className="mnum">{order.orderNo}</span>
          <h2>Order file</h2>
          <p>
            Internal copy has everything. Client copy hides vendor details, internal
            fields and notes.
          </p>
        </div>

        {/* Modal Body */}
        <div className="mb">
          {/* Segmented control: Internal copy vs Client copy */}
          <div className="seg" id="fKind" style={{ marginBottom: "12px" }}>
            <button
              type="button"
              data-c="0"
              aria-pressed={!clientCopy}
              onClick={() => setClientCopy(false)}
            >
              Internal copy
            </button>
            <button
              type="button"
              data-c="1"
              aria-pressed={clientCopy}
              onClick={() => setClientCopy(true)}
            >
              Client copy
            </button>
          </div>

          {/* Paper Document Preview */}
          <div className="preview" id="fPrev">
            <div className="doc">
              {/* Header */}
              <div className="hd">
                <div>
                  <h1>{co.name || "Winera International Pvt. Ltd."}</h1>
                  <p>{co.address || "Surat, Gujarat"}</p>
                  <p>{[co.phone, co.web].filter(Boolean).join(" · ") || "winera.in"}</p>
                </div>
                <div className="tt">
                  <b>ORDER FILE</b>
                  <div className="no">{order.orderNo}</div>
                  <span className="tag">
                    {clientCopy ? "CLIENT COPY" : "INTERNAL COPY"}
                  </span>
                  <p>Generated {fdt(new Date().toISOString())}</p>
                </div>
              </div>

              {/* 1. Client & Site */}
              <h2>{++secNum}. CLIENT &amp; SITE</h2>
              <div className="two">
                <table className="kv">
                  <tbody>
                    <tr>
                      <th>Client</th>
                      <td>{c.name || "—"}</td>
                    </tr>
                    {c.contact ? (
                      <tr>
                        <th>Contact person</th>
                        <td>{c.contact}</td>
                      </tr>
                    ) : null}
                    {c.phone ? (
                      <tr>
                        <th>Phone</th>
                        <td>{c.phone}</td>
                      </tr>
                    ) : null}
                    {c.email ? (
                      <tr>
                        <th>Email</th>
                        <td>{c.email}</td>
                      </tr>
                    ) : null}
                    {c.gst ? (
                      <tr>
                        <th>GST no.</th>
                        <td>{c.gst}</td>
                      </tr>
                    ) : null}
                    {c.billing ? (
                      <tr>
                        <th>Billing address</th>
                        <td>{c.billing}</td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>

                <table className="kv">
                  <tbody>
                    {s.project ? (
                      <tr>
                        <th>Project</th>
                        <td>{s.project}</td>
                      </tr>
                    ) : null}
                    <tr>
                      <th>Site address</th>
                      <td>
                        {[s.address, s.city, s.state].filter(Boolean).join(", ") ||
                          "—"}
                      </td>
                    </tr>
                    {s.area ? (
                      <tr>
                        <th>Area</th>
                        <td>{s.area} sq ft</td>
                      </tr>
                    ) : null}
                    {(order.products || []).length > 0 ? (
                      <tr>
                        <th>Product lines</th>
                        <td>
                          {order.products.map((p) => PL[p] || p).join(", ")}
                        </td>
                      </tr>
                    ) : null}
                    {order.salesPerson ? (
                      <tr>
                        <th>Sales person</th>
                        <td>{order.salesPerson}</td>
                      </tr>
                    ) : null}
                    {order.dealDate ? (
                      <tr>
                        <th>Deal date</th>
                        <td>{fd(order.dealDate)}</td>
                      </tr>
                    ) : null}
                    {order.handoverBy ? (
                      <tr>
                        <th>Target handover</th>
                        <td>{fd(order.handoverBy)}</td>
                      </tr>
                    ) : null}
                    <tr>
                      <th>Status</th>
                      <td>{STATE_LABEL[stateOf(order)]}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 2. Items */}
              {items.length > 0 && (
                <>
                  <h2>{++secNum}. ITEMS</h2>
                  <table className="gt">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Item</th>
                        <th>Qty</th>
                        {!clientCopy && <th>Vendor</th>}
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((it, i) => (
                        <tr key={i}>
                          <td>{i + 1}</td>
                          <td>{it.name}</td>
                          <td className="r">{it.qty}</td>
                          {!clientCopy && <td>{it.vendor || "—"}</td>}
                          <td>{it.note || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {/* 3. Commercials */}
              <h2>{++secNum}. COMMERCIALS</h2>
              <table className="kv">
                <tbody>
                  {order.value && num(order.value.amount) != null && (
                    <tr>
                      <th>Order value excl. GST</th>
                      <td>{inr(order.value.amount)}</td>
                    </tr>
                  )}
                  {order.value && order.value.gst != null && (
                    <tr>
                      <th>GST</th>
                      <td>{order.value.gst}%</td>
                    </tr>
                  )}
                  <tr>
                    <th>Total incl. GST</th>
                    <td>{inr(tot || null)}</td>
                  </tr>
                  <tr>
                    <th>Received so far</th>
                    <td>{inr(paid)}</td>
                  </tr>
                  <tr>
                    <th>Balance</th>
                    <td>{tot ? inr(tot - paid) : "—"}</td>
                  </tr>
                </tbody>
              </table>

              {pays.length > 0 && (
                <table className="gt" style={{ marginTop: "8px" }}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Mode</th>
                      <th>Reference</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pays.map((p, idx) => (
                      <tr key={idx}>
                        <td>{fd(p.date)}</td>
                        <td>{p.ptype || "Payment"}</td>
                        <td>{p.mode || "—"}</td>
                        <td>{p.ref || "—"}</td>
                        <td className="r">{inr(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* 4. Commitments to client */}
              {order.promises ? (
                <>
                  <h2>{++secNum}. COMMITMENTS TO CLIENT</h2>
                  <div className="box">{order.promises}</div>
                </>
              ) : null}

              {/* 5. Order Progress */}
              <h2>{++secNum}. ORDER PROGRESS</h2>
              <table className="gt">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Step</th>
                    <th>Date</th>
                    <th>Details</th>
                    <th>Signed by</th>
                    {!clientCopy && (
                      <>
                        <th>Allowed</th>
                        <th>Due</th>
                        <th>Timeline</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {STAGES.map((g, i) => {
                    const r = tl.steps[i];
                    const d = st[g.k];
                    const done = d && d.st === "done";
                    const na = d && d.st === "na";

                    let det = null;
                    if (done) {
                      det = (
                        <div>
                          {g.f
                            .filter((fl) => !(clientCopy && fl.i))
                            .map((fl) => {
                              const sv = fieldVal(fl, (d.f || {})[fl.k]);
                              return sv ? (
                                <div key={fl.k}>
                                  {fl.l}: <b>{sv}</b>
                                </div>
                              ) : null;
                            })}
                          {d.note && !clientCopy && (
                            <div className="nt">{d.note}</div>
                          )}
                        </div>
                      );
                    } else if (na) {
                      det = (
                        <div>
                          Not applicable
                          {d.note && !clientCopy ? `: ${d.note}` : ""}
                        </div>
                      );
                    }

                    return (
                      <tr key={g.k} className={done ? "d" : na ? "na" : "p"}>
                        <td>{i + 1}</td>
                        <td>
                          <b>{clientCopy ? g.client : g.t}</b>
                          {!clientCopy && (
                            <>
                              <br />
                              <small>{g.team}</small>
                            </>
                          )}
                        </td>
                        <td>{done || na ? fd(d.date) : "Pending"}</td>
                        <td>{det}</td>
                        <td>
                          {done || na ? (
                            <>
                              {nm(d.by)}
                              <br />
                              <small>{fdt(d.at)}</small>
                            </>
                          ) : null}
                        </td>
                        {!clientCopy && (
                          <>
                            <td className="r">
                              {r.status === "na" ? "—" : `${r.days}d`}
                            </td>
                            <td>{r.due ? fd(r.due) : "—"}</td>
                            <td
                              className={
                                r.status === "late" || r.status === "overdue"
                                  ? "bad"
                                  : ""
                              }
                            >
                              {tst(r)}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!clientCopy && (
                <p style={{ margin: "8px 0 0" }}>
                  Performance:{" "}
                  <b>
                    {pf.score == null ? "—" : `${pf.score}% (${pf.rating.l})`}
                  </b>{" "}
                  · {finished(order) ? "Handed over " : "Planned handover "}
                  {fd(tl.end)} · {tl.total}-day plan
                </p>
              )}

              {/* 6. Terms & conditions */}
              {((order.tnc && order.tnc.length > 0) || order.extraTerms) && (
                <>
                  <h2>{++secNum}. TERMS &amp; CONDITIONS</h2>
                  {(order.tnc || []).map((t, i) => (
                    <div key={t.key || i}>
                      <div className="tsh">
                        {i + 1}. {t.title}
                      </div>
                      <ol>
                        {String(t.text || "")
                          .split("\n")
                          .filter((x) => x.trim())
                          .map((line, lIdx) => (
                            <li key={lIdx}>{line}</li>
                          ))}
                      </ol>
                    </div>
                  ))}

                  {order.extraTerms ? (
                    <div>
                      <div className="tsh">
                        {(order.tnc || []).length + 1}. Order-specific terms
                      </div>
                      <ol>
                        {String(order.extraTerms)
                          .split("\n")
                          .filter((x) => x.trim())
                          .map((line, lIdx) => (
                            <li key={lIdx}>{line}</li>
                          ))}
                      </ol>
                    </div>
                  ) : null}
                </>
              )}

              {/* 7. Communication log */}
              {!clientCopy && noteLogs.length > 0 && (
                <>
                  <h2>{++secNum}. COMMUNICATION LOG</h2>
                  <table className="gt">
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Type</th>
                        <th>Note</th>
                        <th>By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {noteLogs.map((l) => (
                        <tr key={l.id}>
                          <td>{fdt(l.at)}</td>
                          <td>{NOTE_TYPES[l.kind] || "Note"}</td>
                          <td style={{ whiteSpace: "pre-wrap" }}>{l.text}</td>
                          <td>{nm(l.by)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {/* Signatures */}
              <div className="sig">
                <div>
                  <div className="ln">
                    For {co.name || "Winera International Pvt. Ltd."}
                    <br />
                    Authorised signatory
                    {co.signatory ? `: ${co.signatory}` : ""}
                  </div>
                </div>
                <div>
                  <div className="ln">
                    Client acceptance
                    <br />
                    Name, signature &amp; date
                  </div>
                </div>
              </div>

              {/* Footer text */}
              <div className="ft">
                This order file is the single source of truth for order{" "}
                {order.orderNo}. Each step shows who signed it and when.
              </div>
            </div>
          </div>

          <p className="hint" style={{ marginTop: "10px" }}>
            After downloading, open the file in your browser and press Ctrl+P (or
            Share → Print) to save it as PDF.
          </p>
        </div>

        {/* Modal Footer */}
        <div className="mf">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={handleDownload}
          >
            Download file
          </button>
        </div>
      </div>
    </div>
  );
}
