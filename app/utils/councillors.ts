/* Shared (client + server) settings for the District Councillors meeting.
 * Change the date or cutoffs here; punctuality is computed from attendedAt
 * when read, so edits also apply to records already saved. */

export const COUNCIL = {
  title: "District Council 2027–2028",
  startMinutes: 9 * 60, // 9:00 AM
  onTimeUntil: 9 * 60 + 5, // grace: up to 9:05 is on time
  lateUntil: 9 * 60 + 30, // 9:05–9:30 late
  veryLateUntil: 10 * 60, // 9:30–10:00 very late, after that critical
} as const;

export type Punctuality = "on_time" | "late" | "very_late" | "critical";

export const PUNCTUALITY_LABEL: Record<Punctuality, string> = {
  on_time: "On time",
  late: "Late",
  very_late: "Very late",
  critical: "Critical",
};

const IST_OFFSET_MS = 5.5 * 3600_000;

/* IST calendar date (YYYY-MM-DD) and minutes since midnight for an instant */
export function istParts(d: Date | string | number) {
  const t = new Date(new Date(d).getTime() + IST_OFFSET_MS);
  return {
    date: t.toISOString().slice(0, 10),
    minutes: t.getUTCHours() * 60 + t.getUTCMinutes() + t.getUTCSeconds() / 60,
  };
}

/* Punctuality for an attendance time; null when there is none. */
export function punctualityOf(attendedAt: Date | string | null | undefined): { status: Punctuality; lateByMin: number } | null {
  if (!attendedAt) return null;
  const { minutes } = istParts(attendedAt);
  const lateByMin = Math.max(0, Math.floor(minutes - COUNCIL.startMinutes));
  let status: Punctuality = "on_time";
  if (minutes > COUNCIL.veryLateUntil) status = "critical";
  else if (minutes > COUNCIL.lateUntil) status = "very_late";
  else if (minutes > COUNCIL.onTimeUntil) status = "late";
  return { status, lateByMin };
}

export const formatLateBy = (min: number) =>
  min <= 0 ? "" : min < 60 ? `${min} min late` : `${Math.floor(min / 60)}h ${min % 60}m late`;

export const formatIstTime = (d: Date | string) =>
  new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });

export const maskPhone = (p: string) => `${p.slice(0, 2)}•••••${p.slice(-3)}`;

/* "9:05 AM" from minutes since midnight */
export const clock = (m: number) => {
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/* Councillors with no division are grouped as "Other" */
export const OTHER_ID = "other";
export const OTHER_LABEL = "Other";
/* "Kozhikode Division" / "Other" */
export const divisionText = (name: string) => (name === OTHER_LABEL ? OTHER_LABEL : `${name} Division`);
