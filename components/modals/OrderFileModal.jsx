"use client";

import { useState } from "react";
import { STAGES, PL, STATE_LABEL, NOTE_TYPES } from "@/lib/constants";
import {
  fd,
  fdt,
  timeline,
  perfOf,
  stateOf,
  finished,
  nm,
  fieldVal,
} from "@/lib/helpers";

export function OrderFileModal({ order, logs = [], config, canDownload = true, onClose }) {
  const [clientCopy, setClientCopy] = useState(false);

  if (!order) return null;

  const co = config?.company || {};
  const c = order.client || {};
  const s = order.site || {};
  const st = order.stages || {};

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
    : (logs || []).filter((l) => l.type === "note").slice().reverse();

  let secNum = 0;

  const handleDownload = () => {
    const title = `${order.orderNo || "order"} ${clientCopy ? "Client Copy" : "Order File"}`;
    const fname = `${(order.orderNo || "order").replace(/[^A-Za-z0-9-]+/g, "-")}${
      clientCopy ? "_Client-copy" : "_Order-file"
    }.html`;

    const docEl = document.querySelector("#orderDocContent");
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
    .kv td { padding: 3px 0; white-space: pre-wrap; border: 0; color: #111; font-weight: 600; }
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

  const projectTeamStr = (order.team || []).join(", ");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-[880px] bg-white rounded-[24px] shadow-2xl border border-[#eae8e0] p-6 sm:p-8 space-y-4 animate-in fade-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div>
          <span className="text-[11px] font-bold tracking-wider text-[#76746d] uppercase block mb-1 font-mono">
            {order?.orderNo || ""}
          </span>
          <h2 className="text-[24px] font-bold text-[#151515] leading-tight">
            Order file
          </h2>
          <p className="text-[13px] text-[#76746d] leading-relaxed mt-1">
            Internal copy has everything. Client copy hides vendor details, internal fields, team and notes.
          </p>
        </div>

        {/* Capsule Segmented Control: Internal copy vs Client copy */}
        <div className="inline-flex p-1 bg-[#f4f3ef] rounded-full gap-1">
          <button
            type="button"
            onClick={() => setClientCopy(false)}
            className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
              !clientCopy
                ? "bg-[#151515] text-white shadow-xs"
                : "text-[#151515] hover:text-black bg-transparent"
            }`}
          >
            Internal copy
          </button>
          <button
            type="button"
            onClick={() => setClientCopy(true)}
            className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
              clientCopy
                ? "bg-[#151515] text-white shadow-xs"
                : "text-[#151515] hover:text-black bg-transparent"
            }`}
          >
            Client copy
          </button>
        </div>

        {/* Document Preview Sheet Box */}
        <div className="border border-[#dedcd4] rounded-[16px] p-6 sm:p-8 max-h-[500px] overflow-y-auto bg-white shadow-inner">
          <div id="orderDocContent" className="space-y-6 text-[#151515]">
            {/* Document Header */}
            <div className="flex items-start justify-between gap-6 pb-4 border-b-2 border-[#151515]">
              <div>
                <h1 className="text-[20px] font-bold text-[#151515] leading-snug">
                  {co.name || "Winera International Pvt. Ltd."}
                </h1>
                <p className="text-[12px] text-[#76746d] mt-1">{co.address || "Surat, Gujarat"}</p>
                <p className="text-[12px] text-[#76746d]">{[co.phone, co.web].filter(Boolean).join(" · ") || "winera.in"}</p>
              </div>

              <div className="text-right">
                <b className="text-[22px] font-bold tracking-wider text-[#151515] block leading-tight">
                  ORDER FILE
                </b>
                <div className="font-mono text-[14px] text-[#151515] font-semibold mt-0.5">
                  {order?.orderNo || ""}
                </div>
                <div className="mt-1.5">
                  <span className="border border-[#151515] px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase inline-block">
                    {clientCopy ? "CLIENT COPY" : "INTERNAL COPY"}
                  </span>
                </div>
                <p className="text-[11px] text-[#76746d] mt-1">
                  Generated {fdt(new Date().toISOString())}
                </p>
              </div>
            </div>

            {/* 1. Client & Site */}
            <div>
              <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                {++secNum}. CLIENT &amp; SITE
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-[13px]">
                {/* Left column */}
                <table className="w-full">
                  <tbody className="divide-y-0">
                    <tr className="align-top">
                      <th className="text-left font-normal text-[#76746d] w-[140px] pb-1.5 pr-2">Client</th>
                      <td className="font-semibold text-[#151515] pb-1.5">{c.name || "—"}</td>
                    </tr>
                    {c.contact && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Contact person</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{c.contact}</td>
                      </tr>
                    )}
                    {c.phone && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Mobile number</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{c.phone}</td>
                      </tr>
                    )}
                    {c.email && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Email</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{c.email}</td>
                      </tr>
                    )}
                    {c.gst && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">GST no.</th>
                        <td className="font-mono font-semibold text-[#151515] pb-1.5">{c.gst}</td>
                      </tr>
                    )}
                    {c.billing && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Billing address</th>
                        <td className="font-semibold text-[#151515] pb-1.5 whitespace-pre-wrap">{c.billing}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Right column */}
                <table className="w-full">
                  <tbody className="divide-y-0">
                    <tr className="align-top">
                      <th className="text-left font-normal text-[#76746d] w-[140px] pb-1.5 pr-2">Project</th>
                      <td className="font-semibold text-[#151515] pb-1.5">{s.project || "—"}</td>
                    </tr>
                    <tr className="align-top">
                      <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Site address</th>
                      <td className="font-semibold text-[#151515] pb-1.5">
                        {[s.address, s.city, s.state].filter(Boolean).join(", ") || "—"}
                      </td>
                    </tr>
                    {s.area && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Area</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{s.area} sq ft</td>
                      </tr>
                    )}
                    {(order.products || []).length > 0 && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Product lines</th>
                        <td className="font-semibold text-[#151515] pb-1.5">
                          {order.products.map((p) => PL[p] || p).join(", ")}
                        </td>
                      </tr>
                    )}
                    {order.salesPerson && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Sales person</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{order.salesPerson}</td>
                      </tr>
                    )}
                    {!clientCopy && projectTeamStr && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Project team</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{projectTeamStr}</td>
                      </tr>
                    )}
                    {order.dealDate && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Deal date</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{fd(order.dealDate)}</td>
                      </tr>
                    )}
                    {order.handoverBy && (
                      <tr className="align-top">
                        <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Target handover</th>
                        <td className="font-semibold text-[#151515] pb-1.5">{fd(order.handoverBy)}</td>
                      </tr>
                    )}
                    <tr className="align-top">
                      <th className="text-left font-normal text-[#76746d] pb-1.5 pr-2">Status</th>
                      <td className="font-semibold text-[#151515] pb-1.5">{STATE_LABEL[stateOf(order)]}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. Items (if items exist) */}
            {items.length > 0 && (
              <div>
                <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                  {++secNum}. ITEMS
                </h2>
                <table className="w-full border-collapse border border-[#dedcd4] text-[12.5px]">
                  <thead>
                    <tr className="bg-[#f1f3f5] text-[#151515]">
                      <th className="border border-[#dedcd4] p-2 text-left w-10">#</th>
                      <th className="border border-[#dedcd4] p-2 text-left">Item</th>
                      <th className="border border-[#dedcd4] p-2 text-right w-16">Qty</th>
                      {!clientCopy && <th className="border border-[#dedcd4] p-2 text-left">Vendor</th>}
                      <th className="border border-[#dedcd4] p-2 text-left">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it, i) => (
                      <tr key={i}>
                        <td className="border border-[#dedcd4] p-2">{i + 1}</td>
                        <td className="border border-[#dedcd4] p-2 font-semibold">{it.name}</td>
                        <td className="border border-[#dedcd4] p-2 text-right font-mono">{it.qty}</td>
                        {!clientCopy && <td className="border border-[#dedcd4] p-2">{it.vendor || "—"}</td>}
                        <td className="border border-[#dedcd4] p-2 text-[#76746d]">{it.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Commitments to Client */}
            {order.promises && (
              <div>
                <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                  {++secNum}. COMMITMENTS TO CLIENT
                </h2>
                <div className="border-l-3 border-[#151515] p-3 bg-[#f6f6f6] text-[13px] rounded-r-lg whitespace-pre-wrap leading-relaxed">
                  {order.promises}
                </div>
              </div>
            )}

            {/* Order Progress */}
            <div>
              <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                {++secNum}. ORDER PROGRESS
              </h2>
              <table className="w-full border-collapse border border-[#dedcd4] text-[12.5px]">
                <thead>
                  <tr className="bg-[#f1f3f5] text-[#151515]">
                    <th className="border border-[#dedcd4] p-2 text-left w-9">#</th>
                    <th className="border border-[#dedcd4] p-2 text-left">Step</th>
                    <th className="border border-[#dedcd4] p-2 text-left w-24">Date</th>
                    <th className="border border-[#dedcd4] p-2 text-left">Details</th>
                    <th className="border border-[#dedcd4] p-2 text-left w-28">Signed by</th>
                    {!clientCopy && (
                      <>
                        <th className="border border-[#dedcd4] p-2 text-right w-16">Allowed</th>
                        <th className="border border-[#dedcd4] p-2 text-left w-24">Due</th>
                        <th className="border border-[#dedcd4] p-2 text-left w-24">Timeline</th>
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
                        <div className="space-y-0.5">
                          {g.f
                            .filter((fl) => !(clientCopy && fl.i))
                            .map((fl) => {
                              const sv = fieldVal((d.f || {})[fl.k], fl);
                              return sv ? (
                                <div key={fl.k} className="text-[12px]">
                                  {fl.l}: <b>{sv}</b>
                                </div>
                              ) : null;
                            })}
                          {d.note && !clientCopy && (
                            <div className="text-[11.5px] text-[#76746d] italic mt-1">{d.note}</div>
                          )}
                        </div>
                      );
                    } else if (na) {
                      det = (
                        <div className="text-[#76746d] italic">
                          Not applicable{d.note && !clientCopy ? `: ${d.note}` : ""}
                        </div>
                      );
                    }

                    return (
                      <tr
                        key={g.k}
                        className={done ? "bg-white" : na ? "bg-neutral-50/50 text-[#76746d]" : "text-[#76746d]"}
                      >
                        <td className="border border-[#dedcd4] p-2">{i + 1}</td>
                        <td className="border border-[#dedcd4] p-2">
                          <b className="text-[#151515] block">{clientCopy ? g.client : g.t}</b>
                          {!clientCopy && <small className="text-[#76746d]">{g.team}</small>}
                        </td>
                        <td className="border border-[#dedcd4] p-2">{done || na ? fd(d.date) : "Pending"}</td>
                        <td className="border border-[#dedcd4] p-2">{det || "—"}</td>
                        <td className="border border-[#dedcd4] p-2">
                          {done || na ? (
                            <div>
                              <span className="font-semibold text-[#151515] block">{nm(d.by)}</span>
                              <small className="text-[#76746d] text-[11px]">{fdt(d.at)}</small>
                            </div>
                          ) : "—"}
                        </td>
                        {!clientCopy && (
                          <>
                            <td className="border border-[#dedcd4] p-2 text-right font-mono">
                              {r.status === "na" ? "—" : `${r.days}d`}
                            </td>
                            <td className="border border-[#dedcd4] p-2">{r.due ? fd(r.due) : "—"}</td>
                            <td
                              className={`border border-[#dedcd4] p-2 font-semibold ${
                                r.status === "late" || r.status === "overdue"
                                  ? "text-[#dc3c3d]"
                                  : "text-[#151515]"
                              }`}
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
                <p className="text-[12px] text-[#76746d] mt-2">
                  Performance:{" "}
                  <b className="text-[#151515]">
                    {pf.score == null ? "—" : `${pf.score}% (${pf.rating.l})`}
                  </b>{" "}
                  · {finished(order) ? "Handed over " : "Planned handover "}
                  {fd(tl.end)} · {tl.total}-day plan
                </p>
              )}
            </div>

            {/* Terms & Conditions */}
            {((order.tnc && order.tnc.length > 0) || order.extraTerms) && (
              <div>
                <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                  {++secNum}. TERMS &amp; CONDITIONS
                </h2>
                <div className="space-y-3 text-[12.5px]">
                  {(order.tnc || []).map((t, i) => (
                    <div key={t.key || i}>
                      <div className="font-bold text-[#151515] mb-1">
                        {i + 1}. {t.title}
                      </div>
                      <ol className="list-decimal pl-5 space-y-1 text-[#76746d] leading-relaxed">
                        {String(t.text || "")
                          .split("\n")
                          .filter((x) => x.trim())
                          .map((line, lIdx) => (
                            <li key={lIdx}>{line}</li>
                          ))}
                      </ol>
                    </div>
                  ))}

                  {order.extraTerms && (
                    <div>
                      <div className="font-bold text-[#151515] mb-1">
                        {(order.tnc || []).length + 1}. Order-specific terms
                      </div>
                      <ol className="list-decimal pl-5 space-y-1 text-[#76746d] leading-relaxed">
                        {String(order.extraTerms)
                          .split("\n")
                          .filter((x) => x.trim())
                          .map((line, lIdx) => (
                            <li key={lIdx}>{line}</li>
                          ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Communication Log */}
            {!clientCopy && noteLogs.length > 0 && (
              <div>
                <h2 className="text-[12.5px] font-bold tracking-widest uppercase border-b border-[#dedcd4] pb-1.5 text-[#151515] mb-3">
                  {++secNum}. COMMUNICATION LOG
                </h2>
                <table className="w-full border-collapse border border-[#dedcd4] text-[12.5px]">
                  <thead>
                    <tr className="bg-[#f1f3f5] text-[#151515]">
                      <th className="border border-[#dedcd4] p-2 text-left w-36">When</th>
                      <th className="border border-[#dedcd4] p-2 text-left w-24">Type</th>
                      <th className="border border-[#dedcd4] p-2 text-left">Note</th>
                      <th className="border border-[#dedcd4] p-2 text-left w-28">By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {noteLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="border border-[#dedcd4] p-2">{fdt(l.at)}</td>
                        <td className="border border-[#dedcd4] p-2 font-semibold">
                          {NOTE_TYPES[l.kind] || "Note"}
                        </td>
                        <td className="border border-[#dedcd4] p-2 whitespace-pre-wrap">{l.text}</td>
                        <td className="border border-[#dedcd4] p-2">{nm(l.by)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-12 pt-8 text-[12.5px]">
              <div>
                <div className="border-t border-[#151515] pt-2">
                  <span className="font-semibold block">For {co.name || "Winera International Pvt. Ltd."}</span>
                  <span className="text-[#76746d]">
                    Authorised signatory{co.signatory ? `: ${co.signatory}` : ""}
                  </span>
                </div>
              </div>

              <div>
                <div className="border-t border-[#151515] pt-2">
                  <span className="font-semibold block">Client acceptance</span>
                  <span className="text-[#76746d]">Name, signature &amp; date</span>
                </div>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="text-[11px] text-[#76746d] pt-4 border-t border-[#dedcd4]">
              This order file is the single source of truth for order {order?.orderNo || ""}. Each step shows who signed it and when.
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2">
          {!canDownload && (
            <span className="text-xs text-[#76746d] mr-auto">
              Downloading order files is disabled for your account.
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-[#dedcd4] bg-white text-[#151515] text-[13.5px] font-semibold hover:bg-[#f4f3ef] transition shadow-xs"
          >
            Close
          </button>
          {canDownload && (
            <button
              type="button"
              onClick={handleDownload}
              className="px-6 py-2.5 rounded-full bg-[#151515] text-white text-[13.5px] font-semibold hover:bg-black transition shadow-xs"
            >
              Download file
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
