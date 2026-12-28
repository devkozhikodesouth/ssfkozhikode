import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import ChuvaduRegistration from "@/app/models/ChuvaduRegistration";
import ChuvaduAttendance from "@/app/models/ChuvaduAttendance";
import { chuvaduScanPath } from "@/app/lib/chuvaduLink";
import { isChuvaduRegistrationOpen, setChuvaduRegistrationOpen } from "@/app/lib/chuvaduData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

/* GET : every registration with its attendance per session (admin) */
export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();
  try {
    await connectDB();
    Division.modelName;
    const [regs, marks, open, divisions]: [any[], any[], boolean, any[]] = await Promise.all([
      ChuvaduRegistration.find({}).populate("divisionId", "divisionName").sort({ createdAt: 1 }).lean(),
      ChuvaduAttendance.find({}).lean(),
      isChuvaduRegistrationOpen(),
      Division.find({}).select("divisionName").sort({ divisionName: 1 }).lean(),
    ]);
    const bySession = new Map<string, Record<number, Date>>();
    for (const m of marks) {
      const k = String(m.registrationId);
      bySession.set(k, { ...(bySession.get(k) || {}), [m.session]: m.markedAt });
    }
    return NextResponse.json({
      success: true,
      registrationOpen: open,
      scanPath: chuvaduScanPath,
      divisions: divisions.map((d) => ({ id: String(d._id), name: d.divisionName })),
      registrations: regs.map((r) => ({
        id: String(r._id),
        code: r.code,
        name: r.name,
        phone: r.phone,
        divisionId: String(r.divisionId?._id || ""),
        division: r.divisionId?.divisionName || "",
        designation: r.designation,
        createdAt: r.createdAt,
        attendance: bySession.get(String(r._id)) || {},
      })),
    });
  } catch (e) {
    console.error("Admin chuvadu error:", e);
    return NextResponse.json({ success: false, message: "Failed to load" }, { status: 500 });
  }
}

/* POST {registrationOpen: boolean} : open or close registration */
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  if (typeof body?.registrationOpen !== "boolean") {
    return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
  }
  return NextResponse.json({ success: true, registrationOpen: await setChuvaduRegistrationOpen(body.registrationOpen) });
}
