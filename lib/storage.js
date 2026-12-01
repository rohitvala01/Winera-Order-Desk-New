import { connectDB } from "./mongodb.js";
import Order from "../models/Order.js";
import Log from "../models/Log.js";
import Config from "../models/Config.js";
import Task from "../models/Task.js";
import Member from "../models/Member.js";
import Cred from "../models/Cred.js";
import { DEFAULT_PLAN, ROLES } from "./constants.js";
import { presetOf } from "./helpers.js";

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

  return { config, members, orders: [], tasks: [], logs: [] };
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
  await connectDB();
  const list = await Order.find({}).sort({ updatedAt: -1 }).lean();
  const map = {};
  list.forEach((o) => {
    map[o.orderId] = { ...o, id: o.orderId };
  });
  return map;
}

export async function createOrder(data) {
  await connectDB();
  const created = await Order.create(data);
  return { ...created.toObject(), id: created.orderId };
}

export async function getOrderById(id) {
  await connectDB();
  const found = await Order.findOne({ orderId: id }).lean();
  return found ? { ...found, id: found.orderId } : null;
}

export async function updateOrder(id, patch) {
  await connectDB();
  const updated = await Order.findOneAndUpdate(
    { orderId: id },
    { $set: patch },
    { new: true }
  ).lean();
  return updated ? { ...updated, id: updated.orderId } : null;
}

export async function deleteOrder(id) {
  await connectDB();
  await Order.deleteOne({ orderId: id });
  await Log.deleteMany({ orderId: id });
  await Task.deleteMany({ projectId: id });
  return true;
}

// ==================== MEMBERS ====================
export async function getMembers() {
  await connectDB();
  let list = await Member.find({}).sort({ createdAt: 1 }).lean();
  if (list.length === 0) {
    const seed = getInitialSeedData();
    await Member.insertMany(seed.members);
    list = await Member.find({}).sort({ createdAt: 1 }).lean();
  }
  const credsList = await Cred.find({}).lean();
  const credMap = {};
  credsList.forEach((c) => {
    credMap[c.memberId] = c;
  });
  const map = {};
  list.forEach((m) => {
    const cred = credMap[m.memberId];
    map[m.memberId] = {
      ...m,
      id: m.memberId,
      lastLogin: cred?.lastLogin || null,
      hasCred: !!(cred && cred.pw),
    };
  });
  return map;
}

export async function getMemberById(id) {
  await connectDB();
  const [m, cred] = await Promise.all([
    Member.findOne({ memberId: id }).lean(),
    Cred.findOne({ memberId: id }).lean(),
  ]);
  return m
    ? {
        ...m,
        id: m.memberId,
        lastLogin: cred?.lastLogin || null,
        hasCred: !!(cred && cred.pw),
      }
    : null;
}

export async function createMember(data) {
  await connectDB();
  const id = data.memberId || data.id || "m" + Date.now();
  const { password, ...rest } = data;
  const payload = { ...rest, memberId: id, id };
  const created = await Member.create(payload);

  if (payload.login || password) {
    await Cred.findOneAndUpdate(
      { memberId: id },
      {
        $set: {
          login: payload.login || "",
          pw: password || "1234",
          lastLogin: null,
        },
      },
      { upsert: true }
    );
  }

  return {
    ...created.toObject(),
    id: created.memberId,
    lastLogin: null,
    hasCred: !!(password || payload.login),
  };
}

export async function updateMember(id, patch) {
  await connectDB();
  const { password, ...rest } = patch;
  const updated = await Member.findOneAndUpdate(
    { memberId: id },
    { $set: rest },
    { new: true }
  ).lean();
  if (!updated) return null;

  if (password || rest.login !== undefined) {
    const existingCred = await Cred.findOne({ memberId: id }).lean();
    const credPatch = {};
    if (rest.login !== undefined) credPatch.login = rest.login;
    if (password) credPatch.pw = password;
    else if (!existingCred) credPatch.pw = "1234";
    await Cred.findOneAndUpdate(
      { memberId: id },
      { $set: credPatch },
      { upsert: true }
    );
  }

  const cred = await Cred.findOne({ memberId: id }).lean();
  return {
    ...updated,
    id: updated.memberId,
    lastLogin: cred?.lastLogin || null,
    hasCred: !!(cred && cred.pw),
  };
}

export async function deleteMember(id) {
  await connectDB();
  await Promise.all([
    Member.deleteOne({ memberId: id }),
    Cred.deleteOne({ memberId: id }),
  ]);
  return true;
}

// ==================== TASKS ====================
export async function getTasks() {
  await connectDB();
  const list = await Task.find({}).sort({ date: 1, time: 1 }).lean();
  const map = {};
  list.forEach((t) => {
    map[t.taskId] = { ...t, id: t.taskId };
  });
  return map;
}

export async function createTask(data) {
  await connectDB();
  const created = await Task.create(data);
  return { ...created.toObject(), id: created.taskId };
}

export async function updateTask(id, patch) {
  await connectDB();
  const updated = await Task.findOneAndUpdate(
    { taskId: id },
    { $set: patch },
    { new: true }
  ).lean();
  return updated ? { ...updated, id: updated.taskId } : null;
}

export async function deleteTask(id) {
  await connectDB();
  await Task.deleteOne({ taskId: id });
  return true;
}

// ==================== LOGS ====================
export async function getLogsByOrderId(orderId) {
  await connectDB();
  const list = await Log.find({ orderId }).sort({ at: -1 }).lean();
  return list.map((l) => ({ ...l, id: l.logId }));
}

export async function addLog(entry) {
  await connectDB();
  const created = await Log.create(entry);
  return { ...created.toObject(), id: created.logId };
}

export async function deleteLogById(orderId, logId) {
  await connectDB();
  await Log.deleteOne({ orderId, logId });
  return true;
}

// ==================== CONFIG ====================
export async function getConfig() {
  await connectDB();
  let cfg = await Config.findOne({ key: "global_settings" }).lean();
  if (!cfg) {
    const seed = getInitialSeedData();
    cfg = await Config.create(seed.config);
  }
  return cfg;
}

export async function updateConfig(patch) {
  await connectDB();
  const updated = await Config.findOneAndUpdate(
    { key: "global_settings" },
    { $set: patch },
    { new: true, upsert: true }
  ).lean();
  return updated;
}
