"use client";

import { useState } from "react";
import { PRODUCTS, PL } from "@/lib/constants";
import { today, num, inr } from "@/lib/helpers";

function matches(sec, prods) {
  const p = sec.products || [];
  if (p.indexOf("*") >= 0) return true;
  return p.some((x) => prods.has(x));
}

export default function OrderModal({ order, config, onSave, onClose }) {
  const isNew = !order;
  const lib = (config && config.tnc) || [];

  const [orderNo, setOrderNo] = useState(order?.orderNo || "");
  const [dealDate, setDealDate] = useState(order?.dealDate || today());
  const [handoverBy, setHandoverBy] = useState(order?.handoverBy || "");

  const [cname, setCname] = useState(order?.client?.name || "");
  const [contact, setContact] = useState(order?.client?.contact || "");
  const [phone, setPhone] = useState(order?.client?.phone || "");
  const [email, setEmail] = useState(order?.client?.email || "");
  const [gst, setGst] = useState(order?.client?.gst || "");
  const [billing, setBilling] = useState(order?.client?.billing || "");

  const [project, setProject] = useState(order?.site?.project || "");
  const [area, setArea] = useState(order?.site?.area || "");
  const [address, setAddress] = useState(order?.site?.address || "");
  const [city, setCity] = useState(order?.site?.city || "");
  const [state, setState] = useState(order?.site?.state || "");
  const [salesPerson, setSalesPerson] = useState(order?.salesPerson || "");

  const [prods, setProds] = useState(() => new Set(order?.products || []));
  const [status, setStatus] = useState(order?.status || "active");

  const [items, setItems] = useState(() =>
    order?.items?.length
      ? order.items.map((i) => ({ ...i }))
      : [{ name: "", qty: 1, vendor: "", note: "" }]
  );

  const [amount, setAmount] = useState(
    order?.value?.amount != null ? order.value.amount : ""
  );
  const [gstp, setGstp] = useState(
    order?.value?.gst != null ? order.value.gst : 18
  );

  const [promises, setPromises] = useState(order?.promises || "");
  const [extraTerms, setExtraTerms] = useState(order?.extraTerms || "");

  const [selTnc, setSelTnc] = useState(() => {
    const s = new Set((order?.tnc || []).map((t) => t.key));
    if (isNew) {
      lib.forEach((sec) => {
        if (matches(sec, prods)) s.add(sec.key);
      });
    }
    return s;
  });

  const [refreshTnc, setRefreshTnc] = useState(false);

  const handleProductToggle = (k) => {
    const next = new Set(prods);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setProds(next);

    const nextTnc = new Set(selTnc);
    lib.forEach((sec) => {
      if ((sec.products || []).indexOf("*") >= 0) return;
      if (matches(sec, next)) nextTnc.add(sec.key);
      else nextTnc.delete(sec.key);
    });
    setSelTnc(nextTnc);
  };

  const handleTncToggle = (key) => {
    const next = new Set(selTnc);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelTnc(next);
  };

  const handleItemChange = (idx, field, val) => {
    const next = [...items];
    next[idx][field] = val;
    setItems(next);
  };

  const addItemRow = () => {
    setItems([...items, { name: "", qty: 1, vendor: "", note: "" }]);
  };

  const removeItemRow = (idx) => {
    if (items.length === 1) {
      setItems([{ name: "", qty: 1, vendor: "", note: "" }]);
      return;
    }
    setItems(items.filter((_, i) => i !== idx));
  };

  const amtNum = num(amount) || 0;
  const gstNum = num(gstp) == null ? 18 : num(gstp);
  const totalWithGst = Math.round(amtNum + (amtNum * gstNum) / 100);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!cname.trim()) {
      alert("Enter the client name.");
      return;
    }

    const validItems = items
      .map((it) => ({
        name: it.name.trim(),
        qty: num(it.qty) == null ? "" : num(it.qty),
        vendor: it.vendor ? it.vendor.trim() : "",
        note: it.note ? it.note.trim() : "",
      }))
      .filter((it) => it.name);

    const oldTncMap = Object.fromEntries(
      (order?.tnc || []).map((t) => [t.key, t])
    );
    const finalTnc = Array.from(selTnc)
      .map((k) => {
        const libSec = lib.find((x) => x.key === k);
        if (oldTncMap[k] && !refreshTnc) return oldTncMap[k];
        return libSec
          ? { key: libSec.key, title: libSec.title, text: libSec.text }
          : null;
      })
      .filter(Boolean);

    const data = {
      orderNo: orderNo.trim() || order?.orderNo,
      status,
      dealDate,
      handoverBy: handoverBy || "",
      salesPerson: salesPerson.trim(),
      client: {
        name: cname.trim(),
        contact: contact.trim(),
        phone: phone.trim(),
        email: email.trim(),
        gst: gst.trim(),
        billing: billing.trim(),
      },
      site: {
        project: project.trim(),
        area: num(area) == null ? "" : num(area),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
      },
      products: Array.from(prods),
      items: validItems,
      value: {
        amount: num(amount),
        gst: num(gstp) == null ? 0 : num(gstp),
      },
      promises: promises.trim(),
      extraTerms: extraTerms.trim(),
      tnc: finalTnc,
    };

    onSave(data);
  };

  return (
    <div
      className="ov"
      onClick={(e) => e.target.classList.contains("ov") && onClose()}
    >
      <div className="modal wide" role="dialog" aria-modal="true">
        <form id="oForm" onSubmit={handleSubmit}>
          {/* Modal Header */}
          <div className="mh">
            <span className="mnum">
              {isNew ? "NEW ORDER FILE" : "EDIT ORDER FILE"}
            </span>
            <h2>{isNew ? "Create order file" : order.orderNo}</h2>
            <p>Fill what you know now. Anyone on the team can complete it later.</p>
          </div>

          {/* Modal Body */}
          <div className="mb">
            {/* Top Row: Order no., Deal close date, Target handover */}
            <div className="g3">
              <label className="f" htmlFor="of-no">
                Order no.
                <input
                  id="of-no"
                  type="text"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                />
              </label>

              <label className="f" htmlFor="of-deal">
                Deal close date
                <input
                  id="of-deal"
                  type="date"
                  value={dealDate}
                  onChange={(e) => setDealDate(e.target.value)}
                />
              </label>

              <label className="f" htmlFor="of-target">
                Target handover (promised to client)
                <input
                  id="of-target"
                  type="date"
                  value={handoverBy}
                  onChange={(e) => setHandoverBy(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Client */}
            <div className="sec">
              <h3>Client</h3>
              <div className="g2">
                <label className="f" htmlFor="of-cname">
                  Client / company name *
                  <input
                    id="of-cname"
                    type="text"
                    required
                    value={cname}
                    onChange={(e) => setCname(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-contact">
                  Contact person
                  <input
                    id="of-contact"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-phone">
                  Phone
                  <input
                    id="of-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-email">
                  Email
                  <input
                    id="of-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-gst">
                  GST no.
                  <input
                    id="of-gst"
                    type="text"
                    value={gst}
                    onChange={(e) => setGst(e.target.value)}
                  />
                </label>
              </div>

              <label className="f" htmlFor="of-billing">
                Billing address
                <textarea
                  id="of-billing"
                  rows={2}
                  value={billing}
                  onChange={(e) => setBilling(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Site & project */}
            <div className="sec">
              <h3>Site &amp; project</h3>
              <div className="g2">
                <label className="f" htmlFor="of-project">
                  Project / brand name
                  <input
                    id="of-project"
                    type="text"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-area">
                  Area (sq ft)
                  <input
                    id="of-area"
                    type="number"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                </label>
              </div>

              <label className="f" htmlFor="of-addr">
                Site address
                <textarea
                  id="of-addr"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>

              <div className="g3">
                <label className="f" htmlFor="of-city">
                  City
                  <input
                    id="of-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-state">
                  State
                  <input
                    id="of-state"
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-sales">
                  Sales person
                  <input
                    id="of-sales"
                    type="text"
                    value={salesPerson}
                    onChange={(e) => setSalesPerson(e.target.value)}
                  />
                </label>
              </div>

              <div>
                <div className="hint" style={{ marginBottom: "6px" }}>
                  Product lines (picks the matching T&amp;C)
                </div>
                <div className="tog" id="prodTog">
                  {PRODUCTS.map((p) => (
                    <button
                      key={p.k}
                      type="button"
                      data-p={p.k}
                      aria-pressed={prods.has(p.k)}
                      onClick={() => handleProductToggle(p.k)}
                    >
                      {p.l}
                    </button>
                  ))}
                </div>
              </div>

              <label className="f" htmlFor="of-status">
                Order status
                <select
                  id="of-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="active">Active</option>
                  <option value="hold">On hold</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
            </div>

            {/* Section: Items */}
            <div className="sec">
              <h3>Items</h3>
              <div className="irow h">
                <span>Item / machine</span>
                <span>Qty</span>
                <span>Vendor (internal)</span>
                <span>Remarks</span>
                <span></span>
              </div>
              <div id="itemsBox">
                {items.map((it, idx) => (
                  <div key={idx} className="irow">
                    <input
                      aria-label="Item / machine"
                      className="in"
                      value={it.name || ""}
                      placeholder="Item / machine"
                      onChange={(e) => handleItemChange(idx, "name", e.target.value)}
                    />
                    <input
                      aria-label="Quantity"
                      className="iq"
                      type="number"
                      min="0"
                      value={it.qty == null ? 1 : it.qty}
                      onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                    />
                    <input
                      aria-label="Vendor"
                      className="iv"
                      value={it.vendor || ""}
                      placeholder="Vendor (internal)"
                      onChange={(e) => handleItemChange(idx, "vendor", e.target.value)}
                    />
                    <input
                      aria-label="Remarks"
                      className="ir"
                      value={it.note || ""}
                      placeholder="Size, colour, remarks"
                      onChange={(e) => handleItemChange(idx, "note", e.target.value)}
                    />
                    <button
                      type="button"
                      className="xbtn"
                      aria-label="Remove item"
                      onClick={() => removeItemRow(idx)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div>
                <button
                  type="button"
                  className="btn sm"
                  id="addItem"
                  onClick={addItemRow}
                >
                  + Add item
                </button>
              </div>
            </div>

            {/* Section: Value */}
            <div className="sec">
              <h3>Value</h3>
              <div className="g3">
                <label className="f" htmlFor="of-amt">
                  Order value excl. GST (₹)
                  <input
                    id="of-amt"
                    type="number"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-gstp">
                  GST %
                  <input
                    id="of-gstp"
                    type="number"
                    min="0"
                    step="0.01"
                    value={gstp}
                    onChange={(e) => setGstp(e.target.value)}
                  />
                </label>

                <label className="f" htmlFor="of-tot">
                  Total incl. GST
                  <input
                    id="of-tot"
                    disabled
                    value={totalWithGst ? inr(totalWithGst) : "—"}
                  />
                </label>
              </div>
            </div>

            {/* Section: Promised to client */}
            <div className="sec">
              <h3>Promised to client</h3>
              <label className="f" htmlFor="of-prom">
                Anything committed in the deal: free items, special colours, extra
                training, delivery promises
                <textarea
                  id="of-prom"
                  rows={3}
                  value={promises}
                  onChange={(e) => setPromises(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Terms & conditions */}
            <div className="sec">
              <h3>Terms &amp; conditions</h3>
              {lib.length > 0 ? (
                <div id="tncBox">
                  {lib.map((sec) => (
                    <label key={sec.key} className="chk">
                      <input
                        type="checkbox"
                        checked={selTnc.has(sec.key)}
                        onChange={() => handleTncToggle(sec.key)}
                      />{" "}
                      {sec.title}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="hint">
                  The T&amp;C library is empty. Add sections in the T&amp;C library tab.
                </p>
              )}

              {!isNew && lib.length > 0 && (
                <label className="chk">
                  <input
                    type="checkbox"
                    id="of-refresh"
                    checked={refreshTnc}
                    onChange={(e) => setRefreshTnc(e.target.checked)}
                  />{" "}
                  Replace this order's T&amp;C with the latest library text
                </label>
              )}

              <label className="f" htmlFor="of-extra">
                Order-specific terms (one point per line)
                <textarea
                  id="of-extra"
                  rows={4}
                  value={extraTerms}
                  onChange={(e) => setExtraTerms(e.target.value)}
                />
              </label>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="mf">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary">
              {isNew ? "Create order file" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
