import { connectDB } from "@/app/lib/mongodb";
import Division from "@/app/models/Division";
import Setting from "@/app/models/Setting";
import ChuvaduRegistration from "@/app/models/ChuvaduRegistration";
import ChuvaduAttendance from "@/app/models/ChuvaduAttendance";
import { SESSIONS, normalizeQuery } from "@/app/utils/chuvadu";

const REG_OPEN_KEY = "chuvadu.registrationOpen";

export async function isChuvaduRegistrationOpen() {
  await connectDB();
  const s: any = await Setting.findOne({ key: REG_OPEN_KEY }).lean();
  return s?.value !== false;
}
export async function setChuvaduRegistrationOpen(open: boolean) {
  await connectDB();
  await Setting.findOneAndUpdate({ key: REG_OPEN_KEY }, { key: REG_OPEN_KEY, value: open }, { upsert: true });
  return open;
}

export const toPass = (r: any) => ({
  id: String(r._id),
  code: r.code,
  name: r.name,
  phone: r.phone,
  division: r.divisionId?.divisionName || "",
  designation: r.designation,
});

/* Registration by code (CVK-0012) or 10-digit phone, with attendance per session */
export async function findChuvaduAttendee(q: string) {
  const key = normalizeQuery(q);
  if (!key) return null;
  await connectDB();
  Division.modelName;
  const r: any = await ChuvaduRegistration.findOne(/^\d{10}$/.test(key) ? { phone: key } : { code: key })
    .populate("divisionId", "divisionName")
    .lean();
  if (!r) return null;
  const marks = await ChuvaduAttendance.find({ registrationId: r._id }).lean();
  return { ...toPass(r), attendance: Object.fromEntries(marks.map((m) => [m.session, m.markedAt])) as Record<number, Date> };
}

/* Mark a session. Idempotent: the first time is kept. `alreadyMarked` tells the scanner which it was. */
export async function markChuvaduAttendance(id: string, session: number) {
  await connectDB();
  if (!SESSIONS.some((s) => s.no === session)) return null;
  const reg = await ChuvaduRegistration.exists({ _id: id });
  if (!reg) return null;
  const res = await ChuvaduAttendance.updateOne(
    { registrationId: id, session },
    { $setOnInsert: { markedAt: new Date() } },
    { upsert: true }
  );
  const mark: any = await ChuvaduAttendance.findOne({ registrationId: id, session }).lean();
  return { alreadyMarked: res.upsertedCount === 0, markedAt: mark?.markedAt as Date };
}
