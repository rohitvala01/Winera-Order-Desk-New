import { NextResponse } from "next/server";
import { getLogsByOrderId, addLog, getOrderById } from "@/lib/storage";

export async function GET(request, { params }) {
  try {
    const { id } = params;
    const logs = await getLogsByOrderId(id);
    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();
    const order = await getOrderById(id);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const logEntry = {
      logId: "l" + Math.random().toString(36).slice(2),
      orderId: id,
      type: body.type || "note",
      kind: body.kind || "",
      stage: body.stage || "",
      amount: body.amount != null ? body.amount : null,
      date: body.date || "",
      ptype: body.ptype || "",
      mode: body.mode || "",
      ref: body.ref || "",
      text: body.text || "",
      by: body.userId || body.by || "u1",
      at: new Date().toISOString(),
    };

    const newLog = await addLog(logEntry);
    return NextResponse.json({ success: true, log: newLog }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
