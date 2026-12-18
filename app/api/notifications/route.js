import { NextResponse } from "next/server";
import { getOrders, getTasks, getRecentLogs, getMemberById, updateMember } from "@/lib/storage";
import { stateOf, today } from "@/lib/helpers";

export const dynamic = "force-dynamic";

function canSeeOrder(user, order) {
  if (!user || !order) return false;
  if (user.main || user.perms?.admin || user.perms?.allProjects) return true;
  const uid = user.id || user.memberId;
  if (!uid) return false;
  if ((order.team || []).includes(uid)) return true;
  const st = order.stepTeam || {};
  return Object.values(st).some((arr) => Array.isArray(arr) && arr.includes(uid));
}

function canSeeTask(user, task, ordersMap) {
  if (!user || !task) return false;
  if (user.main || user.perms?.admin || user.perms?.allProjects) return true;
  const uid = user.id || user.memberId;
  if ((task.assignees || []).includes(uid)) return true;
  const pid = task.projectId || task.orderId;
  if (pid && ordersMap[pid]) {
    return canSeeOrder(user, ordersMap[pid]);
  }
  return false;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get("memberId") || "";

    const [ordersMap, tasksMap, recentLogs, member] = await Promise.all([
      getOrders(),
      getTasks(),
      getRecentLogs(40),
      memberId ? getMemberById(memberId).catch(() => null) : Promise.resolve(null),
    ]);

    const td = today();
    const notifications = [];

    // 1. Recent activity logs (steps signed, reopened, files uploaded, notes, etc.)
    for (const l of recentLogs) {
      const order = ordersMap[l.orderId];
      if (member && order && !canSeeOrder(member, order)) continue;
      if (member && !order && !member.main && !member.perms?.admin) continue;

      const clientName = order?.client?.name || order?.orderNo || "Project";
      const orderNo = order?.orderNo || "";
      const text = String(l.text || "").trim();
      const firstLine = text.split("\n")[0] || "Project updated";
      const kind =
        l.type === "reopen"
          ? "warn"
          : l.type === "stage"
          ? "ok"
          : l.type === "note"
          ? "info"
          : "info";

      notifications.push({
        id: `log_${l.logId || l.id}`,
        kind,
        title:
          l.type === "note"
            ? `Remark · ${clientName}${orderNo ? ` (${orderNo})` : ""}`
            : `${clientName}${orderNo ? ` (${orderNo})` : ""}`,
        body: firstLine,
        by: l.by || "",
        at: l.at || new Date().toISOString(),
        url: l.orderId ? `/projects/${l.orderId}` : "/projects",
        isAlert: false,
      });
    }

    // 2. Tasks (new/assigned tasks, completed tasks, due today, overdue)
    const tasksList = Object.values(tasksMap || {});
    for (const t of tasksList) {
      if (member && !canSeeTask(member, t, ordersMap)) continue;
      const tid = t.taskId || t.id;
      const pid = t.projectId || t.orderId;
      const order = pid ? ordersMap[pid] : null;
      const projLabel = order ? `${order.client?.name || order.orderNo}` : "General task";
      const url = pid ? `/projects/${pid}` : "/calendar";
      const uid = member ? (member.id || member.memberId) : "";
      const isAssignedToMe = uid && (t.assignees || []).includes(uid);

      // Recent task creation/update or completion event
      const ts = t.updatedAt || t.createdAt || t.at;
      if (ts) {
        const tsMs = new Date(ts).getTime() || 0;
        if (t.done) {
          notifications.push({
            id: `task_done_${tid}_${tsMs}`,
            kind: "ok",
            title: `Task completed · ${projLabel}`,
            body: t.title,
            by: t.doneBy || t.createdBy || t.by || "",
            at: new Date(ts).toISOString(),
            url,
            isAlert: false,
          });
        } else {
          notifications.push({
            id: `task_${tid}_${tsMs}`,
            kind: "info",
            title: isAssignedToMe
              ? `Task assigned to you · ${projLabel}`
              : `New task · ${projLabel}`,
            body:
              t.title +
              (t.date ? ` (Due ${t.date})` : "") +
              (t.note ? ` — ${t.note}` : ""),
            by: t.createdBy || t.by || "",
            at: new Date(ts).toISOString(),
            url,
            isAlert: false,
          });
        }
      }

      // Overdue or due today alert
      if (!t.done && t.date && t.date <= td) {
        const isOverdue = t.date < td;
        notifications.push({
          id: `task_due_${tid}_${td}`,
          kind: isOverdue ? "bad" : "warn",
          title: isOverdue ? `Overdue task · ${projLabel}` : `Task due today · ${projLabel}`,
          body: t.title,
          by: "",
          at: `${t.date}T09:00:00.000Z`,
          url,
          isAlert: true,
        });
      }
    }

    // 3. Delayed projects alert
    const ordersList = Object.values(ordersMap || {});
    for (const o of ordersList) {
      if (member && !canSeeOrder(member, o)) continue;
      if (stateOf(o) === "od") {
        const oid = o.orderId || o.id;
        notifications.push({
          id: `order_od_${oid}_${td}`,
          kind: "bad",
          title: `Delayed project · ${o.client?.name || o.orderNo}`,
          body: `${o.orderNo} has an overdue step or is past target date`,
          by: "",
          at: `${td}T08:00:00.000Z`,
          url: `/projects/${oid}`,
          isAlert: true,
        });
      }
    }

    notifications.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));

    const dismissedSet = new Set(member?.dismissedNotifIds || []);
    const readSet = new Set(member?.readNotifIds || []);

    const filtered = notifications
      .filter((n) => !dismissedSet.has(n.id))
      .slice(0, 40)
      .map((n) => ({ ...n, read: readSet.has(n.id) }));

    return NextResponse.json({
      notifications: filtered,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message, notifications: [] }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { memberId, action, ids = [] } = body || {};
    if (!memberId || !Array.isArray(ids)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const member = await getMemberById(memberId);
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    if (action === "read" || action === "read_all") {
      const nextRead = Array.from(new Set([...(member.readNotifIds || []), ...ids])).slice(-300);
      await updateMember(memberId, { readNotifIds: nextRead });
    } else if (action === "delete" || action === "clear_all") {
      const nextDismissed = Array.from(
        new Set([...(member.dismissedNotifIds || []), ...ids])
      ).slice(-400);
      await updateMember(memberId, { dismissedNotifIds: nextDismissed });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
