import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import ChuvaduRegistration from "@/app/models/ChuvaduRegistration";
import { lookupLimited, rateLimit, clientIp } from "@/app/lib/rateLimit";
import { DESIGNATIONS, parseRegistration } from "@/app/utils/chuvadu";
import { isChuvaduRegistrationOpen, toPass } from "@/app/lib/chuvaduData";

export const dynamic = "force-dynamic";

const CLOSED =
  "Registration has closed. New registrations are no longer accepted. If you registered earlier, enter that mobile number to get your pass.";

/* GET : what the form needs (divisions, designations, open/closed) */
export async function GET() {
  try {
    await connectDB();
    const [divisions, open] = await Promise.all([
      Division.find({}).select("divisionName").sort({ divisionName: 1 }).lean(),
      isChuvaduRegistrationOpen(),
    ]);
    return NextResponse.json(
      {
        success: true,
        open,
        designations: DESIGNATIONS,
        divisions: divisions.map((d) => ({ id: String(d._id), name: d.divisionName })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("Chuvadu form data error:", e);
    return NextResponse.json({ success: false, message: "Could not load the form. Please refresh." }, { status: 500 });
  }
}

const tooMany = (wait: number) =>
  NextResponse.json(
    { success: false, message: `Too many tries in a short time. Please wait ${wait} seconds and try again.` },
    { status: 429, headers: { "Retry-After": String(wait) } }
  );

async function existingPass(phone: string) {
  const r = await ChuvaduRegistration.findOne({ phone }).populate("divisionId", "divisionName").lean();
  return r ? NextResponse.json({ success: true, existing: true, pass: toPass(r) }) : null;
}

/* POST : register, or hand back the pass if this number is already registered */
export async function POST(req: NextRequest) {
  const wait = rateLimit(`chuvadu:reg:${clientIp(req)}`, 10, 60_000);
  if (wait) return tooMany(wait);
  let phone = "";
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, message: "Something went wrong. Please refresh and try again." }, { status: 400 });
    }
    const parsed = parseRegistration(body);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, message: "Some details are missing or incorrect. Check the fields marked in red.", errors: parsed.errors },
        { status: 400 }
      );
    }
    const input = parsed.data;
    phone = input.phone;
    await connectDB();

    // Already registered: return the pass (shares the lookup rate limit)
    if (await ChuvaduRegistration.exists({ phone })) {
      const w = lookupLimited(req);
      if (w) return tooMany(w);
      return (await existingPass(phone))!;
    }
    if (!(await isChuvaduRegistrationOpen())) {
      return NextResponse.json({ success: false, closed: true, message: CLOSED }, { status: 403 });
    }

    const division: any = await Division.findById(input.divisionId).lean();
    if (!division) {
      return NextResponse.json(
        { success: false, message: "That division isn't available. Please choose again.", errors: { divisionId: "Choose your division from the list." } },
        { status: 400 }
      );
    }
    const reg = await ChuvaduRegistration.create({
      name: input.name,
      phone,
      divisionId: division._id,
      designation: input.designation,
    });
    return NextResponse.json({
      success: true,
      existing: false,
      pass: toPass({ ...reg.toObject(), divisionId: division }),
    });
  } catch (e: any) {
    if (e?.code === 11000 && phone) {
      const ex = await existingPass(phone);
      if (ex) return ex; // lost a race on the unique phone: hand back the winner
    }
    console.error("Chuvadu registration error:", e);
    return NextResponse.json({ success: false, message: "We couldn't complete your registration. Please try again in a moment." }, { status: 500 });
  }
}
