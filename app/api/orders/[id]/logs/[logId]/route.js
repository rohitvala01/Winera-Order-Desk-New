import { NextResponse } from "next/server";
import { deleteLogById } from "@/lib/storage";

export async function DELETE(request, { params }) {
  try {
    const { id, logId } = params;
    await deleteLogById(id, logId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
