export const PRODUCTS = [
  { k: "softplay", l: "Softplay" },
  { k: "arcade", l: "Arcade" },
  { k: "vr", l: "VR" },
  { k: "trampoline", l: "Trampoline park" },
  { k: "bowling", l: "Bowling alley" },
  { k: "bumper", l: "Bumper cars" },
  { k: "lasertag", l: "Laser tag" },
  { k: "ar", l: "AR / interactive" },
  { k: "cricket", l: "Cricket" },
  { k: "hypergrid", l: "Hypergrid" },
  { k: "other", l: "Other" },
];

export const PL = Object.fromEntries(PRODUCTS.map((p) => [p.k, p.l]));

/* f: k key, l label, o options, d date, n number (rupees), i internal (hidden in client copy) */
export const STAGES = [
  {
    k: "deal",
    t: "Deal Closed & Submitted",
    s: "Deal closed",
    todo: "Close deal & submit to company",
    team: "Sales",
    client: "Order confirmed",
    dl: "Submitted to company on",
    f: [
      { k: "poRef", l: "Client PO / agreement no." },
      { k: "layout", l: "Layout / design approved by client", o: ["Yes", "No", "Pending"] },
      { k: "submittedTo", l: "Submitted to (name)", i: 1 },
    ],
  },
  {
    k: "pi",
    t: "PI Issued",
    s: "PI issued",
    todo: "Issue PI",
    team: "Accounts",
    client: "Proforma invoice issued",
    dl: "PI date",
    f: [
      { k: "piNo", l: "PI number" },
      { k: "piAmount", l: "PI amount incl. GST (₹)", n: 1 },
      { k: "sentVia", l: "Sent to client via", o: ["Email", "WhatsApp", "Hand delivery"] },
    ],
  },
  {
    k: "vendor",
    t: "Order Placed with Vendor",
    s: "Vendor order",
    todo: "Place order with vendor",
    team: "Purchase",
    client: "Order placed with factory",
    dl: "Order date",
    f: [
      { k: "vendor", l: "Vendor / factory", i: 1 },
      { k: "vendorInv", l: "Vendor PI / invoice no.", i: 1 },
      { k: "readyBy", l: "Expected production ready date", d: 1 },
    ],
  },
  {
    k: "mfg",
    t: "Manufacturing Completed",
    s: "Production",
    todo: "Confirm manufacturing complete",
    team: "Purchase",
    client: "Manufacturing completed",
    dl: "Completion date",
    f: [
      { k: "confirmedBy", l: "Confirmed by (vendor contact / QC person)", i: 1 },
      { k: "photos", l: "Photos / video received", o: ["Yes", "No"] },
      { k: "qc", l: "QC remarks", i: 1 },
    ],
  },
  {
    k: "shipped",
    t: "In Transit: Factory to India",
    s: "Shipped",
    todo: "Ship from factory",
    team: "Logistics",
    client: "Shipped from factory",
    dl: "Dispatch date from factory",
    f: [
      { k: "mode", l: "Mode", o: ["Sea", "Air", "Road"] },
      { k: "forwarder", l: "Forwarder / shipping line", i: 1 },
      { k: "tracking", l: "BL / AWB / container no." },
      { k: "trackLink", l: "Tracking link" },
      { k: "eta", l: "ETA India", d: 1 },
    ],
  },
  {
    k: "warehouse",
    t: "Arrived at Warehouse",
    s: "At warehouse",
    todo: "Receive at warehouse",
    team: "Logistics",
    client: "Arrived at our warehouse",
    dl: "Arrival date",
    f: [
      { k: "location", l: "Warehouse location", i: 1 },
      { k: "customs", l: "Customs cleared", o: ["Yes", "No"] },
      { k: "receivedBy", l: "Received by (name)", i: 1 },
      { k: "condition", l: "Condition on arrival", o: ["All OK", "Damage noted"] },
    ],
  },
  {
    k: "dispatch",
    t: "In Transit to Customer",
    s: "To customer",
    todo: "Dispatch to customer",
    team: "Logistics",
    client: "Dispatched to your site",
    dl: "Dispatch date",
    f: [
      { k: "transporter", l: "Transporter" },
      { k: "lr", l: "LR / vehicle no." },
      { k: "driver", l: "Driver contact" },
      { k: "deliveryBy", l: "Expected delivery at site", d: 1 },
      { k: "balance", l: "Balance payment before dispatch", o: ["Received", "Partial", "Pending"], i: 1 },
    ],
  },
  {
    k: "install",
    t: "Installation Ongoing",
    s: "Installation",
    todo: "Start installation",
    team: "Installation",
    client: "Installation started",
    dl: "Installation start date",
    f: [
      { k: "lead", l: "Installation team lead" },
      { k: "siteReady", l: "Site ready as per checklist", o: ["Yes", "No"] },
      { k: "doneBy", l: "Expected completion", d: 1 },
    ],
  },
  {
    k: "handover",
    t: "Handover Done",
    s: "Handover",
    todo: "Complete handover",
    team: "Project",
    client: "Project handed over",
    dl: "Handover date",
    f: [
      { k: "clientRep", l: "Received by (client name)" },
      { k: "cert", l: "Handover certificate signed", o: ["Yes", "No"] },
      { k: "training", l: "Staff training given", o: ["Yes", "No"] },
      { k: "warranty", l: "Warranty start date", d: 1 },
    ],
  },
];

