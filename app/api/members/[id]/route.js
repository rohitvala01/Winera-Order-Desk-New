import { NextResponse } from "next/server";
import { updateMember, deleteMember } from "@/lib/storage";

export async function PATCH(request, { params }) {
  try {
    const { id } = params;
    const patch = await request.json();
    const updated = await updateMember(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = params;
    await deleteMember(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
