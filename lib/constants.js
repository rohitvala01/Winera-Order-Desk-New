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

export const PCOLOR = {
  softplay: "#d6408a",
  arcade: "#e2701f",
  vr: "#3f74d8",
  trampoline: "#17a07f",
  bowling: "#8a56d6",
  bumper: "#e0453f",
  lasertag: "#c93a86",
  ar: "#2f8ccc",
  cricket: "#23945a",
  hypergrid: "#5b4fe0",
  other: "#6f6e69",
};

/* 10 STAGES: k key, l label, o options, d date, i internal (hidden in client copy) */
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
      { k: "readyBy", l: "Expected production ready date", d: 1, cal: "Production ready", until: "mfg" },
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
      { k: "eta", l: "ETA India", d: 1, cal: "ETA India", until: "customs" },
    ],
  },
  {
    k: "customs",
    t: "Custom Clearance",
    s: "Customs",
    todo: "Clear customs",
    team: "Logistics",
    client: "Customs clearance completed",
    dl: "Clearance date",
    f: [
      { k: "cha", l: "CHA / clearing agent", i: 1 },
      { k: "boe", l: "Bill of entry no." },
      { k: "port", l: "Port / ICD" },
      { k: "exam", l: "Customs examination", o: ["Not required", "Done", "Pending"] },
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
      { k: "arrivedAt", l: "Arrived at", o: ["Warehouse", "On site"] },
      { k: "location", l: "Warehouse location", i: 1 },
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
      { k: "vehicles", l: "Vehicles", multi: true },
      { k: "driver", l: "Driver contact" },
      { k: "deliveryBy", l: "Expected delivery at site", d: 1, cal: "Delivery at site", until: "install" },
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
      { k: "doneBy", l: "Expected completion", d: 1, cal: "Installation completion", until: "handover" },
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
      { k: "warranty", l: "Warranty start date", d: 1, cal: "Warranty start" },
    ],
  },
];

export const STEP_KEYS = STAGES.map((s) => s.k);
export const N = STAGES.length;

export const TEAMS = ["Sales", "Accounts", "Purchase", "Logistics", "Installation", "Project"];

export const TEAM_COLOR = {
  Sales: "#e9a6e3",
  Accounts: "#c9bdf3",
  Purchase: "#a996ee",
  Logistics: "#e6d21c",
  Installation: "#bfbeb8",
  Project: "#151515",
};

export const NOTE_TYPES = {
  client: "Client communication",
  note: "Internal note",
  issue: "Issue / problem",
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const DOW_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const DEFAULT_PLAN = [2, 2, 3, 30, 30, 5, 2, 2, 25, 5];

export const TABS = [
  ["dashboard", "Dashboard", "Overview, charts, steps due"],
  ["projects", "Projects", "Pipeline, project files, signing"],
  ["calendar", "Calendar", "Tasks day by day"],
  ["performance", "Performance", "On-time % by team and person"],
  ["export", "Export", "Download data to Excel"],
  ["settings", "Settings", "View T&C, timeline, company details"],
];

export const PERMS = [
  {
    g: "Projects",
    items: [
      ["allProjects", "See all projects", "Off: only projects they are added to"],
      ["createProject", "Create new projects", ""],
      ["editProject", "Edit project details & T&C", ""],
      ["editTimeline", "Edit project timeline", "Days allowed per step"],
      ["manageTeam", "Add / remove project team", ""],
      ["reopen", "Reopen signed steps", ""],
      ["notes", "Add notes & log client updates", ""],
      ["download", "Download order file", ""],
    ],
  },
  {
    g: "Calendar & tasks",
    items: [
      ["allTasks", "See everyone's tasks", "Off: own tasks and their projects' tasks"],
      ["addTasks", "Add, edit & delete tasks", ""],
    ],
  },
  {
    g: "Admin",
    items: [["admin", "Admin: manage users & settings", "Full access to every tab and action"]],
  },
];

export const PERM_KEYS = PERMS.flatMap((g) => g.items.map((i) => i[0]));
export const TAB_KEYS = TABS.map((t) => t[0]);

export const ROLES = {
  admin: { l: "Admin", team: "Project", tone: "lav", tabs: TAB_KEYS, perms: PERM_KEYS, steps: STEP_KEYS },
  manager: {
    l: "Project manager",
    team: "Project",
    tone: "yel",
    tabs: TAB_KEYS,
    perms: ["allProjects", "createProject", "editProject", "editTimeline", "manageTeam", "reopen", "notes", "download", "allTasks", "addTasks"],
    steps: ["install", "handover"],
  },
  sales: {
    l: "Sales",
    team: "Sales",
    tone: "pink",
    tabs: ["dashboard", "projects", "calendar", "performance"],
    perms: ["createProject", "editProject", "manageTeam", "notes", "download", "addTasks"],
    steps: ["deal"],
  },
  accounts: {
    l: "Accounts",
    team: "Accounts",
    tone: "lav",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "notes", "download", "addTasks"],
    steps: ["pi"],
  },
  purchase: {
    l: "Purchase",
    team: "Purchase",
    tone: "lav",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "editTimeline", "notes", "addTasks"],
    steps: ["vendor", "mfg"],
  },
  logistics: {
    l: "Logistics",
    team: "Logistics",
    tone: "yel",
    tabs: ["dashboard", "projects", "calendar"],
    perms: ["allProjects", "notes", "addTasks"],
    steps: ["shipped", "customs", "warehouse", "dispatch"],
  },
  install: {
    l: "Installation",
    team: "Installation",
    tone: "white",
    tabs: ["projects", "calendar"],
    perms: ["notes", "addTasks"],
    steps: ["install"],
  },
  viewer: { l: "Viewer", team: "", tone: "grey", tabs: ["projects"], perms: ["allProjects"], steps: [] },
  custom: { l: "Custom", team: "", tone: "white", tabs: [], perms: [], steps: [] },
};

