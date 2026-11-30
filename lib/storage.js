import { connectDB } from "./mongodb.js";
import Order from "../models/Order.js";
import Log from "../models/Log.js";
import Config from "../models/Config.js";
import Task from "../models/Task.js";
import Member from "../models/Member.js";
import fs from "fs/promises";
import path from "path";
import { DEFAULT_PLAN, ROLES } from "./constants.js";
import { presetOf } from "./helpers.js";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

function pad(n, w = 2) {
  return String(n).padStart(w, "0");
}

export function getInitialSeedData() {
  const now = new Date();
  const dd = (n) => {
    const x = new Date(now);
    x.setDate(x.getDate() + n);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  };
  const ts = (n) => {
    const x = new Date(now);
    x.setDate(x.getDate() + n);
    x.setHours(11, 20, 0, 0);
    return x.toISOString();
  };

  const config = {
    key: "global_settings",
    company: {
      name: "Winera International Pvt. Ltd.",
      address: "Surat, Gujarat",
      phone: "+91 98765 43210",
      web: "winera.in",
      signatory: "Authorized Signatory",
    },
    planDays: DEFAULT_PLAN.slice(),
    tnc: [
      {
        key: "general",
        title: "General terms (all projects)",
        products: ["*"],
        text: "Prices as per the approved quotation / PI. GST extra as applicable.\nChinese New Year factory holiday is not counted in the delivery timeline.\nWarranty 12 months from handover against manufacturing defects.",
      },
      {
        key: "softplay",
        title: "Softplay",
        products: ["softplay"],
        text: "Design and colours as per the approved 3D layout.\nNetting, foam pads and balls are wear items.",
      },
      {
        key: "arcade",
        title: "Arcade games",
        products: ["arcade"],
        text: "Each machine needs an earthed 220V point; UPS / stabilizer recommended.\nButtons, joysticks and lights are wear parts.",
      },
    ],
  };

  const tnc = config.tnc.map((t) => ({
    key: t.key,
    title: t.title,
    text: t.text,
  }));

  const mk = (id, role, extra) => ({
    memberId: id,
    id,
    role,
    team: (ROLES[role] && ROLES[role].team) || "Sales",
    active: true,
    phone: "",
    email: "",
    ...presetOf(role),
    ...extra,
  });

  const members = [
    mk("m0", "admin", { name: "You (Main admin)", main: true, login: "admin" }),
    mk("m1", "sales", { name: "A. Shah", phone: "98xxxxxx01", login: "ashah" }),
    mk("m2", "accounts", { name: "P. Mehta", login: "pmehta" }),
    mk("m3", "purchase", { name: "K. Desai", login: "kdesai" }),
    mk("m4", "logistics", { name: "R. Joshi", login: "rjoshi" }),
    mk("m5", "install", { name: "S. Khan", phone: "98xxxxxx05", login: "skhan" }),
  ];

  const sg = (off, by, f, note) => ({
    st: "done",
    date: dd(off),
    f: f || {},
    note: note || "",
    by,
    at: ts(off),
    eb: null,
    ea: null,
  });

  const orders = [
    {
      orderId: "oDemoA",
      orderNo: "WIN-2026-014",
      status: "active",
      dealDate: dd(-24),
      handoverBy: dd(75),
      salesPerson: "A. Shah",
      client: {
        name: "Sample: Funtown Kids Pvt. Ltd.",
        contact: "Mr. Mehul Patel",
        phone: "98xxxxxx10",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Funtown Play Zone",
        area: 4200,
        address: "3rd floor, City Mall",
        city: "Ahmedabad",
        state: "Gujarat",
      },
      products: ["softplay", "arcade"],
      items: [
        { name: "Softplay 3-level structure", qty: 1, vendor: "Factory A", note: "Jungle theme" },
        { name: "Arcade machines (assorted)", qty: 12, vendor: "Factory B", note: "As per model list" },
      ],
      promises: "2 extra air hockey pucks free. Staff training for 2 days.",
      extraTerms: "",
      tnc: tnc,
      plan: DEFAULT_PLAN.slice(),
      team: ["m1", "m3", "m2"],
      stepTeam: { deal: ["m1"], pi: ["m2"], vendor: ["m3"], mfg: ["m3"], shipped: ["m4"] },
      stages: {
        deal: sg(-23, "m1", { poRef: "PO-FT-118", layout: "Yes", submittedTo: "P. Mehta" }),
        pi: sg(-21, "m2", { piNo: "PI/26-27/0142", sentVia: "Email" }),
        vendor: sg(-19, "m3", { vendor: "Factory A + Factory B", vendorInv: "FA-8812 / FB-2291", readyBy: dd(10) }, "Factory confirmed 30-day production."),
      },
      createdAt: ts(-24),
      createdBy: "m1",
      updatedAt: ts(-23),
      updatedBy: "m1",
    },
    {
      orderId: "oDemoB",
      orderNo: "WIN-2026-009",
      status: "active",
      dealDate: dd(-80),
      handoverBy: dd(-3),
      salesPerson: "R. Joshi",
      client: {
        name: "Sample: Skyjump Adventures",
        contact: "Ms. Neha Rao",
        phone: "",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Skyjump Trampoline Park",
        area: 9000,
        address: "",
        city: "Pune",
        state: "Maharashtra",
      },
      products: ["trampoline", "vr"],
      items: [
        { name: "Trampoline park structure", qty: 1, vendor: "Factory C", note: "Commercial grade" },
      ],
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN.slice(),
      team: ["m4", "m5", "m1"],
      stepTeam: { install: ["m5"], handover: ["m5", "m1"] },
      stages: {
        deal: sg(-79, "m1"),
        pi: sg(-78, "m2", { piNo: "PI/26-27/0101" }),
        vendor: sg(-76, "m3", { vendor: "Factory C" }),
        mfg: sg(-40, "m3", { photos: "Yes" }),
        shipped: sg(-38, "m4", { mode: "Sea", tracking: "MSKU 448190-2", eta: dd(-12) }),
        customs: sg(-14, "m4", { cha: "Shree Logistics", boe: "BE 4471902", port: "Nhava Sheva", exam: "Done" }),
        warehouse: sg(-11, "m4", { condition: "All OK" }),
        dispatch: sg(-9, "m4", { transporter: "VRL Logistics", lr: "GJ05 AB 1234", deliveryBy: dd(-6) }),
        install: sg(-5, "m4", { lead: "S. Khan", siteReady: "No", doneBy: dd(0) }, "Flooring not finished at site; team started on available area."),
      },
      createdAt: ts(-80),
      createdBy: "m4",
      updatedAt: ts(-5),
      updatedBy: "m4",
    },
    {
      orderId: "oDemoC",
      orderNo: "WIN-2026-016",
      status: "active",
      dealDate: dd(-6),
      handoverBy: dd(95),
      salesPerson: "A. Shah",
      client: {
        name: "Sample: Game Planet",
        contact: "",
        phone: "",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Game Planet FEC",
        area: "",
        address: "",
        city: "Surat",
        state: "Gujarat",
      },
      products: ["arcade", "vr"],
      items: [],
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN.slice(),
      team: ["m1", "m2"],
      stages: {
        deal: sg(-5, "m1", { layout: "Yes" }),
      },
      createdAt: ts(-6),
      createdBy: "m1",
      updatedAt: ts(-5),
      updatedBy: "m1",
    },
    {
      orderId: "oDemoD",
      orderNo: "WIN-2026-004",
      status: "active",
      dealDate: dd(-120),
      handoverBy: "",
      salesPerson: "A. Shah",
      client: {
        name: "Sample: Bowl-O-Rama",
        contact: "",
        phone: "",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Bowl-O-Rama",
        area: "",
        address: "",
        city: "Rajkot",
        state: "Gujarat",
      },
      products: ["bowling"],
      items: [],
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN.slice(),
      team: ["m1", "m4"],
      stages: {
        deal: sg(-119, "m1"),
        pi: sg(-118, "m2"),
        vendor: sg(-116, "m3"),
        mfg: sg(-85, "m3"),
        shipped: sg(-60, "m4"),
        customs: sg(-58, "m4"),
        warehouse: sg(-56, "m4"),
        dispatch: sg(-55, "m4"),
        install: sg(-30, "m4"),
        handover: sg(-8, "m1", { clientRep: "Mr. Vora", cert: "Yes", training: "Yes", warranty: dd(-8) }),
      },
      createdAt: ts(-120),
      createdBy: "m1",
      updatedAt: ts(-8),
      updatedBy: "m1",
    },
    {
      orderId: "oDemoE",
      orderNo: "WIN-2026-012",
      status: "hold",
      dealDate: dd(-10),
      handoverBy: "",
      salesPerson: "A. Shah",
      client: {
        name: "Sample: Little Steps Play School",
        contact: "",
        phone: "",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Indoor play room",
        area: "",
        address: "",
        city: "Vadodara",
        state: "Gujarat",
      },
      products: ["softplay"],
      items: [],
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN.slice(),
      team: ["m1"],
      stages: {
        deal: sg(-9, "m1"),
        pi: sg(-8, "m2"),
      },
      createdAt: ts(-10),
      createdBy: "m1",
      updatedAt: ts(-8),
      updatedBy: "m1",
    },
    {
      orderId: "oDemoF",
      orderNo: "WIN-2026-017",
      status: "active",
      dealDate: dd(-1),
      handoverBy: dd(110),
      salesPerson: "A. Shah",
      client: {
        name: "Sample: Zone X Arena",
        contact: "",
        phone: "",
        email: "",
        gst: "",
        billing: "",
      },
      site: {
        project: "Zone X",
        area: "",
        address: "",
        city: "Mumbai",
        state: "Maharashtra",
      },
      products: ["lasertag", "hypergrid"],
      items: [],
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN.slice(),
      team: ["m1"],
      stages: {},
      createdAt: ts(-1),
      createdBy: "m1",
      updatedAt: ts(-1),
      updatedBy: "m1",
    },
  ];

  const tasks = [
    {
      taskId: "t1",
      id: "t1",
      title: "Site measurement visit",
      date: dd(0),
      time: "11:00",
      projectId: "oDemoA",
      assignees: ["m1"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t2",
      id: "t2",
      title: "Send factory production photos to client",
      date: dd(3),
      time: "",
      projectId: "oDemoA",
      stepKey: "mfg",
      assignees: ["m3"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t3",
      id: "t3",
      title: "Collect signed PI from client",
      date: dd(-1),
      time: "",
      projectId: "oDemoC",
      stepKey: "pi",
      assignees: ["m2"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t4",
      id: "t4",
      title: "Flooring check with client contractor",
      date: dd(0),
      time: "",
      projectId: "oDemoB",
      assignees: ["m5", "m4"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t5",
      id: "t5",
      title: "Expo stall booking",
      date: dd(6),
      time: "",
      projectId: "",
      assignees: ["m0", "m1"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t6",
      id: "t6",
      title: "Weekly project review",
      date: dd(2),
      time: "16:00",
      projectId: "",
      assignees: ["m0", "m1", "m2", "m3", "m4"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t7",
      id: "t7",
      title: "Handover checklist & staff training plan",
      date: dd(1),
      time: "",
      projectId: "oDemoB",
      stepKey: "handover",
      assignees: ["m5"],
      note: "",
      done: false,
      doneBy: null,
      doneAt: null,
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t8",
      id: "t8",
      title: "Call client about layout approval",
      date: dd(0),
      time: "",
      projectId: "oDemoF",
      assignees: ["m1"],
      note: "",
      done: true,
      doneBy: "m1",
      doneAt: ts(0),
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t9",
      id: "t9",
      title: "Follow up vendor for revised quote",
      date: dd(-4),
      time: "",
      projectId: "oDemoE",
      assignees: ["m3"],
      note: "",
      done: true,
      doneBy: "m3",
      doneAt: ts(-4),
      createdAt: ts(-3),
      createdBy: "m1",
    },
    {
      taskId: "t10",
      id: "t10",
      title: "Warranty card dispatch",
      date: dd(-6),
      time: "",
      projectId: "oDemoD",
      assignees: ["m4"],
      note: "",
      done: true,
      doneBy: "m4",
      doneAt: ts(-6),
      createdAt: ts(-3),
      createdBy: "m1",
    },
  ];

  const dimg = (label, bg) =>
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="' +
        bg +
        '"/><rect x="60" y="250" width="520" height="110" rx="14" fill="#151515" opacity=".12"/><circle cx="500" cy="120" r="50" fill="#fff" opacity=".6"/><text x="60" y="90" font-family="Arial" font-size="34" font-weight="700" fill="#151515">' +
        label +
        '</text><text x="60" y="130" font-family="Arial" font-size="20" fill="#151515" opacity=".6">Sample photo</text></svg>'
    );

  const media = [
    {
      fileId: "f1",
      id: "f1",
      orderId: "oDemoB",
      step: "mfg",
      name: "Factory QC photo.jpg",
      type: "image/svg+xml",
      size: 182000,
      at: ts(-40),
      by: "m3",
      url: dimg("Factory QC photo", "#dcd4f6"),
    },
    {
      fileId: "f2",
      id: "f2",
      orderId: "oDemoB",
      step: "mfg",
      name: "Packed structure.jpg",
      type: "image/svg+xml",
      size: 182000,
      at: ts(-40),
      by: "m3",
      url: dimg("Packed structure", "#cfeedd"),
    },
    {
      fileId: "f3",
      id: "f3",
      orderId: "oDemoB",
      step: "customs",
      name: "Bill of entry.jpg",
      type: "image/svg+xml",
      size: 182000,
      at: ts(-14),
      by: "m4",
      url: dimg("Bill of entry", "#fbd9c4"),
    },
    {
      fileId: "f4",
      id: "f4",
      orderId: "oDemoB",
      step: "install",
      name: "Site progress day 1.jpg",
      type: "image/svg+xml",
      size: 182000,
      at: ts(-5),
      by: "m4",
      url: dimg("Site progress day 1", "#d3e7f8"),
    },
    {
      fileId: "f5",
      id: "f5",
      orderId: "oDemoA",
      step: "vendor",
      name: "Vendor PI.jpg",
      type: "image/svg+xml",
      size: 182000,
      at: ts(-19),
      by: "m3",
      url: dimg("Vendor PI", "#f3c7ee"),
    },
  ];

  // Attach sample media to orders
  orders[0].files = [media[4]];
  orders[1].files = [media[0], media[1], media[2], media[3]];

  const logs = [
    {
      logId: "a1",
      id: "a1",
      orderId: "oDemoA",
      type: "created",
      text: "Project created · 106 days timeline · team: A. Shah, K. Desai, P. Mehta",
      by: "m1",
      at: ts(-24),
    },
    {
      logId: "a3",
      id: "a3",
      orderId: "oDemoA",
      type: "stage",
      text: "Signed step 3: Order Placed with Vendor\nFactory confirmed 30-day production.\nNext step (Production): 30 days",
      by: "m3",
      at: ts(-19),
    },
    {
      logId: "a4",
      id: "a4",
      orderId: "oDemoA",
      type: "note",
      kind: "client",
      text: "Client asked about delivery. Told them production ready mid-month, then shipping.",
      by: "m1",
      at: ts(-6),
    },
    {
      logId: "b1",
      id: "b1",
      orderId: "oDemoB",
      type: "note",
      kind: "issue",
      text: "Site flooring delayed by client contractor. Handover may slip by 4 days.",
      by: "m4",
      at: ts(-5),
    },
  ];

  return { config, members, orders, tasks, media, logs };
}

// Fallback JSON methods
async function readFallbackFile() {
  try {
    const raw = await fs.readFile(DB_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    const seed = getInitialSeedData();
    const mapOrders = {};
    seed.orders.forEach((o) => (mapOrders[o.orderId] = o));
    const mapMembers = {};
    seed.members.forEach((m) => (mapMembers[m.memberId] = m));
    const mapTasks = {};
    seed.tasks.forEach((t) => (mapTasks[t.taskId] = t));
    const mapLogs = {};
    seed.logs.forEach((l) => {
      mapLogs[l.orderId] = mapLogs[l.orderId] || [];
      mapLogs[l.orderId].push(l);
    });
    const mapMedia = {};
    seed.media.forEach((m) => {
      mapMedia[m.orderId] = mapMedia[m.orderId] || [];
      mapMedia[m.orderId].push(m);
    });

    const init = {
      config: seed.config,
      orders: mapOrders,
      members: mapMembers,
      tasks: mapTasks,
      logs: mapLogs,
      media: mapMedia,
    };
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DB_FILE, JSON.stringify(init, null, 2), "utf-8");
    return init;
  }
}

async function writeFallbackFile(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

export async function isMongoAvailable() {
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}

// ==================== ORDERS ====================
export async function getOrders() {
  if (await isMongoAvailable()) {
    let list = await Order.find({}).sort({ updatedAt: -1 }).lean();
    if (list.length === 0) {
      const seed = getInitialSeedData();
      await Order.insertMany(seed.orders);
      await Log.insertMany(seed.logs);
      await Member.insertMany(seed.members);
      await Task.insertMany(seed.tasks);
      await Config.findOneAndUpdate({ key: "global_settings" }, seed.config, { upsert: true });
      list = await Order.find({}).sort({ updatedAt: -1 }).lean();
    }
    const map = {};
    list.forEach((o) => {
      map[o.orderId] = { ...o, id: o.orderId };
    });
    return map;
  } else {
    const file = await readFallbackFile();
    return file.orders || {};
  }
}

export async function createOrder(data) {
  if (await isMongoAvailable()) {
    const created = await Order.create(data);
    return { ...created.toObject(), id: created.orderId };
  } else {
    const file = await readFallbackFile();
    file.orders = file.orders || {};
    file.orders[data.orderId] = { ...data, id: data.orderId };
    await writeFallbackFile(file);
    return file.orders[data.orderId];
  }
}

export async function getOrderById(id) {
  if (await isMongoAvailable()) {
    const found = await Order.findOne({ orderId: id }).lean();
    return found ? { ...found, id: found.orderId } : null;
  } else {
    const file = await readFallbackFile();
    return (file.orders && file.orders[id]) || null;
  }
}

export async function updateOrder(id, patch) {
  if (await isMongoAvailable()) {
    const updated = await Order.findOneAndUpdate(
      { orderId: id },
      { $set: patch },
      { new: true }
    ).lean();
    return updated ? { ...updated, id: updated.orderId } : null;
  } else {
    const file = await readFallbackFile();
    if (!file.orders || !file.orders[id]) return null;
    file.orders[id] = { ...file.orders[id], ...patch };
    await writeFallbackFile(file);
    return file.orders[id];
  }
}

export async function deleteOrder(id) {
  if (await isMongoAvailable()) {
    await Order.deleteOne({ orderId: id });
    await Log.deleteMany({ orderId: id });
    await Task.deleteMany({ projectId: id });
    return true;
  } else {
    const file = await readFallbackFile();
    if (file.orders) delete file.orders[id];
    if (file.logs) delete file.logs[id];
    if (file.tasks) {
      Object.keys(file.tasks).forEach((tid) => {
        if (file.tasks[tid].projectId === id) delete file.tasks[tid];
      });
    }
    await writeFallbackFile(file);
    return true;
  }
}

// ==================== MEMBERS ====================
export async function getMembers() {
  if (await isMongoAvailable()) {
    let list = await Member.find({}).sort({ createdAt: 1 }).lean();
    if (list.length === 0) {
      const seed = getInitialSeedData();
      await Member.insertMany(seed.members);
      list = await Member.find({}).sort({ createdAt: 1 }).lean();
    }
    const map = {};
    list.forEach((m) => {
      map[m.memberId] = { ...m, id: m.memberId };
    });
    return map;
  } else {
    const file = await readFallbackFile();
    return file.members || {};
  }
}

export async function getMemberById(id) {
  if (await isMongoAvailable()) {
    const m = await Member.findOne({ memberId: id }).lean();
    return m ? { ...m, id: m.memberId } : null;
  } else {
    const file = await readFallbackFile();
    return (file.members && file.members[id]) || null;
  }
}

export async function createMember(data) {
  if (await isMongoAvailable()) {
    const created = await Member.create(data);
    return { ...created.toObject(), id: created.memberId };
  } else {
    const file = await readFallbackFile();
    file.members = file.members || {};
    file.members[data.memberId] = { ...data, id: data.memberId };
    await writeFallbackFile(file);
    return file.members[data.memberId];
  }
}

export async function updateMember(id, patch) {
  if (await isMongoAvailable()) {
    const updated = await Member.findOneAndUpdate(
      { memberId: id },
      { $set: patch },
      { new: true }
    ).lean();
    return updated ? { ...updated, id: updated.memberId } : null;
  } else {
    const file = await readFallbackFile();
    if (!file.members || !file.members[id]) return null;
    file.members[id] = { ...file.members[id], ...patch };
    await writeFallbackFile(file);
    return file.members[id];
  }
}

export async function deleteMember(id) {
  if (await isMongoAvailable()) {
    await Member.deleteOne({ memberId: id });
    return true;
  } else {
    const file = await readFallbackFile();
    if (file.members) delete file.members[id];
    await writeFallbackFile(file);
    return true;
  }
}

// ==================== TASKS ====================
export async function getTasks() {
  if (await isMongoAvailable()) {
    let list = await Task.find({}).sort({ date: 1, time: 1 }).lean();
    if (list.length === 0) {
      const seed = getInitialSeedData();
      await Task.insertMany(seed.tasks);
      list = await Task.find({}).sort({ date: 1, time: 1 }).lean();
    }
    const map = {};
    list.forEach((t) => {
      map[t.taskId] = { ...t, id: t.taskId };
    });
    return map;
  } else {
    const file = await readFallbackFile();
    return file.tasks || {};
  }
}

export async function createTask(data) {
  if (await isMongoAvailable()) {
    const created = await Task.create(data);
    return { ...created.toObject(), id: created.taskId };
  } else {
    const file = await readFallbackFile();
    file.tasks = file.tasks || {};
    file.tasks[data.taskId] = { ...data, id: data.taskId };
    await writeFallbackFile(file);
    return file.tasks[data.taskId];
  }
}

export async function updateTask(id, patch) {
  if (await isMongoAvailable()) {
    const updated = await Task.findOneAndUpdate(
      { taskId: id },
      { $set: patch },
      { new: true }
    ).lean();
    return updated ? { ...updated, id: updated.taskId } : null;
  } else {
    const file = await readFallbackFile();
    if (!file.tasks || !file.tasks[id]) return null;
    file.tasks[id] = { ...file.tasks[id], ...patch };
    await writeFallbackFile(file);
    return file.tasks[id];
  }
}

export async function deleteTask(id) {
  if (await isMongoAvailable()) {
    await Task.deleteOne({ taskId: id });
    return true;
  } else {
    const file = await readFallbackFile();
    if (file.tasks) delete file.tasks[id];
    await writeFallbackFile(file);
    return true;
  }
}

// ==================== LOGS ====================
export async function getLogsByOrderId(orderId) {
  if (await isMongoAvailable()) {
    const list = await Log.find({ orderId }).sort({ at: -1 }).lean();
    return list.map((l) => ({ ...l, id: l.logId }));
  } else {
    const file = await readFallbackFile();
    const logs = (file.logs && file.logs[orderId]) || [];
    return [...logs].sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  }
}

export async function addLog(entry) {
  if (await isMongoAvailable()) {
    const created = await Log.create(entry);
    return { ...created.toObject(), id: created.logId };
  } else {
    const file = await readFallbackFile();
    file.logs = file.logs || {};
    file.logs[entry.orderId] = file.logs[entry.orderId] || [];
    const item = { ...entry, id: entry.logId };
    file.logs[entry.orderId].push(item);
    await writeFallbackFile(file);
    return item;
  }
}

export async function deleteLogById(orderId, logId) {
  if (await isMongoAvailable()) {
    await Log.deleteOne({ orderId, logId });
    return true;
  } else {
    const file = await readFallbackFile();
    if (file.logs && file.logs[orderId]) {
      file.logs[orderId] = file.logs[orderId].filter((l) => l.id !== logId && l.logId !== logId);
      await writeFallbackFile(file);
    }
    return true;
  }
}

// ==================== CONFIG ====================
export async function getConfig() {
  if (await isMongoAvailable()) {
    let cfg = await Config.findOne({ key: "global_settings" }).lean();
    if (!cfg) {
      const seed = getInitialSeedData();
      cfg = await Config.create(seed.config);
    }
    return cfg;
  } else {
    const file = await readFallbackFile();
    return file.config || {};
  }
}

export async function updateConfig(patch) {
  if (await isMongoAvailable()) {
    const updated = await Config.findOneAndUpdate(
      { key: "global_settings" },
      { $set: patch },
      { new: true, upsert: true }
    ).lean();
    return updated;
  } else {
    const file = await readFallbackFile();
    file.config = { ...(file.config || {}), ...patch };
    await writeFallbackFile(file);
    return file.config;
  }
}
