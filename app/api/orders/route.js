import { NextResponse } from "next/server";
import { getOrders, createOrder, addLog, getConfig } from "@/lib/storage";

function pad(n, w = 3) {
  return String(n).padStart(w, "0");
}

function nextOrderNo(ordersMap) {
  const y = new Date().getFullYear();
  const pre = `WIN-${y}-`;
  let max = 0;
  for (const o of Object.values(ordersMap)) {
    if (o.orderNo && o.orderNo.startsWith(pre)) {
      const n = parseInt(o.orderNo.slice(pre.length), 10);
      if (!isNaN(n) && n > max) max = n;
    }
  }
  return pre + pad(max + 1, 3);
}

export async function GET() {
  try {
    const [orders, config] = await Promise.all([getOrders(), getConfig()]);
    return NextResponse.json({ orders, config });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const existingOrders = await getOrders();
    const config = await getConfig();

    const orderId = "o" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const orderNo = body.orderNo || nextOrderNo(existingOrders);
    const now = new Date().toISOString();

    const orderData = {
      orderId,
      orderNo,
      status: body.status || "active",
      dealDate: body.dealDate || now.slice(0, 10),
      handoverBy: body.handoverBy || "",
      salesPerson: body.salesPerson || "",
      client: body.client || {},
      site: body.site || {},
      products: body.products || [],
      items: body.items || [],
      team: body.team || [],
      value: body.value || { amount: 0, gst: 18 },
      promises: body.promises || "",
      extraTerms: body.extraTerms || "",
      tnc: body.tnc || [],
      plan: body.plan || config?.planDays || [2, 2, 3, 30, 30, 2, 2, 25, 5],
      stages: body.stages || {},
      createdBy: body.userId || "u1",
      updatedBy: body.userId || "u1",
    };

    const newOrder = await createOrder(orderData);

    // Initial audit log
    await addLog({
      logId: "l" + Math.random().toString(36).slice(2),
      orderId,
      type: "created",
      text: "Order file created",
      by: body.userId || "u1",
      at: now,
    });

    return NextResponse.json({ success: true, order: newOrder }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
