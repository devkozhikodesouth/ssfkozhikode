"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";
import * as XLSX from "xlsx";
import {
  COUNCIL,
  clock,
  PUNCTUALITY_LABEL,
  Punctuality,
  formatIstTime,
  punctualityOf,
} from "@/app/utils/councillors";

type Row = { id: string; name: string; phone: string; divisionId: string; division: string; attended: boolean; attendedAt: string | null };
type Status = Punctuality | "absent";

const BADGE: Record<Status, string> = {
  on_time: "bg-emerald-100 text-emerald-800",
  late: "bg-amber-100 text-amber-800",
  very_late: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
  absent: "bg-slate-100 text-slate-600",
};
const LABEL: Record<Status, string> = { ...PUNCTUALITY_LABEL, absent: "Absent" };
const ORDER: Status[] = ["on_time", "late", "very_late", "critical", "absent"];

const statusOf = (r: Row): Status => (r.attended ? punctualityOf(r.attendedAt)?.status ?? "on_time" : "absent");

export default function CouncillorsAdminPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [division, setDivision] = useState("");
  const [status, setStatus] = useState<"" | Status>("");
  const [q, setQ] = useState("");

  const load = () =>
    fetch("/api/admin/councillors", { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.success ? (setRows(d.councillors), setError("")) : setError(d.message || "Failed to load")))
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // live view on meeting day
    return () => clearInterval(t);
  }, []);

  const divisions = useMemo(() => {
    const m = new Map<string, { id: string; name: string; total: number; present: number; counts: Record<Status, number> }>();
    for (const r of rows) {
      const d = m.get(r.divisionId) ?? {
        id: r.divisionId, name: r.division, total: 0, present: 0,
        counts: { on_time: 0, late: 0, very_late: 0, critical: 0, absent: 0 },
      };
      d.total++;
      if (r.attended) d.present++;
      d.counts[statusOf(r)]++;
      m.set(r.divisionId, d);
    }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  // Everything below the dropdown follows the selected division
  const scope = useMemo(() => (division ? rows.filter((r) => r.divisionId === division) : rows), [rows, division]);
  const totals = useMemo(() => {
    const counts: Record<Status, number> = { on_time: 0, late: 0, very_late: 0, critical: 0, absent: 0 };
    scope.forEach((r) => counts[statusOf(r)]++);
    return { total: scope.length, present: scope.length - counts.absent, counts };
  }, [scope]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return scope
      .filter((r) => !status || statusOf(r) === status)
      .filter((r) => !s || r.name.toLowerCase().includes(s) || r.phone.includes(s.replace(/\D/g, "") || "\u0000"))
      .sort((a, b) =>
        a.attended !== b.attended
          ? a.attended ? -1 : 1
          : a.attended
            ? new Date(a.attendedAt!).getTime() - new Date(b.attendedAt!).getTime()
            : a.division.localeCompare(b.division) || a.name.localeCompare(b.name)
      );
  }, [scope, status, q]);

  const filteredPresent = filtered.filter((r) => r.attended).length;

  const exportXlsx = () => {
    const data = filtered.map((r, i) => {
      return {
        "#": i + 1,
        Name: r.name,
        Phone: r.phone,
        Division: r.division,
        Status: LABEL[statusOf(r)],
        "Arrival time": r.attendedAt ? formatIstTime(r.attendedAt) : "",
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance");
    XLSX.writeFile(wb, "councillors-attendance.xlsx");
  };

  if (loading) return <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:p-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900 sm:text-2xl">District Councillors · Attendance</h1>
        <p className="text-sm text-slate-500">
          {COUNCIL.title} · starts {clock(COUNCIL.startMinutes)} · on time up to {clock(COUNCIL.onTimeUntil)} · late to {clock(COUNCIL.lateUntil)} · very late to {clock(COUNCIL.veryLateUntil)} · critical after
        </p>
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <label htmlFor="division" className="text-xs font-semibold uppercase text-slate-500">Division</label>
        <select
          id="division"
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold sm:max-w-xs"
        >
          <option value="">All divisions ({rows.length})</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.name} ({d.present}/{d.total})</option>
          ))}
        </select>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Total" value={totals.total} cls="bg-white" />
          <Stat label="Present" value={`${totals.present}`} sub={`${Math.round((totals.present / (totals.total || 1)) * 100)}%`} cls="bg-emerald-50 text-emerald-900" />
          <Stat label="Absent" value={totals.counts.absent} cls="bg-slate-50" />
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-slate-500">Late details</p>
          <LateDetails counts={totals.counts} />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or phone"
            className="min-h-11 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-sm"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value as "" | Status)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm">
          <option value="">All statuses</option>
          {ORDER.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
        </select>
        <button onClick={exportXlsx} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 text-sm font-semibold text-white">
          <Download size={16} /> Excel
        </button>
      </div>

      <p className="text-sm text-slate-600">
        Showing <b>{filtered.length}</b> · present in this view: <b>{filteredPresent}</b> · total present (all divisions): <b>{rows.filter((r) => r.attended).length}</b> of {rows.length}
      </p>

      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">#</th><th className="p-3">Name</th><th className="p-3">Phone</th>
              <th className="p-3">Division</th><th className="p-3">Arrived</th><th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((r, i) => {
              const s = statusOf(r);
              return (
                <tr key={r.id}>
                  <td className="p-3 text-slate-400">{i + 1}</td>
                  <td className="p-3 font-semibold">{r.name}</td>
                  <td className="p-3">{r.phone}</td>
                  <td className="p-3">{r.division}</td>
                  <td className="p-3">{r.attendedAt ? formatIstTime(r.attendedAt) : "—"}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE[s]}`}>{LABEL[s]}</span>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-500">No matches</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Late details for the division table: all four statuses, zeros muted */
function LateDetails({ counts }: { counts: Record<Status, number> }) {
  return (
    <div className="flex flex-wrap gap-1">
      {(["on_time", "late", "very_late", "critical"] as Status[]).map((s) => (
        <span
          key={s}
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${counts[s] > 0 ? BADGE[s] : "bg-slate-50 text-slate-300"}`}
        >
          {LABEL[s]} {counts[s]}
        </span>
      ))}
    </div>
  );
}

function Stat({ label, value, sub, cls }: { label: string; value: number | string; sub?: string; cls: string }) {
  return (
    <div className={`rounded-2xl p-3 ring-1 ring-slate-200 ${cls}`}>
      <p className="text-xs font-semibold uppercase opacity-70">{label}</p>
      <p className="text-2xl font-extrabold">{value}{sub && <span className="ml-1 text-sm font-semibold opacity-70">{sub}</span>}</p>
    </div>
  );
}
