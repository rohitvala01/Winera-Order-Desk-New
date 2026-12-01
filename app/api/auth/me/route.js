import { NextResponse } from "next/server";
import { getMemberById } from "@/lib/storage";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get("memberId");

    if (!memberId) {
      return NextResponse.json({ error: "Missing memberId" }, { status: 400 });
    }

    const member = await getMemberById(memberId);
    if (!member) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (member.active === false) {
      return NextResponse.json({ error: "User is inactive" }, { status: 403 });
    }

    const safeUser = {
      id: member.memberId,
      memberId: member.memberId,
      name: member.name,
      role: member.role,
      team: member.team,
      login: member.login || "",
      active: member.active !== false,
      main: !!member.main,
      tabs: member.tabs || {},
      perms: member.perms || {},
      steps: member.steps || {},
      phone: member.phone || "",
      email: member.email || "",
      lastLogin: member.lastLogin || null,
    };

    return NextResponse.json({ success: true, user: safeUser });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
