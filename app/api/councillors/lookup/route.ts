import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Councillor from "@/app/models/Councillor";
import { lookupLimited } from "@/app/lib/rateLimit";
import { normalizePhone } from "@/app/utils/mutaallim";
import { OTHER_LABEL } from "@/app/utils/councillors";

export const dynamic = "force-dynamic";

/* GET ?phone= : the councillor for a mobile number (public, rate-limited) */
export async function GET(req: NextRequest) {
  const wait = lookupLimited(req);
  if (wait) {
    return NextResponse.json(
      { success: false, message: `Too many tries. Please wait ${wait} seconds.` },
      { status: 429, headers: { "Retry-After": String(wait) } }
    );
  }
  const phone = normalizePhone(req.nextUrl.searchParams.get("phone") || "");
  if (!phone) {
    return NextResponse.json({ success: false, message: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }
  try {
    await connectDB();
    Division.modelName;
    const c: any = await Councillor.findOne({ phone }).populate("divisionId", "divisionName").lean();
    if (!c) {
      return NextResponse.json(
        { success: false, message: "This number is not in the councillor list. Try the Manual tab or ask the organisers." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      councillor: {
        id: String(c._id),
        name: c.name,
        phone: c.phone,
        division: c.divisionId?.divisionName || OTHER_LABEL,
        attended: !!c.attended,
        attendedAt: c.attendedAt,
      },
    });
  } catch (e) {
    console.error("Councillor lookup error:", e);
    return NextResponse.json({ success: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
