"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Phone, Users, Search, Clock } from "lucide-react";
import { COUNCIL, formatIstTime } from "@/app/utils/councillors";

type Person = { id: string; name: string; phone?: string; division?: string; attended: boolean; attendedAt: string | null };
type Division = { id: string; name: string; total: number };

const btn =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-base font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60";

export default function CouncillorAttendancePage() {
  const [tab, setTab] = useState<"phone" | "manual">("phone");

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto max-w-md space-y-4">
        <header className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">SSF Kozhikode South</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">District Council Attendance</h1>
          <p className="text-sm text-slate-500">{COUNCIL.title}</p>
        </header>

        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1 ring-1 ring-slate-200" role="tablist">
          {(
            [
              ["phone", "Mobile number", Phone],
              ["manual", "Find manually", Users],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition ${
                tab === k ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        {tab === "phone" ? <PhoneTab /> : <ManualTab />}
      </div>
    </main>
  );
}

async function markRequest(id: string): Promise<{ ok: boolean; message?: string; person?: Person }> {
  try {
    const r = await fetch("/api/councillors/mark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const d = await r.json();
    return d.success ? { ok: true, person: d.councillor } : { ok: false, message: d.message };
  } catch {
    return { ok: false, message: "No connection. Please try again." };
  }
}

function Done({ name, at }: { name: string; at: string | null }) {
  return (
    <div className="rounded-2xl bg-emerald-50 p-4 text-center ring-1 ring-emerald-200" role="status">
      <CheckCircle2 className="mx-auto text-emerald-600" size={36} />
      <p className="mt-2 font-bold text-emerald-900">Attendance marked</p>
      <p className="text-sm text-emerald-800">
        {name}
        {at ? ` · ${formatIstTime(at)}` : ""}
      </p>
    </div>
  );
}

function PhoneTab() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [person, setPerson] = useState<Person | null>(null);
  const [justMarked, setJustMarked] = useState(false);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPerson(null);
    setJustMarked(false);
    setBusy(true);
    try {
      const r = await fetch(`/api/councillors/lookup?phone=${encodeURIComponent(phone)}`, { cache: "no-store" });
      const d = await r.json();
      if (d.success) {
        setPerson(d.councillor);
      } else setError(d.message || "Not found");
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const mark = async () => {
    if (!person) return;
    setBusy(true);
    const res = await markRequest(person.id);
    setBusy(false);
    if (res.ok && res.person) {
      setPerson({ ...person, attended: true, attendedAt: res.person.attendedAt });
      setJustMarked(true);
    } else setError(res.message || "Could not save attendance.");
  };

  return (
    <section className="space-y-3">
      <form onSubmit={search} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <label htmlFor="phone" className="text-sm font-semibold text-slate-700">
          Your mobile number
        </label>
        <input
          id="phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="98765 43210"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="min-h-12 w-full rounded-xl border border-slate-300 px-3 text-lg tracking-wide outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
        />
        <button className={btn} disabled={busy || phone.replace(/\D/g, "").length < 10}>
          {busy && !person ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />} Find me
        </button>
      </form>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      )}

      {person && (
        <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <dl className="space-y-1">
            <dd className="text-xl font-extrabold text-slate-900">{person.name}</dd>
            <dd className="text-slate-600">+91 {person.phone}</dd>
            <dd className="text-sm font-semibold text-emerald-700">{person.division} Division</dd>
          </dl>
          {person.attended ? (
            justMarked ? (
              <Done name={person.name} at={person.attendedAt} />
            ) : (
              <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                <Clock size={16} /> Already marked{person.attendedAt ? ` at ${formatIstTime(person.attendedAt)}` : ""}
              </p>
            )
          ) : (
            <button className={btn} onClick={mark} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />} Mark my attendance
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function ManualTab() {
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [divisionId, setDivisionId] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<Person | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Person | null>(null);

  useEffect(() => {
    fetch("/api/councillors/list", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setDivisions(d.divisions);
        else setError(d.message || "Failed to load");
      })
      .catch(() => setError("No connection. Please try again."));
  }, []);

  const pick = (id: string) => {
    setDivisionId(id);
    setPeople([]);
    setConfirm(null);
    setDone(null);
    setError("");
    if (!id) return;
    setLoading(true);
    fetch(`/api/councillors/list?divisionId=${id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.success ? setPeople(d.councillors) : setError(d.message || "Failed to load")))
      .catch(() => setError("No connection. Please try again."))
      .finally(() => setLoading(false));
  };

  const mark = async () => {
    if (!confirm) return;
    setBusy(true);
    const res = await markRequest(confirm.id);
    setBusy(false);
    if (res.ok && res.person) {
      const marked = { ...confirm, attended: true, attendedAt: res.person.attendedAt };
      setPeople((ps) => ps.map((p) => (p.id === confirm.id ? marked : p)));
      setDone(marked);
      setConfirm(null);
      setError("");
    } else setError(res.message || "Could not save attendance.");
  };

  return (
    <section className="space-y-3">
      <div className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <label htmlFor="division" className="text-sm font-semibold text-slate-700">
          Your division
        </label>
        <select
          id="division"
          value={divisionId}
          onChange={(e) => pick(e.target.value)}
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200"
        >
          <option value="">Select division</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.total})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
      {loading && <Loader2 className="mx-auto animate-spin text-emerald-700" />}

      {people.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
          {people.map((p) => (
            <li key={p.id}>
              <button
                disabled={p.attended}
                onClick={() => setConfirm(p)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left transition enabled:hover:bg-emerald-50 disabled:cursor-default"
              >
                <span className="font-semibold text-slate-900">{p.name}</span>
                {p.attended ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={16} /> {p.attendedAt ? formatIstTime(p.attendedAt) : "Present"}
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-semibold text-slate-400">Tap to mark</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {(confirm || done) && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5">
            {(() => {
              const p = (confirm || done)!;
              return (
                <>
                  <p className="text-sm text-slate-500">{done ? "Attendance marked" : "Mark attendance for"}</p>
                  <dl className="space-y-0.5">
                    <dd className="text-xl font-extrabold text-slate-900">{p.name}</dd>
                    {p.phone && <dd className="text-slate-600">+91 {p.phone}</dd>}
                    <dd className="text-sm font-semibold text-emerald-700">{divisions.find((d) => d.id === divisionId)?.name || ""} Division</dd>
                  </dl>
                  {done ? (
                    <>
                      <Done name={p.name} at={p.attendedAt} />
                      <button onClick={() => setDone(null)} className="min-h-12 w-full rounded-xl bg-slate-100 font-semibold text-slate-700">
                        Close
                      </button>
                    </>
                  ) : (
                    <>
                      <button className={btn} onClick={mark} disabled={busy}>
                        {busy ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />} Yes, mark present
                      </button>
                      <button
                        onClick={() => setConfirm(null)}
                        disabled={busy}
                        className="min-h-12 w-full rounded-xl bg-slate-100 font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
