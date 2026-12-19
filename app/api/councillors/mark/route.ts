import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Councillor from "@/app/models/Councillor";
import { rateLimit, clientIp } from "@/app/lib/rateLimit";
import { OTHER_LABEL } from "@/app/utils/councillors";

export const dynamic = "force-dynamic";

const OBJECT_ID = /^[a-f\d]{24}$/i;

/* POST {id} : mark present. Idempotent: the first time is kept, never changed,
 * and there is no way to unmark. */
export async function POST(req: NextRequest) {
  const wait = rateLimit(`mark:${clientIp(req)}`, 30, 60_000);
  if (wait) {
    return NextResponse.json({ success: false, message: `Too many tries. Please wait ${wait} seconds.` }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const id = String(body?.id || "");
  if (!OBJECT_ID.test(id)) {
    return NextResponse.json({ success: false, message: "Invalid request." }, { status: 400 });
  }

  try {
    await connectDB();
    Division.modelName;
    // Atomic "only if not already marked": a double tap cannot overwrite the time
    await Councillor.updateOne({ _id: id, attended: { $ne: true } }, { $set: { attended: true, attendedAt: new Date() } });
    const c: any = await Councillor.findById(id).populate("divisionId", "divisionName").lean();
    if (!c) return NextResponse.json({ success: false, message: "Councillor not found." }, { status: 404 });
    return NextResponse.json({
      success: true,
      councillor: {
        id: String(c._id),
        name: c.name,
        division: c.divisionId?.divisionName || OTHER_LABEL,
        attended: !!c.attended,
        attendedAt: c.attendedAt,
      },
    });
  } catch (e) {
    console.error("Councillor mark error:", e);
    return NextResponse.json({ success: false, message: "Could not save attendance. Please try again." }, { status: 500 });
  }
}
