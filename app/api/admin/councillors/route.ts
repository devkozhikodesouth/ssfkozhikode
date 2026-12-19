import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Councillor from "@/app/models/Councillor";
import { normalizePhone } from "@/app/utils/mutaallim";
import { OTHER_ID, OTHER_LABEL } from "@/app/utils/councillors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OBJECT_ID = /^[a-f\d]{24}$/i;
const unauthorized = () => NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

/* GET : every councillor (division "Other" when none) plus all divisions for forms */
export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();
  try {
    await connectDB();
    const [rows, divisions]: [any[], any[]] = await Promise.all([
      Councillor.find({}).populate("divisionId", "divisionName").sort({ name: 1 }).lean(),
      Division.find({}).select("divisionName").sort({ divisionName: 1 }).lean(),
    ]);
    return NextResponse.json({
      success: true,
      divisions: [...divisions.map((d) => ({ id: String(d._id), name: d.divisionName })), { id: OTHER_ID, name: OTHER_LABEL }],
      councillors: rows.map((r) => ({
        id: String(r._id),
        name: r.name,
        phone: r.phone,
        divisionId: r.divisionId ? String(r.divisionId._id) : OTHER_ID,
        division: r.divisionId?.divisionName || OTHER_LABEL,
        attended: !!r.attended,
        attendedAt: r.attendedAt,
      })),
    });
  } catch (e) {
    console.error("Admin councillors error:", e);
    return NextResponse.json({ success: false, message: "Failed to load" }, { status: 500 });
  }
}

/* POST {name, phone, divisionId|"other"} : add a councillor */
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  const name = String(body?.name || "").trim().replace(/\s+/g, " ");
  const phone = normalizePhone(String(body?.phone || ""));
  const divisionId = String(body?.divisionId || "");
  if (!name || name.length > 100) {
    return NextResponse.json({ success: false, message: "Enter the councillor's name." }, { status: 400 });
  }
  if (!phone) {
    return NextResponse.json({ success: false, message: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }
  if (divisionId !== OTHER_ID && !OBJECT_ID.test(divisionId)) {
    return NextResponse.json({ success: false, message: "Select a division (or Other)." }, { status: 400 });
  }
  try {
    await connectDB();
    if (divisionId !== OTHER_ID && !(await Division.exists({ _id: divisionId }))) {
      return NextResponse.json({ success: false, message: "Division not found." }, { status: 400 });
    }
    const dup: any = await Councillor.findOne({ phone }).select("name").lean();
    if (dup) {
      return NextResponse.json({ success: false, message: `This number is already in the list (${dup.name}).` }, { status: 409 });
    }
    const c = await Councillor.create({ name, phone, divisionId: divisionId === OTHER_ID ? null : divisionId });
    return NextResponse.json({ success: true, id: String(c._id) });
  } catch (e: any) {
    if (e?.code === 11000) {
      return NextResponse.json({ success: false, message: "This number is already in the list." }, { status: 409 });
    }
    console.error("Add councillor error:", e);
    return NextResponse.json({ success: false, message: "Could not add. Please try again." }, { status: 500 });
  }
}
