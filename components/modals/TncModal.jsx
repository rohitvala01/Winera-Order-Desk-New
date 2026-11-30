"use client";

import { useState } from "react";
import { PRODUCTS, STAGES, DEFAULT_PLAN } from "@/lib/constants";
import { pad, num, dayz } from "@/lib/helpers";
import "@/styles/modals.css";

export function TncModal({ mode, section, onSave, onClose }) {
  const isEdit = mode === "edit" || !!section;
  const [title, setTitle] = useState(section?.title || "");
  const [products, setProducts] = useState(
    new Set(section?.products || (isEdit ? [] : ["*"]))
  );
  const [text, setText] = useState(section?.text || "");

  const toggleProd = (k) => {
    setProducts((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !text.trim()) return;

    onSave({
      key: section?.key || ("s" + Date.now().toString(36)),
      title: title.trim(),
      products: [...products],
      text: text.trim(),
    });
  };

  return (
    <div
      className="ov"
      onClick={(e) => e.target.classList.contains("ov") && onClose()}
    >
      <div className="modal wide" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">T&amp;C LIBRARY</span>
            <h2>{isEdit ? "Edit section" : "Add section"}</h2>
            <p>
              Changes apply to new projects. Existing projects keep the terms
              copied at creation.
            </p>
          </div>

          <div className="mb">
            <label className="f" htmlFor="t-title">
              Section title
              <input
                id="t-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <div>
              <div className="hint" style={{ marginBottom: "6px" }}>
                Add automatically to projects with
              </div>
              <div className="tog" id="tProd">
                <button
                  type="button"
                  data-p="*"
                  aria-pressed={products.has("*")}
                  onClick={() => toggleProd("*")}
                >
                  All projects
                </button>
                {PRODUCTS.map((p) => (
                  <button
                    key={p.k}
                    type="button"
                    data-p={p.k}
                    aria-pressed={products.has(p.k)}
                    onClick={() => toggleProd(p.k)}
                  >
                    {p.l}
                  </button>
                ))}
              </div>
            </div>

            <label className="f" htmlFor="t-text">
              Terms (one point per line)
              <textarea
                id="t-text"
                rows={12}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              Save section
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CompanyModal({ company, onSave, onClose }) {
  const [name, setName] = useState(company?.name || "");
  const [address, setAddress] = useState(company?.address || "");
  const [phone, setPhone] = useState(company?.phone || "");
  const [web, setWeb] = useState(company?.web || "");
  const [signatory, setSignatory] = useState(company?.signatory || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      address: address.trim(),
      phone: phone.trim(),
      web: web.trim(),
      signatory: signatory.trim(),
    });
  };

  return (
    <div
      className="ov"
      onClick={(e) => e.target.classList.contains("ov") && onClose()}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">SETTINGS</span>
            <h2>Company details</h2>
            <p>Printed at the top of every order file.</p>
          </div>

          <div className="mb">
            <label className="f" htmlFor="co-name">
              Company name
              <input
                id="co-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="f" htmlFor="co-addr">
              Address
              <textarea
                id="co-addr"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>

            <div className="g2">
              <label className="f" htmlFor="co-phone">
                Phone
                <input
                  id="co-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>

              <label className="f" htmlFor="co-web">
                Website
                <input
                  id="co-web"
                  value={web}
                  onChange={(e) => setWeb(e.target.value)}
                />
              </label>

              <label className="f" htmlFor="co-sign">
                Authorised signatory
                <input
                  id="co-sign"
                  value={signatory}
                  onChange={(e) => setSignatory(e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DefaultPlanModal({ planDays = [], onSave, onClose }) {
  const [days, setDays] = useState(() => (planDays.length ? [...planDays] : [...DEFAULT_PLAN]));

  const handleDayChange = (i, val) => {
    const next = [...days];
    const n = num(val);
    next[i] = n == null || n < 0 ? 0 : Math.round(n);
    setDays(next);
  };

  const total = days.reduce((a, b) => a + (num(b) || 0), 0);

  const handleReset = () => {
    setDays([...DEFAULT_PLAN]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(days.map((d) => num(d) || 0));
  };

  return (
    <div
      className="ov"
      onClick={(e) => e.target.classList.contains("ov") && onClose()}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">DEFAULT TIMELINE</span>
            <h2>Edit timeline</h2>
            <p>
              Days allowed for each step in new projects. Projects already created keep
              their own timeline.
            </p>
          </div>

          <div className="mb">
            <div>
              {STAGES.map((g, i) => (
                <div key={g.k} className="prow" style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span className="ono">{pad(i + 1, 2)}</span>
                  <label htmlFor={`pl-${i}`} style={{ flex: 1, fontSize: "13.5px", fontWeight: 600, color: "#151515" }}>
                    {g.t} <span className="muted" style={{ fontWeight: 400, color: "#6f6e69" }}>· {g.team}</span>
                  </label>
                  <input
                    id={`pl-${i}`}
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    style={{ width: "80px", textAlign: "right" }}
                    value={days[i] ?? 0}
                    onChange={(e) => handleDayChange(i, e.target.value)}
                  />
                  <span style={{ fontSize: "13px", color: "#6f6e69", minWidth: "40px" }}>days</span>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", fontWeight: 700, fontSize: "14px", color: "#151515" }}>
              <span>Total: {dayz(total)}</span>
            </div>

            <p className="hint" style={{ marginTop: "10px" }}>
              Projects produced in China around January–February: add the Chinese New Year factory holiday (about 30–40 days) to Production.
            </p>
          </div>

          <div className="mf">
            <button type="button" className="btn lft" onClick={handleReset}>
              Reset to {DEFAULT_PLAN.reduce((a, b) => a + b, 0)}-day default
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn dark">
              Save timeline
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
