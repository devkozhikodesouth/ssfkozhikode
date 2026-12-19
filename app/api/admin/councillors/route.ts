import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Councillor from "@/app/models/Councillor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* GET : every councillor with division and attendance time (about 90 rows).
 * Punctuality is computed on the client from attendedAt + shared cutoffs. */
export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  try {
    await connectDB();
    Division.modelName;
    const rows: any[] = await Councillor.find({}).populate("divisionId", "divisionName").sort({ name: 1 }).lean();
    return NextResponse.json({
      success: true,
      councillors: rows.map((r) => ({
        id: String(r._id),
        name: r.name,
        phone: r.phone,
        divisionId: String(r.divisionId?._id || ""),
        division: r.divisionId?.divisionName || "",
        attended: !!r.attended,
        attendedAt: r.attendedAt,
      })),
    });
  } catch (e) {
    console.error("Admin councillors error:", e);
    return NextResponse.json({ success: false, message: "Failed to load" }, { status: 500 });
  }
}
