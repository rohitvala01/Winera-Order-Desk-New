import { NextResponse } from "next/server";
import { getMembers, createMember } from "@/lib/storage";

export async function GET() {
  try {
    const members = await getMembers();
    return NextResponse.json(members);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const data = await request.json();
    if (!data.memberId) {
      data.memberId = "m" + Date.now();
    }

    if (data.login) {
      const existing = await getMembers();
      const clean = String(data.login).trim().toLowerCase();
      const dup = Object.values(existing).find(
        (m) => (m.login || "").toLowerCase() === clean && m.memberId !== data.memberId
      );
      if (dup) {
        return NextResponse.json(
          { error: `Login ID "${clean}" is already used by ${dup.name}.` },
          { status: 409 }
        );
      }
      data.login = clean;
    }

    const created = await createMember(data);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
