import { connectDB } from "./mongodb.js";
import Order from "@/models/Order";
import Log from "@/models/Log";
import Config from "@/models/Config";
import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const DEFAULT_PLAN = [2, 2, 3, 30, 30, 2, 2, 25, 5];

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
    x.setHours(15, 20, 0, 0);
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
    planDays: DEFAULT_PLAN,
    tnc: [
      {
        key: "general",
        title: "General terms (all orders)",
        products: ["*"],
        text: "Prices as per the approved quotation / PI. GST extra as applicable.\nPayment as per PI. Material is dispatched only after full payment.\nChinese New Year factory holiday is not counted in the delivery timeline.\nWarranty 12 months from handover against manufacturing defects.",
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

  const tnc = config.tnc.slice(0, 3).map((t) => ({
    key: t.key,
    title: t.title,
    text: t.text,
  }));

  const orders = [
    {
      orderId: "oDemoA",
      orderNo: "WIN-2026-014",
      status: "active",
      dealDate: dd(-24),
      handoverBy: dd(70),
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
      value: { amount: 4200000, gst: 18 },
      promises: "2 extra air hockey pucks free. Staff training for 2 days.",
      extraTerms: "",
      tnc,
      plan: DEFAULT_PLAN,
      stages: {
        deal: {
          st: "done",
          date: dd(-24),
          f: { poRef: "PO-FT-118", layout: "Yes", submittedTo: "P. Mehta" },
          note: "",
          by: "u1",
          at: ts(-24),
        },
        pi: {
          st: "done",
          date: dd(-22),
          f: { piNo: "PI/26-27/0142", piAmount: 4956000, sentVia: "Email" },
          note: "",
          by: "u2",
          at: ts(-22),
        },
        vendor: {
          st: "done",
          date: dd(-20),
          f: { vendor: "Factory A + Factory B", vendorInv: "FA-8812 / FB-2291", readyBy: dd(15) },
          note: "Factory confirmed 35-day production.",
          by: "u3",
          at: ts(-20),
        },
      },
      createdAt: ts(-24),
      createdBy: "u1",
      updatedAt: ts(-20),
      updatedBy: "u3",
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
      value: { amount: 6500000, gst: 18 },
      promises: "",
      extraTerms: "",
      tnc: [tnc[0]],
      plan: DEFAULT_PLAN,
      stages: {
        deal: { st: "done", date: dd(-80), f: {}, note: "", by: "u4", at: ts(-80) },
        pi: { st: "done", date: dd(-79), f: { piNo: "PI/26-27/0101" }, note: "", by: "u2", at: ts(-79) },
        vendor: { st: "done", date: dd(-77), f: { vendor: "Factory C" }, note: "", by: "u3", at: ts(-77) },
        mfg: { st: "done", date: dd(-40), f: { photos: "Yes" }, note: "", by: "u3", at: ts(-40) },
        shipped: { st: "done", date: dd(-38), f: { mode: "Sea", tracking: "MSKU 448190-2", eta: dd(-12) }, note: "", by: "u4", at: ts(-38) },
        warehouse: { st: "done", date: dd(-11), f: { customs: "Yes", condition: "All OK" }, note: "", by: "u4", at: ts(-11) },
        dispatch: { st: "done", date: dd(-9), f: { transporter: "VRL Logistics", lr: "GJ05 AB 1234", deliveryBy: dd(-6) }, note: "", by: "u4", at: ts(-9) },
        install: { st: "done", date: dd(-5), f: { lead: "Team lead: S. Khan", siteReady: "No", doneBy: dd(4) }, note: "Flooring not finished at site; team started on available area.", by: "u4", at: ts(-5) },
      },
      createdAt: ts(-80),
      createdBy: "u4",
      updatedAt: ts(-5),
      updatedBy: "u4",
    },
  ];

  const logs = [
    { logId: "a1", orderId: "oDemoA", type: "created", text: "Order file created", by: "u1", at: ts(-24) },
    { logId: "a2", orderId: "oDemoA", type: "payment", amount: 2478000, date: dd(-23), ptype: "Advance", mode: "NEFT / RTGS", ref: "UTR 5520193", text: "Payment entered", by: "u2", at: ts(-23) },
    { logId: "a3", orderId: "oDemoA", type: "stage", text: "Signed step 3: Order Placed with Vendor\nFactory confirmed 35-day production.", by: "u3", at: ts(-20) },
    { logId: "a4", orderId: "oDemoA", type: "note", kind: "client", text: "Client asked about delivery. Told them production ready mid-month, then shipping.", by: "u1", at: ts(-6) },
    {
      logId: "a5",
      orderId: "oDemoA",
      type: "note",
      kind: "client",
      text: "Status update shared with client:\nHello Mr. Mehul Patel,\n\nStatus update for your order WIN-2026-014 (Funtown Play Zone, Ahmedabad) from Winera International:\n\n✅ Order confirmed – 6 Nov 2026\n✅ Proforma invoice issued – 8 Nov 2026\n✅ Order placed with factory – 10 Nov 2026\n➡️ Now: Manufacturing in progress, expected ready by 15 Dec 2026\n🎯 Target handover: 8 Feb 2027\n\nFor any query, please contact A. Shah.\n– Team Winera International",
      by: "demo-me",
      at: new Date().toISOString(),
    },
    { logId: "b1", orderId: "oDemoB", type: "note", kind: "issue", text: "Site flooring delayed by client contractor. Installation may slip by 4 days.", by: "u4", at: ts(-5) },
  ];

  return { config, orders, logs };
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
    const mapLogs = {};
    seed.logs.forEach((l) => {
      mapLogs[l.orderId] = mapLogs[l.orderId] || [];
      mapLogs[l.orderId].push(l);
    });
    const init = { config: seed.config, orders: mapOrders, logs: mapLogs };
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

// High-level functions for Orders
export async function getOrders() {
  if (await isMongoAvailable()) {
    let list = await Order.find({}).sort({ updatedAt: -1 }).lean();
    if (list.length === 0) {
      // Seed MongoDB
      const seed = getInitialSeedData();
      await Order.insertMany(seed.orders);
      await Log.insertMany(seed.logs);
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
    return true;
  } else {
    const file = await readFallbackFile();
    if (file.orders) delete file.orders[id];
    if (file.logs) delete file.logs[id];
    await writeFallbackFile(file);
    return true;
  }
}

// High-level functions for Logs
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

// High-level functions for Config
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
