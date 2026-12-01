"use client";

import { useState, useMemo } from "react";
import { PRODUCTS, STAGES } from "@/lib/constants";
import {
  today,
  num,
  fd,
  fds,
  pad,
  chain,
  defaultPlan,
  hue,
  initials,
  nextOrderNo,
} from "@/lib/helpers";

function matches(sec, prods) {
  const p = sec.products || [];
  if (p.indexOf("*") >= 0) return true;
  return p.some((x) => prods.has(x));
}

export default function OrderModal({
  order,
  orders = [],
  members = {},
  config,
  currentUser,
  onSave,
  onClose,
}) {
  const isNew = !order;
  const lib = (config && config.tnc) || [];

  // Active members
  const memberList = useMemo(() => {
    const list = Array.isArray(members) ? members : Object.values(members || {});
    return list.filter((m) => m && m.active !== false);
  }, [members]);

  // Sales persons for datalist
  const salesList = useMemo(() => {
    const orderList = Array.isArray(orders) ? orders : Object.values(orders || {});
    const fromOrders = orderList.map((x) => x?.salesPerson).filter(Boolean);
    const fromMembers = memberList
      .filter((m) => m.team === "Sales" || m.role === "sales")
      .map((m) => m.name)
      .filter(Boolean);
    return Array.from(new Set([...fromOrders, ...fromMembers]));
  }, [orders, memberList]);

  // Initial Order No: if new, calculate nextOrderNo, else use existing
  const [orderNo, setOrderNo] = useState(() => {
    if (order?.orderNo) return order.orderNo;
    return nextOrderNo(orders);
  });

  const [dealDate, setDealDate] = useState(order?.dealDate || today());
  const [handoverBy, setHandoverBy] = useState(order?.handoverBy || "");

  // Client fields
  const [cname, setCname] = useState(order?.client?.name || "");
  const [contact, setContact] = useState(order?.client?.contact || "");
  const [phone, setPhone] = useState(order?.client?.phone || "");
  const [email, setEmail] = useState(order?.client?.email || "");
  const [gst, setGst] = useState(order?.client?.gst || "");
  const [billing, setBilling] = useState(order?.client?.billing || "");

  // Site & Project fields
  const [project, setProject] = useState(order?.site?.project || "");
  const [area, setArea] = useState(order?.site?.area || "");
  const [address, setAddress] = useState(order?.site?.address || "");
  const [city, setCity] = useState(order?.site?.city || "");
  const [state, setState] = useState(order?.site?.state || "");
  const [salesPerson, setSalesPerson] = useState(order?.salesPerson || "");

  // Products
  const [prods, setProds] = useState(() => new Set(order?.products || []));
  const [status, setStatus] = useState(order?.status || "active");

  // Project team (for new project)
  const [team, setTeam] = useState(() => {
    if (order?.team?.length) return new Set(order.team);
    const myId = currentUser?.id || currentUser?.memberId;
    if (myId) return new Set([myId]);
    return memberList.length > 0 ? new Set([memberList[0].id]) : new Set();
  });

  // Project timeline plan (for new project)
  const initialPlan = useMemo(() => {
    if (order?.plan?.length) return [...order.plan];
    return defaultPlan(config);
  }, [order, config]);

  const [plan, setPlan] = useState(initialPlan);

  // Recalculate timeline dates
  const dues = useMemo(() => {
    return chain(dealDate || today(), plan);
  }, [dealDate, plan]);

  const totalDays = useMemo(() => {
    return plan.reduce((a, b) => (Number(a) || 0) + (Number(b) || 0), 0);
  }, [plan]);

  const plannedEnd = dues[dues.length - 1];
  const isAfterTarget = handoverBy && plannedEnd && plannedEnd > handoverBy;

  const handlePlanChange = (idx, val) => {
    const v = val === "" ? 0 : Math.max(0, parseInt(val, 10) || 0);
    const next = [...plan];
    next[idx] = v;
    setPlan(next);
  };

  // Dynamic Items
  const [items, setItems] = useState(() =>
    order?.items?.length
      ? order.items.map((i) => ({ ...i }))
      : [{ name: "", qty: 1, vendor: "", note: "" }]
  );

  const [promises, setPromises] = useState(order?.promises || "");
  const [extraTerms, setExtraTerms] = useState(order?.extraTerms || "");

  // T&C library selections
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
      if ((sec.products || []).indexOf("*") >= 0 || !(sec.products || []).length) return;
      if (matches(sec, next)) nextTnc.add(sec.key);
      else nextTnc.delete(sec.key);
    });
    setSelTnc(nextTnc);
  };

  const handleTeamToggle = (mid) => {
    const next = new Set(team);
    if (next.has(mid)) next.delete(mid);
    else next.add(mid);
    setTeam(next);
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

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cname.trim()) {
      alert("Enter the client name.");
      return;
    }

    setSubmitting(true);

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
      orderNo: orderNo.trim() || order?.orderNo || nextOrderNo(orders),
      status,
      dealDate: dealDate || today(),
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
      promises: promises.trim(),
      extraTerms: extraTerms.trim(),
      tnc: finalTnc,
      ...(isNew
        ? {
            team: Array.from(team),
            plan: plan.map((n) => Math.max(0, parseInt(n, 10) || 0)),
          }
        : {}),
    };

    try {
      await onSave(data);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-[#141412]/40 backdrop-blur-[2px] flex justify-center items-start p-4 sm:p-[5vh_16px] overflow-y-auto z-50 animate-fadeIn"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-[26px] w-full max-w-[820px] shadow-[0_30px_80px_rgba(0,0,0,0.22)] my-auto relative overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Modal Header */}
          <div className="p-[22px_26px_12px] border-b border-transparent">
            <div className="font-mono text-[11.5px] font-medium uppercase tracking-wider text-[#6f6e69] mb-1.5">
              {isNew ? "NEW PROJECT" : "EDIT PROJECT"}
            </div>
            <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-[#151515] m-0 mb-1">
              {isNew ? "Create project" : order?.orderNo || ""}
            </h2>
            <p className="text-[13.5px] text-[#6f6e69] m-0">
              Fill what you know now. The team can complete it later.
            </p>
          </div>

          {/* Modal Body */}
          <div className="px-[26px] py-[14px] flex flex-col gap-4 max-h-[calc(85vh-150px)] overflow-y-auto">
            {/* Top Row: Order no., Deal close date, Target handover */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Order no.</span>
                <input
                  id="of-no"
                  type="text"
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value)}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Deal close date</span>
                <input
                  id="of-deal"
                  type="date"
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={dealDate}
                  onChange={(e) => setDealDate(e.target.value)}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Target handover (promised to client)</span>
                <input
                  id="of-target"
                  type="date"
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                  value={handoverBy}
                  onChange={(e) => setHandoverBy(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Client */}
            <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-[#151515] m-0">Client</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Client / company name *</span>
                  <input
                    id="of-cname"
                    type="text"
                    required
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={cname}
                    onChange={(e) => setCname(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Contact person</span>
                  <input
                    id="of-contact"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Phone</span>
                  <input
                    id="of-phone"
                    type="tel"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Email</span>
                  <input
                    id="of-email"
                    type="email"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>GST no.</span>
                  <input
                    id="of-gst"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={gst}
                    onChange={(e) => setGst(e.target.value)}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Billing address</span>
                <textarea
                  id="of-billing"
                  rows={2}
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all resize-y"
                  value={billing}
                  onChange={(e) => setBilling(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Site & project */}
            <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-[#151515] m-0">Site & project</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Project / brand name</span>
                  <input
                    id="of-project"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={project}
                    onChange={(e) => setProject(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Area (sq ft)</span>
                  <input
                    id="of-area"
                    type="number"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Site address</span>
                <textarea
                  id="of-addr"
                  rows={2}
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all resize-y"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>City</span>
                  <input
                    id="of-city"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>State</span>
                  <input
                    id="of-state"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </label>

                <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                  <span>Sales person</span>
                  <input
                    id="of-sales"
                    list="salesList"
                    type="text"
                    className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                    value={salesPerson}
                    onChange={(e) => setSalesPerson(e.target.value)}
                  />
                  <datalist id="salesList">
                    {salesList.map((x) => (
                      <option key={x} value={x} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div>
                <div className="text-[12.5px] font-bold text-[#6f6e69] mb-1.5">
                  Product lines (picks the matching T&amp;C)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRODUCTS.map((p) => {
                    const isSelected = prods.has(p.k);
                    return (
                      <button
                        key={p.k}
                        type="button"
                        aria-pressed={isSelected}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-all ${
                          isSelected
                            ? "bg-[#151515] text-white border-[#151515]"
                            : "bg-white text-[#151515] border-[#e5e4de] hover:border-[#151515]"
                        }`}
                        onClick={() => handleProductToggle(p.k)}
                      >
                        {p.l}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Project status</span>
                <select
                  id="of-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all"
                >
                  <option value="active">Active</option>
                  <option value="hold">On hold</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </label>
            </div>

            {/* Section: Project team (only if isNew) */}
            {isNew && (
              <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
                <h3 className="text-[14px] font-bold text-[#151515] m-0">Project team</h3>
                {memberList.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {memberList.map((m) => {
                        const isSelected = team.has(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            aria-pressed={isSelected}
                            className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-all inline-flex items-center gap-2 ${
                              isSelected
                                ? "bg-[#151515] text-white border-[#151515]"
                                : "bg-white text-[#151515] border-[#e5e4de] hover:border-[#151515]"
                            }`}
                            onClick={() => handleTeamToggle(m.id)}
                          >
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0 border border-white"
                              style={{ backgroundColor: hue(m.id) }}
                            >
                              {initials(m.name)}
                            </span>
                            <span>{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[12.5px] text-[#6f6e69] m-0">
                      People on the team see this project and can be given its tasks.
                    </p>
                  </>
                ) : (
                  <p className="text-[13px] text-[#6f6e69] m-0">
                    No users yet. Add them in Settings → Users &amp; roles.
                  </p>
                )}
              </div>
            )}

            {/* Section: Project timeline (only if isNew) */}
            {isNew && (
              <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-[14px] font-bold text-[#151515] m-0">Project timeline</h3>
                  <span className="text-[12.5px] font-semibold text-[#6f6e69]">
                    Total {totalDays} {totalDays === 1 ? "day" : "days"}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#6f6e69] m-0">
                  Days allowed for each step. Step 1 counts from the deal close date; each next step counts from the day the previous one is done.
                </p>

                <div className="flex flex-col">
                  {STAGES.map((g, i) => (
                    <div
                      key={g.k}
                      className="grid grid-cols-[30px_minmax(0,1fr)_84px_120px] gap-2.5 items-center py-2 border-b border-[#f0eee6] text-[13.5px]"
                    >
                      <span className="font-mono text-[11.5px] text-[#6f6e69]">
                        {pad(i + 1, 2)}
                      </span>
                      <label htmlFor={`ot-${i}`} className="font-semibold text-[#151515] truncate cursor-pointer">
                        {g.t} <span className="font-normal text-[#6f6e69]">· {g.team}</span>
                      </label>
                      <input
                        id={`ot-${i}`}
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        className="bg-[#f4f3ef] border border-transparent rounded-[10px] px-2.5 py-1.5 text-[13.5px] text-[#151515] font-mono text-right focus:bg-white focus:outline-none focus:border-[#151515]"
                        value={plan[i] ?? 0}
                        onChange={(e) => handlePlanChange(i, e.target.value)}
                      />
                      <span className="text-[12px] text-[#6f6e69] text-right">
                        due {fds(dues[i])}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-2 font-bold text-[13.5px]">
                  <span>Planned handover</span>
                  <span className={isAfterTarget ? "text-[#e0453f]" : "text-[#151515]"}>
                    {fd(plannedEnd)}
                    {isAfterTarget ? ` · after target ${fd(handoverBy)}` : ""}
                  </span>
                </div>
              </div>
            )}

            {/* Section: Items */}
            <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-[#151515] m-0">Items</h3>
              <div className="grid grid-cols-[minmax(0,2fr)_70px_minmax(0,1.2fr)_minmax(0,1.4fr)_40px] gap-2 items-center text-[12px] text-[#6f6e69] font-bold">
                <span>Item / machine</span>
                <span>Qty</span>
                <span>Vendor (internal)</span>
                <span>Remarks</span>
                <span></span>
              </div>
              <div className="flex flex-col gap-2">
                {items.map((it, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-[minmax(0,2fr)_70px_minmax(0,1.2fr)_minmax(0,1.4fr)_40px] gap-2 items-center"
                  >
                    <input
                      aria-label="Item / machine"
                      className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515]"
                      value={it.name || ""}
                      placeholder="Item / machine"
                      onChange={(e) => handleItemChange(idx, "name", e.target.value)}
                    />
                    <input
                      aria-label="Quantity"
                      type="number"
                      min="0"
                      className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-2 py-2 text-[13.5px] text-[#151515] font-mono text-center focus:bg-white focus:outline-none focus:border-[#151515]"
                      value={it.qty == null ? 1 : it.qty}
                      onChange={(e) => handleItemChange(idx, "qty", e.target.value)}
                    />
                    <input
                      aria-label="Vendor"
                      className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515]"
                      value={it.vendor || ""}
                      placeholder="Vendor (internal)"
                      onChange={(e) => handleItemChange(idx, "vendor", e.target.value)}
                    />
                    <input
                      aria-label="Remarks"
                      className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515]"
                      value={it.note || ""}
                      placeholder="Size, colour, remarks"
                      onChange={(e) => handleItemChange(idx, "note", e.target.value)}
                    />
                    <button
                      type="button"
                      className="w-10 h-10 rounded-[12px] border border-[#e5e4de] bg-white text-[#6f6e69] hover:text-[#151515] hover:border-[#151515] flex items-center justify-center font-bold text-sm transition-all"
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
                  className="px-3.5 py-1.5 rounded-full border border-[#e5e4de] bg-white text-[13px] font-semibold text-[#151515] hover:bg-[#f4f3ef] hover:border-[#151515] inline-flex items-center gap-1.5 transition-all"
                  onClick={addItemRow}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  <span>Add item</span>
                </button>
              </div>
            </div>

            {/* Section: Promised to client */}
            <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-[#151515] m-0">Promised to client</h3>
              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>
                  Anything committed in the deal: free items, special colours, extra training, delivery promises
                </span>
                <textarea
                  id="of-prom"
                  rows={3}
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all resize-y"
                  value={promises}
                  onChange={(e) => setPromises(e.target.value)}
                />
              </label>
            </div>

            {/* Section: Terms & conditions */}
            <div className="border-t border-[#ebe9e0] pt-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-bold text-[#151515] m-0">Terms &amp; conditions</h3>
              {lib.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {lib.map((sec) => {
                    const isChecked = selTnc.has(sec.key);
                    return (
                      <label
                        key={sec.key}
                        className={`flex gap-2.5 items-start p-2.5 sm:p-3 border rounded-[14px] cursor-pointer text-[13.5px] font-semibold transition-all select-none ${
                          isChecked
                            ? "bg-[#ecdb26] border-[#ecdb26] text-[#151515]"
                            : "bg-white border-[#e5e4de] text-[#151515] hover:border-[#151515]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="w-[18px] h-[18px] mt-0.5 accent-[#151515] shrink-0"
                          checked={isChecked}
                          onChange={() => handleTncToggle(sec.key)}
                        />
                        <span className="leading-snug">{sec.title}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13px] text-[#6f6e69] m-0">
                  The T&amp;C library is empty. Add sections in Settings → T&amp;C library.
                </p>
              )}

              {!isNew && lib.length > 0 && (
                <label className="flex gap-2.5 items-center text-[13.5px] font-medium text-[#151515] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    id="of-refresh"
                    className="w-4 h-4 accent-[#151515] rounded"
                    checked={refreshTnc}
                    onChange={(e) => setRefreshTnc(e.target.checked)}
                  />
                  <span>Replace this project's T&amp;C with the latest library text</span>
                </label>
              )}

              <label className="flex flex-col gap-1.5 text-[12.5px] font-bold text-[#6f6e69]">
                <span>Project-specific terms (one point per line)</span>
                <textarea
                  id="of-extra"
                  rows={3}
                  className="bg-[#f4f3ef] border border-transparent rounded-[12px] px-3 py-2.5 text-[13.5px] text-[#151515] font-medium focus:bg-white focus:outline-none focus:border-[#151515] transition-all resize-y"
                  value={extraTerms}
                  onChange={(e) => setExtraTerms(e.target.value)}
                />
              </label>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end items-center gap-2.5 p-[14px_26px] border-t border-[#ebe9e0] sticky bottom-0 bg-white rounded-b-[26px]">
            <button
              type="button"
              className="px-5 py-2.5 rounded-full border border-[#e5e4de] bg-white text-[13.5px] font-semibold text-[#151515] hover:bg-[#f4f3ef] transition-colors"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-full bg-[#151515] text-white text-[13.5px] font-semibold hover:bg-black transition-colors disabled:opacity-50"
            >
              {isNew ? "Create project" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