export const NOTE_TYPES = {
  client: "Client communication",
  note: "Internal note",
  issue: "Issue / problem",
};

export const DEFAULT_PLAN = [2, 2, 3, 30, 30, 2, 2, 25, 5];
export const TEAMS = ["Sales", "Accounts", "Purchase", "Logistics", "Installation", "Project"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const STATE_LABEL = {
  act: "In progress",
  hold: "On hold",
  fin: "Handed over",
  can: "Cancelled",
  od: "Delayed",
};

export const DEMO_NAMES = {
  u1: "A. Shah",
  u2: "P. Mehta",
  u3: "K. Desai",
  u4: "R. Joshi",
  "demo-me": "You (preview)",
};

export const PCOLOR = {
  softplay: "#ee4f84",
  arcade: "#ff7a2f",
  vr: "#4a8df8",
  trampoline: "#1ec8a5",
  bowling: "#b56ce0",
  bumper: "#ff5e57",
  lasertag: "#f0498f",
  ar: "#5fb3e6",
  cricket: "#2fbf71",
  hypergrid: "#7b6cf6",
  other: "#8a94a6",
};

export const AVCOL = [
  "#16b2d5",
  "#ee4f84",
  "#ff7a2f",
  "#4a8df8",
  "#1ec8a5",
  "#b56ce0",
  "#ff5e57",
  "#7b6cf6",
  "#2fbf71",
];

export const ICONS = {
  softplay: '<path d="M3 21V9l4-3 4 3v12"/><path d="M11 12c4 0 5 3 6 6l1 3"/><path d="M7 21v-5"/>',
  arcade: '<rect x="4" y="13" width="16" height="7" rx="2"/><path d="M12 13V7"/><circle cx="12" cy="5" r="2"/><circle cx="16.5" cy="16.5" r="1"/>',
  vr: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.5l-2-2.5h-3l-2 2.5H5a2 2 0 0 1-2-2z"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/>',
  trampoline: '<ellipse cx="12" cy="9" rx="9" ry="3"/><path d="M5 11l-1 8M19 11l1 8M12 12v7"/>',
  bowling: '<path d="M10 3h4c0 3-1 4-1 5 0 1 3 3 3 7 0 3-2 6-4 6s-4-3-4-6c0-4 3-6 3-7 0-1-1-2-1-5z"/><path d="M10.5 9h3"/>',
  bumper: '<path d="M5 15l1.5-5h11L19 15"/><rect x="3" y="15" width="18" height="4" rx="2"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/><path d="M12 10V5"/>',
  lasertag: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  ar: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  cricket: '<path d="M14 4l6 6-9 9-3-3z"/><path d="M8 16l-4 4"/><circle cx="18" cy="18" r="2"/>',
  hypergrid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
  other: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M5 3L2 6M19 3l3 3"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  cross: '<path d="M18 6L6 18M6 6l12 12"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
};
