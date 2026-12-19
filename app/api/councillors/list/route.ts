import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Councillor from "@/app/models/Councillor";
import { OTHER_ID, OTHER_LABEL, maskPhone } from "@/app/utils/councillors";

export const dynamic = "force-dynamic";

const OBJECT_ID = /^[a-f\d]{24}$/i;

/* GET            : divisions with councillor counts
 * GET ?divisionId : that division's councillors (phone masked, e.g. 94•••••418) */
export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const divisionId = req.nextUrl.searchParams.get("divisionId");

    if (divisionId) {
      if (divisionId !== OTHER_ID && !OBJECT_ID.test(divisionId)) {
        return NextResponse.json({ success: false, message: "Invalid division" }, { status: 400 });
      }
      const rows = await Councillor.find({ divisionId: divisionId === OTHER_ID ? null : divisionId }).select("name phone attended attendedAt").sort({ name: 1 }).lean();
      return NextResponse.json({
        success: true,
        councillors: rows.map((r) => ({ id: String(r._id), name: r.name, phone: maskPhone(r.phone), attended: !!r.attended, attendedAt: r.attendedAt })),
      });
    }

    const [divisions, counts] = await Promise.all([
      Division.find({}).select("divisionName").sort({ divisionName: 1 }).lean(),
      Councillor.aggregate([{ $group: { _id: "$divisionId", total: { $sum: 1 } } }]),
    ]);
    const totalBy = new Map(counts.map((c) => [String(c._id), c.total]));
    const list = divisions
      .map((d) => ({ id: String(d._id), name: d.divisionName, total: totalBy.get(String(d._id)) || 0 }))
      .filter((d) => d.total > 0);
    const others = totalBy.get("null") || 0;
    if (others > 0) list.push({ id: OTHER_ID, name: OTHER_LABEL, total: others });
    return NextResponse.json({ success: true, divisions: list });
  } catch (e) {
    console.error("Councillor list error:", e);
    return NextResponse.json({ success: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
