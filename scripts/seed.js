const fs = require("fs");
const path = require("path");

const pad = (n, w = 2) => String(n).padStart(w, "0");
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

const DEFAULT_PLAN = [2, 2, 3, 30, 30, 2, 2, 25, 5];

const config = {
  company: {
    name: "Winera International Pvt. Ltd.",
    address: "Surat, Gujarat",
    phone: "",
    web: "winera.in",
    signatory: "",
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

const orders = {
  oDemoA: {
    id: "oDemoA",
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
  oDemoB: {
    id: "oDemoB",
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
      { name: "Trampoline park structure", qty: 1, vendor: "Factory C", note: "" },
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
};

const logs = {
  oDemoA: [
    { id: "a1", type: "created", text: "Order file created", by: "u1", at: ts(-24) },
    { id: "a2", type: "payment", amount: 2478000, date: dd(-23), ptype: "Advance", mode: "NEFT / RTGS", ref: "UTR 5520193", text: "Payment entered", by: "u2", at: ts(-23) },
    { id: "a3", type: "stage", text: "Signed step 3: Order Placed with Vendor\nFactory confirmed 35-day production.", by: "u3", at: ts(-20) },
    { id: "a4", type: "note", kind: "client", text: "Client asked about delivery. Told them production ready mid-month, then shipping.", by: "u1", at: ts(-6) },
    {
      id: "a5",
      type: "note",
      kind: "client",
      text: "Status update shared with client:\nHello Mr. Mehul Patel,\n\nStatus update for your order WIN-2026-014 (Funtown Play Zone, Ahmedabad) from Winera International:\n\n✅ Order confirmed – 6 Nov 2026\n✅ Proforma invoice issued – 8 Nov 2026\n✅ Order placed with factory – 10 Nov 2026\n➡️ Now: Manufacturing in progress, expected ready by 15 Dec 2026\n🎯 Target handover: 8 Feb 2027\n\nFor any query, please contact A. Shah.\n– Team Winera International",
      by: "demo-me",
      at: new Date().toISOString(),
    },
  ],
  oDemoB: [
    { id: "b1", type: "note", kind: "issue", text: "Site flooring delayed by client contractor. Installation may slip by 4 days.", by: "u4", at: ts(-5) },
  ],
};

const dbData = { config, orders, logs };
const dbPath = path.join(__dirname, "..", "data", "db.json");
fs.writeFileSync(dbPath, JSON.stringify(dbData, null, 2), "utf-8");
console.log("Seeded data/db.json successfully!");

// Also sync into MongoDB directly
async function syncMongo() {
  try {
    const mongoose = require("mongoose");
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/winera_order_desk", {
      serverSelectionTimeoutMS: 2000,
    });
    console.log("Connected to MongoDB for seeding...");
    const db = mongoose.connection.db;

    // Config
    await db.collection("configs").deleteMany({});
    await db.collection("configs").insertOne(config);

    // Orders
    await db.collection("orders").deleteMany({});
    const ordersList = Object.entries(orders).map(([orderId, o]) => ({
      ...o,
      orderId,
      id: orderId,
    }));
    await db.collection("orders").insertMany(ordersList);

    // Logs
    await db.collection("logs").deleteMany({});
    const logsList = [];
    Object.entries(logs).forEach(([orderId, list]) => {
      list.forEach((l) => logsList.push({ ...l, orderId, logId: l.id }));
    });
    if (logsList.length) {
      await db.collection("logs").insertMany(logsList);
    }
    console.log("Synced clean seed data to MongoDB successfully!");
    await mongoose.disconnect();
  } catch (err) {
    console.log("MongoDB sync skipped or failed:", err.message);
  }
}

syncMongo();
