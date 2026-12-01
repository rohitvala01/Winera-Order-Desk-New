import { NextResponse } from "next/server";
import { getMemberById, getMembers, updateMember, deleteMember } from "@/lib/storage";

export async function GET(request, { params }) {
  try {
    const { id } = params;
    const member = await getMemberById(id);
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json(member);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = params;
    const patch = await request.json();

    if (patch.login) {
      const existing = await getMembers();
      const clean = String(patch.login).trim().toLowerCase();
      const dup = Object.values(existing).find(
        (m) => (m.login || "").toLowerCase() === clean && m.memberId !== id
      );
      if (dup) {
        return NextResponse.json(
          { error: `Login ID "${clean}" is already used by ${dup.name}.` },
          { status: 409 }
        );
      }
      patch.login = clean;
    }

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
