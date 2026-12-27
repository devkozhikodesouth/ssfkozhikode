import { NextRequest, NextResponse } from "next/server";
import { isChuvaduScanKey } from "@/app/lib/chuvaduLink";
import { findChuvaduAttendee, markChuvaduAttendance } from "@/app/lib/chuvaduData";
import { SESSIONS } from "@/app/utils/chuvadu";
import { rateLimit, clientIp } from "@/app/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const denied = () => NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
const keyOk = (req: NextRequest) => isChuvaduScanKey(req.nextUrl.searchParams.get("key"));

/* GET ?q=<code|phone> : who is this? (volunteer scanner link, secret key) */
export async function GET(req: NextRequest) {
  if (!keyOk(req)) return denied();
  try {
    const a = await findChuvaduAttendee(req.nextUrl.searchParams.get("q") || "");
    if (!a) return NextResponse.json({ success: false, message: "No registration found for this code or phone" }, { status: 404 });
    return NextResponse.json({ success: true, attendee: a });
  } catch (e) {
    console.error("Chuvadu scan lookup error:", e);
    return NextResponse.json({ success: false, message: "Lookup failed" }, { status: 500 });
  }
}

/* POST {id, session?} : mark attendance (first time is kept) */
export async function POST(req: NextRequest) {
  if (!keyOk(req)) return denied();
  const wait = rateLimit(`chuvadu:scan:${clientIp(req)}`, 120, 60_000);
  if (wait) return NextResponse.json({ success: false, message: "Too many scans. Wait a moment." }, { status: 429 });
  try {
    const body = await req.json().catch(() => null);
    const session = Number(body?.session ?? SESSIONS[0].no);
    const r = await markChuvaduAttendance(String(body?.id || ""), session);
    if (!r) return NextResponse.json({ success: false, message: "Registration not found" }, { status: 404 });
    return NextResponse.json({ success: true, ...r });
  } catch (e) {
    console.error("Chuvadu scan mark error:", e);
    return NextResponse.json({ success: false, message: "Could not mark attendance" }, { status: 500 });
  }
}
