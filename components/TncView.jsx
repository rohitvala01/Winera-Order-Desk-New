"use client";

import { STAGES, PL } from "@/lib/constants";
import { defaultPlan, pad, dayz, ago, nm } from "@/lib/helpers";

export default function TncView({
  config,
  onAddTnc,
  onEditTnc,
  onDeleteTnc,
  onEditCompany,
  onEditDefaultPlan,
}) {
  const sections = (config && config.tnc) || [];
  const co = (config && config.company) || {};
  const dp = defaultPlan(config);

  return (
    <main className="wrap">
      {/* Header */}
      <div className="phead">
        <div>
          <h1>T&amp;C &amp; settings</h1>
          <p>
            Standard terms for each product line. When an order file is created, the matching sections are copied into it, so later edits here do not change orders already confirmed.
          </p>
        </div>

        <button className="btn primary" data-act="tnc-add" onClick={onAddTnc}>
          + Add section
        </button>
      </div>

      <div className="tgrid">
        {/* Left Column: T&C Sections */}
        <section>
          {sections.length === 0 ? (
            <div className="empty">
              <h3>No T&amp;C sections yet</h3>
              <p className="muted">Add your first section.</p>
            </div>
          ) : (
            sections.map((sec, idx) => {
              const applies =
                (sec.products || []).indexOf("*") >= 0
                  ? "All orders"
                  : (sec.products || []).map((p) => PL[p] || p).join(", ") || "Add manually";

              return (
                <article key={sec.key || idx} className="tsec">
                  <header>
                    <div>
                      <h3>{sec.title}</h3>
                      <div className="pchips">
                        <span className="pc">Applies to: {applies}</span>
                      </div>
                    </div>

                    <div className="sact" style={{ margin: 0 }}>
                      <button className="btn sm" data-act="tnc-edit" onClick={() => onEditTnc(sec, idx)}>
                        Edit
                      </button>
                      <button
                        className="btn sm danger"
                        data-act="tnc-del"
                        onClick={() => onDeleteTnc(idx)}
                      >
                        Delete
                      </button>
                    </div>
                  </header>

                  <ol>
                    {String(sec.text || "")
                      .split("\n")
                      .filter((x) => x.trim())
                      .map((clause, cIdx) => (
                        <li key={cIdx}>{clause}</li>
                      ))}
                  </ol>
                </article>
              );
            })
          )}
        </section>

        {/* Right Column: Organization Defaults */}
        <aside>
          {/* Default Timeline */}
          <div className="card">
            <h4>
              Default timeline
              <button className="linkbtn" data-act="plan-default" onClick={onEditDefaultPlan}>
                Edit
              </button>
            </h4>
            <ol className="dlist">
              {STAGES.map((g, i) => (
                <li key={g.k}>
                  <span>
                    <span className="ono">{pad(i + 1)}</span> {g.s}
                  </span>
                  <b>{dayz(dp[i])}</b>
                </li>
              ))}
            </ol>
            <p className="hint" style={{ marginTop: "10px" }}>
              Total {dp.reduce((a, b) => a + b, 0)} days. New orders copy this timeline; change any single project with Edit timeline on the order.
            </p>
          </div>

          {/* Company Details */}
          <div className="card">
            <h4>
              Company details
              <button className="linkbtn" data-act="co-edit" onClick={onEditCompany}>
                Edit
              </button>
            </h4>
            <dl className="info">
              <dt>Name</dt>
              <dd>{co.name || "—"}</dd>

              <dt>Address</dt>
              <dd>{co.address || "—"}</dd>

              <dt>Mobile number</dt>
              <dd>{co.phone || "—"}</dd>

              <dt>Website</dt>
              <dd>{co.web || "—"}</dd>

              <dt>Signatory</dt>
              <dd>{co.signatory || "—"}</dd>
            </dl>
            <p className="hint" style={{ marginTop: "10px" }}>
              Printed at the top of every order file.
            </p>
          </div>

          {/* Who can edit */}
          <div className="card">
            <h4>Who can edit</h4>
            <p className="hint" style={{ fontSize: "14px" }}>
              You can edit the library. Team members with Contributor access can use it in orders but cannot change it.
            </p>
            {config?.updatedAt && (
              <p className="hint" style={{ marginTop: "10px" }}>
                Last changed {ago(config.updatedAt)} by {nm(config.updatedBy || "A. Shah")}
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
