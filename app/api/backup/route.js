import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Task from "@/models/Task";
import Member from "@/models/Member";
import Cred from "@/models/Cred";
import Log from "@/models/Log";
import Config from "@/models/Config";

const BACKUP_DIR = path.join(process.cwd(), "backups");

function cleanDoc(doc) {
  if (!doc || typeof doc !== "object") return doc;
  const { _id, __v, ...rest } = doc;
  return rest;
}

function safeFilename(name) {
  return path.basename(String(name || "")).replace(/[^a-zA-Z0-9._-]/g, "");
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const fileParam = searchParams.get("file");

    // Download a specific local backup file
    if (fileParam) {
      const safe = safeFilename(fileParam);
      if (!safe || !safe.endsWith(".json")) {
        return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
      }
      const fullPath = path.join(BACKUP_DIR, safe);
      const raw = await fs.readFile(fullPath, "utf-8");
      return new NextResponse(raw, {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": `attachment; filename="${safe}"`,
        },
      });
    }

    await connectDB();

    const [ordersCount, tasksCount, membersCount, credsCount, logsCount, configsCount] =
      await Promise.all([
        Order.countDocuments(),
        Task.countDocuments(),
        Member.countDocuments(),
        Cred.countDocuments(),
        Log.countDocuments(),
        Config.countDocuments(),
      ]);

    // List local backup files in /backups
    let snapshots = [];
    try {
      await fs.mkdir(BACKUP_DIR, { recursive: true });
      const entries = await fs.readdir(BACKUP_DIR);
      const jsonFiles = entries.filter((f) => f.endsWith(".json")).sort().reverse();

      for (const fname of jsonFiles.slice(0, 20)) {
        try {
          const full = path.join(BACKUP_DIR, fname);
          const stat = await fs.stat(full);
          const raw = await fs.readFile(full, "utf-8");
          const parsed = JSON.parse(raw);
          snapshots.push({
            filename: fname,
            size: stat.size,
            exportedAt: parsed.exportedAt || stat.mtime.toISOString(),
            counts: parsed.counts || {},
          });
        } catch {}
      }
    } catch {}

    return NextResponse.json({
      success: true,
      liveCounts: {
        orders: ordersCount,
        tasks: tasksCount,
        members: membersCount,
        creds: credsCount,
        logs: logsCount,
        configs: configsCount,
      },
      snapshots,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    let createdBy = "Admin";
    try {
      const body = await request.json();
      if (body?.createdBy) createdBy = body.createdBy;
    } catch {}

    await connectDB();

    const [orders, tasks, members, creds, logs, configs] = await Promise.all([
      Order.find({}).lean(),
      Task.find({}).lean(),
      Member.find({}).lean(),
      Cred.find({}).lean(),
      Log.find({}).lean(),
      Config.find({}).lean(),
    ]);

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    const filename = `winera-backup-${stamp}.json`;

    const backup = {
      version: 1,
      app: "Winera Order Desk",
      exportedAt: now.toISOString(),
      exportedBy: createdBy,
      counts: {
        orders: orders.length,
        tasks: tasks.length,
        members: members.length,
        creds: creds.length,
        logs: logs.length,
        configs: configs.length,
      },
      data: {
        orders: orders.map(cleanDoc),
        tasks: tasks.map(cleanDoc),
        members: members.map(cleanDoc),
        creds: creds.map(cleanDoc),
        logs: logs.map(cleanDoc),
        configs: configs.map(cleanDoc),
      },
    };

    // Save local server copy in /backups
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    await fs.writeFile(
      path.join(BACKUP_DIR, filename),
      JSON.stringify(backup, null, 2),
      "utf-8"
    );

    return NextResponse.json({
      success: true,
      filename,
      backup,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    let backup = body?.backup;

    if (!backup && body?.filename) {
      const safe = safeFilename(body.filename);
      const raw = await fs.readFile(path.join(BACKUP_DIR, safe), "utf-8");
      backup = JSON.parse(raw);
    }

    if (!backup || !backup.data || typeof backup.data !== "object") {
      return NextResponse.json(
        { error: "Invalid backup file format." },
        { status: 400 }
      );
    }

    const d = backup.data;
    if (!Array.isArray(d.orders) || !Array.isArray(d.members)) {
      return NextResponse.json(
        { error: "Backup is missing required orders or members data." },
        { status: 400 }
      );
    }

    await connectDB();

    // Restore each collection cleanly
    await Promise.all([
      Order.deleteMany({}),
      Task.deleteMany({}),
      Member.deleteMany({}),
      Cred.deleteMany({}),
      Log.deleteMany({}),
      Config.deleteMany({}),
    ]);

    if (d.orders?.length) await Order.insertMany(d.orders.map(cleanDoc));
    if (d.tasks?.length) await Task.insertMany(d.tasks.map(cleanDoc));
    if (d.members?.length) await Member.insertMany(d.members.map(cleanDoc));
    if (d.creds?.length) await Cred.insertMany(d.creds.map(cleanDoc));
    if (d.logs?.length) await Log.insertMany(d.logs.map(cleanDoc));
    if (d.configs?.length) await Config.insertMany(d.configs.map(cleanDoc));

    return NextResponse.json({
      success: true,
      counts: {
        orders: d.orders?.length || 0,
        tasks: d.tasks?.length || 0,
        members: d.members?.length || 0,
        creds: d.creds?.length || 0,
        logs: d.logs?.length || 0,
        configs: d.configs?.length || 0,
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
