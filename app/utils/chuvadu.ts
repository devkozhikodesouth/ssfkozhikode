import { z } from "zod";
import { normalizePhone } from "./mutaallim";

/* Shared (client + server) settings for the camp "Chuvadu Pathiyunna Vazhikal 1.0". */

export const CAMP = {
  title: "ചുവടു പതിയുന്ന വഴികൾ",
  version: "1.0",
  dateLine: "2026 ഡിസംബർ 31 വ്യാഴം 5PM",
  venue: "മർകസ് നോളജ് സിറ്റി",
  organiser: "SSF Kozhikode South",
  address: "Risala Square, Markaz Complex, Calicut-4",
  codePrefix: "CVK",
  startsAt: "2026-12-31T17:00:00+05:30", // countdown target
} as const;

/* Designations shown in the registration form. Stored as plain text, so
 * changing this list never breaks records saved with an older value. */
export const DESIGNATIONS = [
  "District President",
  "District General Secretary",
  "District Executive Secretary",
  "District Secretary",
  "District Secretariat",
  "District Executive",
  "Division President",
  "Division General Secretary",
  "Division Executive Secretary",
  "Division Secretary",
  "Division Secretariat",
] as const;

/* Camp sessions. Only one for now; add { no: 2, … } later and the admin report,
 * scanner and per-person counts pick it up. `startsAt` decides when a session
 * counts as held (people are only "absent" for sessions that have started). */
export const SESSIONS = [
  { no: 1, title: "Session 1", startsAt: "2026-12-31T17:00:00+05:30" },
  // // TEST session: remove (or set the real date/time) before the camp
  // { no: 2, title: "Session 2", startsAt: "2026-12-30T09:00:00+05:30" },
  // { no: 3, title: "Session 3", startsAt: "2026-12-29T09:00:00+05:30" },
] as const;

export const sessionStarted = (s: { startsAt: string }, now = Date.now()) => new Date(s.startsAt).getTime() <= now;

const OBJECT_ID = /^[a-f\d]{24}$/i;

export const registrationSchema = z.object({
  name: z.string({ error: "Please enter your name." }).trim().min(1, "Please enter your name.").max(100, "Name is too long."),
  phone: z
    .string({ error: "Please enter your mobile number." })
    .trim()
    .min(1, "Please enter your mobile number.")
    .refine((v) => normalizePhone(v) !== null, "Mobile number should be 10 digits and start with 6, 7, 8 or 9.")
    .transform((v) => normalizePhone(v) as string),
  divisionId: z.string({ error: "Please select your division." }).regex(OBJECT_ID, "Please select your division."),
  designation: z.enum(DESIGNATIONS, { error: "Please select your designation." }),
});

export function parseRegistration(v: Record<string, unknown>) {
  const r = registrationSchema.safeParse(v);
  if (r.success) return { ok: true as const, data: r.data };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) {
    const k = String(i.path[0] ?? "form");
    if (!errors[k]) errors[k] = i.message;
  }
  return { ok: false as const, errors };
}

export type Pass = { id: string; code: string; name: string; phone: string; division: string; designation: string };

/* "CVK-0012", "cvk 12" or "12" -> CVK-0012; a 10-digit phone -> that phone; else null */
export function normalizeQuery(raw: string): string | null {
  const s = String(raw || "").trim();
  if (!s) return null;
  const code = s.toUpperCase().replace(/\s+/g, "");
  const m = code.match(new RegExp(`^(?:${CAMP.codePrefix}-?)?(\\d{1,6})$`));
  if (m && !/^\d{10}$/.test(code)) return `${CAMP.codePrefix}-${m[1].padStart(4, "0")}`;
  const digits = s.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}
