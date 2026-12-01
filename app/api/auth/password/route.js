import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Cred from "@/models/Cred";

export async function POST(request) {
  try {
    const { memberId, oldPw, newPw } = await request.json();

    if (!newPw || newPw.length < 6) {
      return NextResponse.json(
        { success: false, error: "New password needs at least 6 characters." },
        { status: 400 }
      );
    }

    await connectDB();

    const targetId = memberId || "m0";
    const currentCred = await Cred.findOne({ memberId: targetId }).lean();
    const expectedOld = currentCred?.pw || "1234";

    if (!oldPw || String(oldPw).trim() !== String(expectedOld).trim()) {
      return NextResponse.json(
        { success: false, error: "Current password is wrong." },
        { status: 401 }
      );
    }

    await Cred.findOneAndUpdate(
      { memberId: targetId },
      {
        $set: {
          pw: newPw,
          updatedAt: new Date().toISOString(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({ success: true, message: "Password updated successfully." });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