export const DEMO_NAMES = {
  "demo-me": "You (preview)",
  u1: "A. Shah",
  u2: "P. Mehta",
  u3: "K. Desai",
  u4: "R. Joshi",
  u5: "S. Khan",
  u6: "N. Patel",
  u7: "M. Trivedi",
  m0: "Admin",
  m1: "A. Shah",
  m2: "P. Mehta",
  m3: "K. Desai",
  m4: "R. Joshi",
  m5: "S. Khan",
  m6: "N. Patel",
  m7: "M. Trivedi",
};

export const STATE_LABEL = {
  act: "In progress",
  hold: "On hold",
  fin: "Handed over",
  can: "Cancelled",
  od: "Delayed",
};

export const AVCOL = ["#151515", "#7a5bd4", "#cf3f86", "#d26a16", "#24865f", "#3567c9", "#a8453a", "#5c5853", "#8b6a00"];

export const ICONS = {
  softplay: '<path d="M3 21V9l4-3 4 3v12"/><path d="M11 12c4 0 5 3 6 6l1 3"/><path d="M7 21v-5"/>',
  arcade: '<rect x="4" y="13" width="16" height="7" rx="2"/><path d="M12 13V7"/><circle cx="12" cy="5" r="2"/><circle cx="16.5" cy="16.5" r="1"/>',
  vr: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3.5l-2-2.5h-3l-2 2.5H5a2 2 0 0 1-2-2z"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/>',
  trampoline: '<ellipse cx="12" ry="3" rx="9" cy="9"/><path d="M5 11l-1 8M19 11l1 8M12 12v7"/>',
  bowling: '<path d="M10 3h4c0 3-1 4-1 5 0 1 3 3 3 7 0 3-2 6-4 6s-4-3-4-6c0-4 3-6 3-7 0-1-1-2-1-5z"/><path d="M10.5 9h3"/>',
  bumper: '<path d="M5 15l1.5-5h11L19 15"/><rect x="3" y="15" width="18" height="4" rx="2"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/><path d="M12 10V5"/>',
  lasertag: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  ar: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  cricket: '<path d="M14 4l6 6-9 9-3-3z"/><path d="M8 16l-4 4"/><circle cx="18" cy="18" r="2"/>',
  hypergrid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>',
  other: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  board: '<rect x="3.5" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="16.5" y="4" width="4" height="7" rx="1.5"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.2 2.5 3.8 5.5"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 16l4-4-4-4M19 12H9"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  userplus: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M19 8v6M16 11h6"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
};
