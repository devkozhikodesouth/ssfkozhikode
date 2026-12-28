import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import ChuvaduRegistration from "@/app/models/ChuvaduRegistration";
import { lookupLimited } from "@/app/lib/rateLimit";
import { normalizePhone } from "@/app/utils/mutaallim";
import { toPass } from "@/app/lib/chuvaduData";

export const dynamic = "force-dynamic";

/* GET ?phone= : is this number already registered? Returns the pass if so.
 * Rate-limited per IP so it can't be used to list registrations. */
export async function GET(req: NextRequest) {
  const wait = lookupLimited(req);
  if (wait) {
    return NextResponse.json(
      { success: false, message: `Too many tries in a short time. Please wait ${wait} seconds and try again.` },
      { status: 429, headers: { "Retry-After": String(wait) } }
    );
  }
  const phone = normalizePhone(req.nextUrl.searchParams.get("phone") || "");
  if (!phone) {
    return NextResponse.json(
      { success: false, message: "Mobile number should be 10 digits and start with 6, 7, 8 or 9." },
      { status: 400 }
    );
  }
  try {
    await connectDB();
    Division.modelName;
    const r = await ChuvaduRegistration.findOne({ phone }).populate("divisionId", "divisionName").lean();
    return NextResponse.json(
      { success: true, phone, exists: !!r, pass: r ? toPass(r) : null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("Chuvadu lookup error:", e);
    return NextResponse.json({ success: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
