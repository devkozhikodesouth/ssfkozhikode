"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";

type Div = { id: string; name: string };
type Row = { id: string; name: string; phone: string; divisionId: string; division: string };

export default function AddCouncillorPage() {
  const [divisions, setDivisions] = useState<Div[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [divisionId, setDivisionId] = useState("");
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = () =>
    fetch("/api/admin/councillors", { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => d.success && (setDivisions(d.divisions), setRows(d.councillors)));
  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/councillors", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, divisionId }),
      });
      const d = await r.json();
      if (d.success) {
        setMsg({ ok: true, text: `${name.trim()} added.` });
        setName("");
        setPhone("");
        load();
      } else setMsg({ ok: false, text: d.message || "Could not add." });
    } catch {
      setMsg({ ok: false, text: "No connection. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const shown = useMemo(() => rows.filter((r) => !filter || r.divisionId === filter), [rows, filter]);
  const field =
    "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-3 py-4 sm:p-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900 sm:text-2xl">Add councillor</h1>
        <p className="text-sm text-slate-500">Choose a division, or Other if the councillor has none.</p>
      </div>

      <form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:grid-cols-2">
        <input className={field} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={field} type="tel" inputMode="numeric" placeholder="Mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <select className={`${field} sm:col-span-2`} value={divisionId} onChange={(e) => setDivisionId(e.target.value)}>
          <option value="">Select division</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <button
          disabled={busy || !name.trim() || !phone.trim() || !divisionId}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2"
        >
          {busy ? <Loader2 className="animate-spin" size={16} /> : <UserPlus size={16} />} Add councillor
        </button>
        {msg && (
          <p className={`rounded-xl p-3 text-sm font-medium sm:col-span-2 ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role="status">
            {msg.text}
          </p>
        )}
      </form>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          <b>{shown.length}</b> councillors
        </p>
        <select className={`${field} sm:max-w-xs`} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All divisions</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr><th className="p-3">Name</th><th className="p-3">Phone</th><th className="p-3">Division</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => (
              <tr key={r.id}><td className="p-3 font-semibold">{r.name}</td><td className="p-3">{r.phone}</td><td className="p-3">{r.division}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
