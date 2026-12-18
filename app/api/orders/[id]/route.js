import { NextResponse } from "next/server";
import { getOrderById, updateOrder, deleteOrder, getLogsByOrderId } from "@/lib/storage";

export async function GET(request, { params }) {
  try {
    const { id } = params;
    const order = await getOrderById(id);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const logs = await getLogsByOrderId(id);
    return NextResponse.json({ order, logs });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = params;
    const patch = await request.json();
    const existing = await getOrderById(id);
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updatedPatch = {
      ...patch,
      updatedBy: patch.userId || "u1",
    };

    // If updating stages, merge with existing stages (delete keys set to null)
    if (patch.stages) {
      const mergedStages = {
        ...(existing.stages || {}),
        ...patch.stages,
      };
      for (const key of Object.keys(mergedStages)) {
        if (mergedStages[key] === null) {
          delete mergedStages[key];
        }
      }
      updatedPatch.stages = mergedStages;
    }

    const updatedOrder = await updateOrder(id, updatedPatch);
    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    await deleteOrder(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
