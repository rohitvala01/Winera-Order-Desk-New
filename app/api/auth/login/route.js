import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Member from "@/models/Member";
import Cred from "@/models/Cred";

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function POST(request) {
  try {
    const { login, password } = await request.json();

    if (!login || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both login ID and password." },
        { status: 400 }
      );
    }

    await connectDB();

    const cleanLogin = String(login).trim().toLowerCase();
    const rx = new RegExp(`^${escapeRegExp(cleanLogin)}$`, "i");

    // Find member by login, memberId, or name
    const member = await Member.findOne({
      $or: [{ login: rx }, { memberId: rx }, { name: rx }],
    }).lean();

    if (!member) {
      return NextResponse.json(
        { success: false, error: "Login ID or password is wrong." },
        { status: 401 }
      );
    }

    if (member.active === false) {
      return NextResponse.json(
        { success: false, error: "This user is inactive. Ask your admin." },
        { status: 403 }
      );
    }

    // Check credentials from Cred collection
    const cred = await Cred.findOne({ memberId: member.memberId }).lean();
    const entered = String(password).trim();

    let isMatch = false;
    if (cred && cred.pw) {
      isMatch = entered === String(cred.pw).trim();
    } else {
      isMatch = entered === "1234" || (!!member.main && entered === "admin");
    }

    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: "Login ID or password is wrong." },
        { status: 401 }
      );
    }

    // Record last login (preserving existing pw if set)
    const now = new Date().toISOString();
    await Cred.findOneAndUpdate(
      { memberId: member.memberId },
      {
        $set: {
          lastLogin: now,
          login: member.login || cleanLogin,
          ...(cred && cred.pw ? {} : { pw: entered }),
        },
      },
      { upsert: true }
    );

    const safeUser = {
      id: member.memberId,
      memberId: member.memberId,
      name: member.name,
      role: member.role,
      team: member.team,
      login: member.login || cleanLogin,
      active: member.active !== false,
      main: !!member.main,
      tabs: member.tabs || {},
      perms: member.perms || {},
      steps: member.steps || {},
      phone: member.phone || "",
      email: member.email || "",
      lastLogin: now,
    };

    return NextResponse.json({
      success: true,
      user: safeUser,
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
