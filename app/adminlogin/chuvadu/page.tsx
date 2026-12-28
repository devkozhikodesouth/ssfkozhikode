"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Download, DoorClosed, DoorOpen, Loader2, Minus, Search, Share2, X } from "lucide-react";
import * as XLSX from "xlsx";
import { CAMP, DESIGNATIONS, SESSIONS, sessionStarted } from "@/app/utils/chuvadu";
import { formatIstTime } from "@/app/utils/councillors";

type Row = {
  id: string; code: string; name: string; phone: string; divisionId: string; division: string; designation: string;
  attendance: Record<string, string>;
};
type Filter = "" | "present" | "absent";

export default function ChuvaduAdminPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [divisions, setDivisions] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(true);
  const [scanPath, setScanPath] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [division, setDivision] = useState("");
  const [designation, setDesignation] = useState("");
  const [filter, setFilter] = useState<Filter>("");
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<string | null>(null); // WhatsApp text awaiting confirmation
  const [linksOpen, setLinksOpen] = useState(false);
  const [copiedNo, setCopiedNo] = useState<number | null>(null);

  const load = () =>
    fetch("/api/admin/chuvadu", { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return setError(d.message || "Failed to load");
        setRows(d.registrations);
        setDivisions(d.divisions);
        setOpen(d.registrationOpen);
        setScanPath(d.scanPath);
        setError("");
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // live on the day
    return () => clearInterval(t);
  }, []);

  const held = SESSIONS.filter((s) => sessionStarted(s));
  const showTotals = SESSIONS.length > 1; // with one session its own column says it all
  const stats = (r: Row) => {
    const attended = SESSIONS.filter((s) => r.attendance[s.no]).length;
    const missed = held.filter((s) => !r.attendance[s.no]).length;
    return { attended, missed };
  };

  // Every designation in the form, plus any older value still saved on a registration
  const designations = useMemo(() => [...new Set<string>([...DESIGNATIONS, ...rows.map((r) => r.designation)])], [rows]);

  const scope = useMemo(
    () => rows.filter((r) => (!division || r.divisionId === division) && (!designation || r.designation === designation)),
    [rows, division, designation]
  );
  const perSession = SESSIONS.map((s) => scope.filter((r) => r.attendance[s.no]).length);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return scope
      .filter((r) => !filter || (filter === "present" ? stats(r).attended > 0 : stats(r).missed > 0))
      .filter((r) => !s || r.name.toLowerCase().includes(s) || r.phone.includes(s.replace(/\D/g, "") || "\u0000") || r.code.toLowerCase().includes(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, filter, q]);

  const toggleOpen = async () => {
    const next = !open;
    setOpen(next);
    const r = await fetch("/api/admin/chuvadu", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationOpen: next }),
    });
    if (!r.ok) setOpen(!next);
  };

  const linkFor = (no: number) => `${typeof window === "undefined" ? "" : window.location.origin}${scanPath}/${no}`;
  const copyLink = async (no: number) => {
    await navigator.clipboard.writeText(linkFor(no));
    setCopiedNo(no);
    setTimeout(() => setCopiedNo((c) => (c === no ? null : c)), 1500);
  };

  /* The list on screen (all filters applied) as WhatsApp text, grouped by division */
  const buildMessage = () => {
    const groups = new Map<string, Row[]>();
    list.forEach((r) => groups.set(r.division, [...(groups.get(r.division) ?? []), r]));
    const which = filter === "present" ? "Attended" : filter === "absent" ? "Missed a session" : "Registered";
    const text = [
      `*${CAMP.title} ${CAMP.version}*`,
      `${which}${designation ? ` · ${designation}` : ""}: ${list.length}`,
      ...[...groups]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, people]) =>
          [`\n*${name} Division* (${people.length})`, ...people.map((r, i) => `${i + 1}. ${r.name} - ${r.phone}`)].join("\n")
        ),
    ].join("\n");
    return text;
  };

  const openPreview = () => {
    setNotice("");
    setPreview(buildMessage());
  };

  const sendWhatsApp = (text: string) => {
    // WhatsApp links break on very long text, so long lists are pasted by hand
    const encoded = encodeURIComponent(text);
    const fits = encoded.length < 6000;
    const copied = navigator.clipboard.writeText(text);
    window.open(`https://api.whatsapp.com/send${fits ? `?text=${encoded}` : ""}`, "_blank", "noopener,noreferrer");
    copied
      .then(() => setNotice(fits ? "" : "The list is too long to fill in automatically. It is copied: paste it into the WhatsApp chat."))
      .catch(() => setNotice(fits ? "" : "The list is too long to send this way. Choose one division and try again."));
  };

  const exportXlsx = () => {
    const data = list.map((r, i) => {
      const st = stats(r);
      const row: Record<string, string | number> = {
        "#": i + 1, Code: r.code, Name: r.name, Phone: r.phone, Division: r.division, Designation: r.designation,
      };
      SESSIONS.forEach((s) => (row[s.title] = r.attendance[s.no] ? `Present ${formatIstTime(r.attendance[s.no])}` : sessionStarted(s) ? "Absent" : ""));
      if (showTotals) {
        row["Attended"] = `${st.attended}/${SESSIONS.length}`;
        row["Absent"] = st.missed;
      }
      return row;
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), "Camp attendance");
    XLSX.writeFile(wb, "chuvadu-camp-attendance.xlsx");
  };

  if (loading) return <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin" /></div>;

  const sel = "min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm";
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 sm:text-2xl">Chuvadu Camp · Registrations &amp; attendance</h1>
          <p className="text-sm text-slate-500">{CAMP.title} {CAMP.version} · {CAMP.dateLine}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={toggleOpen} className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${open ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"}`}>
            {open ? <DoorOpen size={16} /> : <DoorClosed size={16} />} Registration {open ? "open" : "closed"}
          </button>
          <button
            onClick={() => setLinksOpen((o) => !o)}
            aria-expanded={linksOpen}
            className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-300"
          >
            <Copy size={16} /> Scanner links <ChevronDown size={16} className={`transition ${linksOpen ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {linksOpen && (
        <div className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <p className="text-sm font-semibold text-slate-700">Volunteer scanner links (one per session)</p>
          <p className="text-xs text-slate-500">Share only with volunteers. Each link marks attendance for its own session.</p>
          {SESSIONS.map((s) => (
            <div key={s.no} className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
              <div className="sm:w-44">
                <p className="text-sm font-bold text-slate-900">{s.title}</p>
                <p className="text-xs text-slate-500">
                  {new Date(s.startsAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })}
                </p>
              </div>
              <input
                readOnly
                value={linkFor(s.no)}
                onFocus={(e) => e.currentTarget.select()}
                className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-600"
              />
              <button onClick={() => copyLink(s.no)} className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-purple-700 px-4 text-sm font-semibold text-white">
                {copiedNo === s.no ? <Check size={16} /> : <Copy size={16} />} {copiedNo === s.no ? "Copied" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Registered" value={scope.length} />
        {SESSIONS.map((s, i) => (
          <Stat key={s.no} label={`${s.title} present`} value={perSession[i]} sub={`${scope.length ? Math.round((perSession[i] / scope.length) * 100) : 0}%`} tone="green" />
        ))}
        {SESSIONS.map((s, i) => sessionStarted(s) && <Stat key={`a${s.no}`} label={`${s.title} absent`} value={scope.length - perSession[i]} />)}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative flex-1 sm:min-w-56">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or code" className="min-h-11 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-sm" />
        </div>
        <select value={division} onChange={(e) => setDivision(e.target.value)} className={sel}>
          <option value="">All divisions</option>
          {divisions.map((d) => <option key={d.id} value={d.id}>{d.name} ({rows.filter((r) => r.divisionId === d.id).length})</option>)}
        </select>
        <select value={designation} onChange={(e) => setDesignation(e.target.value)} className={sel}>
          <option value="">All designations</option>
          {designations.map((d) => <option key={d} value={d}>{d} ({rows.filter((r) => r.designation === d).length})</option>)}
        </select>
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className={sel}>
          <option value="">Everyone</option>
          <option value="present">Attended at least one</option>
          <option value="absent">Missed a session</option>
        </select>
        <button onClick={exportXlsx} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-purple-700 px-4 text-sm font-semibold text-white">
          <Download size={16} /> Excel
        </button>
        <button onClick={openPreview} disabled={!list.length} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Share2 size={16} /> WhatsApp list
        </button>
      </div>
      {preview !== null && (
        <SharePreview
          text={preview}
          notice={notice}
          onSend={() => sendWhatsApp(preview)}
          onClose={() => setPreview(null)}
        />
      )}
      <p className="text-sm text-slate-600">Showing <b>{list.length}</b> of {rows.length} registered</p>

      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3">#</th><th className="p-3">Code</th><th className="p-3">Name</th><th className="p-3">Phone</th>
              <th className="p-3">Division</th><th className="p-3">Designation</th>
              {SESSIONS.map((s) => <th key={s.no} className="p-3 text-center">{s.title}</th>)}
              {showTotals && <><th className="p-3 text-center">Attended</th><th className="p-3 text-center">Absent</th></>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r, i) => {
              const st = stats(r);
              return (
                <tr key={r.id}>
                  <td className="p-3 text-slate-400">{i + 1}</td>
                  <td className="p-3 font-mono text-xs">{r.code}</td>
                  <td className="p-3 font-semibold">{r.name}</td>
                  <td className="p-3">{r.phone}</td>
                  <td className="p-3">{r.division}</td>
                  <td className="p-3">{r.designation}</td>
                  {SESSIONS.map((s) => (
                    <td key={s.no} className="p-3 text-center">
                      {r.attendance[s.no] ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800"><Check size={12} />{formatIstTime(r.attendance[s.no])}</span>
                      ) : sessionStarted(s) ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700"><X size={12} />Absent</span>
                      ) : (
                        <Minus size={14} className="mx-auto text-slate-300" />
                      )}
                    </td>
                  ))}
                  {showTotals && (
                    <>
                      <td className="p-3 text-center font-semibold">{st.attended}/{SESSIONS.length}</td>
                      <td className="p-3 text-center">{held.length ? st.missed : "–"}</td>
                    </>
                  )}
                </tr>
              );
            })}
            {list.length === 0 && <tr><td colSpan={6 + SESSIONS.length + (showTotals ? 2 : 0)} className="p-6 text-center text-slate-500">No matches</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* Shows the message as WhatsApp will, before anything is sent */
function SharePreview({ text, notice, onSend, onClose }: { text: string; notice: string; onSend: () => void; onClose: () => void }) {
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onClose={onClose}
      aria-labelledby="share-title"
      className="m-auto w-[min(28rem,calc(100vw-1.5rem))] rounded-2xl p-0 backdrop:bg-black/50"
    >
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2">
          <h2 id="share-title" className="font-bold text-slate-900">Message preview</h2>
          <button onClick={onClose} aria-label="Close preview" className="flex size-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#efeae2] p-3">
          <div className="whitespace-pre-wrap break-words rounded-lg bg-[#d9fdd3] p-3 text-sm text-slate-900 shadow-sm">
            {/* *text* is bold in WhatsApp */}
            {text.split(/\*([^*\n]+)\*/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
          </div>
        </div>
        {notice && <p role="status" className="bg-amber-50 px-4 py-2 text-sm text-amber-800">{notice}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-200 p-3">
          <button onClick={onClose} className="min-h-11 rounded-xl px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-300">Cancel</button>
          <button onClick={onSend} className="flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white">
            <Share2 size={16} /> Share on WhatsApp
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: number; sub?: string; tone?: "green" }) {
  return (
    <div className={`rounded-2xl p-3 ring-1 ring-slate-200 ${tone === "green" ? "bg-emerald-50 text-emerald-900" : "bg-white"}`}>
      <p className="text-xs font-semibold uppercase opacity-70">{label}</p>
      <p className="text-2xl font-extrabold">{value}{sub && <span className="ml-1 text-sm font-semibold opacity-70">{sub}</span>}</p>
    </div>
  );
}
