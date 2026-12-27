"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { parseRegistration, type Pass } from "@/app/utils/chuvadu";
import PassCard from "./Pass";

type FormData = { open: boolean; designations: string[]; divisions: { id: string; name: string }[] };

const field =
  "min-h-12 w-full rounded-none border bg-white px-4 text-base text-[#2b2f24] outline-none transition focus:border-[#548A0E] focus:ring-2 focus:ring-[#8ABB1F]/40";

export default function RegisterFlow() {
  const [data, setData] = useState<FormData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [v, setV] = useState({ name: "", phone: "", divisionId: "", designation: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pass, setPass] = useState<{ pass: Pass; existing: boolean } | null>(null);

  useEffect(() => {
    fetch("/api/chuvadu/register", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setLoadError(d.message || "Could not load the form.")))
      .catch(() => setLoadError("No connection. Please refresh."));
  }, []);

  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setV((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    const parsed = parseRegistration(v);
    if (!parsed.ok) return setErrors(parsed.errors);
    setBusy(true);
    try {
      const r = await fetch("/api/chuvadu/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const d = await r.json();
      if (d.success) setPass({ pass: d.pass, existing: !!d.existing });
      else {
        setErrors(d.errors || {});
        setMessage(d.message || "Could not register. Please try again.");
      }
    } catch {
      setMessage("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (pass) {
    return (
      <div className="space-y-4">
        <p className="rounded-none bg-white/80 p-3 text-center text-sm font-semibold text-[#2F4F0A] ring-1 ring-[#8ABB1F]/40" role="status">
          {pass.existing ? "You are already registered. Here is your pass." : "Registration complete. Here is your pass."}
        </p>
        <PassCard pass={pass.pass} />
      </div>
    );
  }
  if (loadError) return <p className="rounded-none bg-red-50 p-3 text-center text-sm font-medium text-red-700">{loadError}</p>;
  if (!data) return <Loader2 className="mx-auto animate-spin text-[#548A0E]" />;

  const err = (k: string) =>
    errors[k] ? (
      <p className="mt-1 text-sm font-medium text-red-600" role="alert">
        {errors[k]}
      </p>
    ) : null;
  const border = (k: string) => (errors[k] ? "border-red-400" : "border-[#8ABB1F]/50");

  return (
    <motion.form
      onSubmit={submit}
      noValidate
      initial={{ opacity: 0, rotateX: 28, y: 36 }}
      whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ type: "spring", stiffness: 80, damping: 15 }}
      style={{ transformPerspective: 900, transformOrigin: "50% 0%" }}
      className="space-y-6 rounded-none bg-white/85 p-6 shadow-xl sm:p-12 ring-1 ring-[#8ABB1F]/30 backdrop-blur"
    >
      {!data.open && (
        <p className="rounded-none bg-amber-50 p-3 text-sm font-medium text-amber-800">
          Registration is closed. If you registered earlier, enter your mobile number to get your pass.
        </p>
      )}
      <div className="space-y-6">
      <div>
        <label htmlFor="name" className="mb-2 block text-lg font-bold text-[#2b2f24]">Name</label>
        <input id="name" autoComplete="name" value={v.name} onChange={set("name")} className={`${field} ${border("name")}`} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="phone" className="mb-2 block text-lg font-bold text-[#2b2f24]">Mobile number</label>
        <input id="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="98765 43210" value={v.phone} onChange={set("phone")} className={`${field} ${border("phone")}`} />
        {err("phone")}
      </div>
      </div>
      <div className="space-y-6">
      <div>
        <label htmlFor="division" className="mb-2 block text-lg font-bold text-[#2b2f24]">Division</label>
        <select id="division" value={v.divisionId} onChange={set("divisionId")} className={`${field} ${border("divisionId")}`}>
          <option value="">Select division</option>
          {data.divisions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        {err("divisionId")}
      </div>
      <div>
        <label htmlFor="designation" className="mb-2 block text-lg font-bold text-[#2b2f24]">Designation</label>
        <select id="designation" value={v.designation} onChange={set("designation")} className={`${field} ${border("designation")}`}>
          <option value="">Select designation</option>
          {data.designations.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        {err("designation")}
      </div>
      </div>
      {message && <p className="rounded-none bg-red-50 p-3 text-sm font-medium text-red-700" role="alert">{message}</p>}
      <button
        disabled={busy}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-none bg-gradient-to-b from-[#8ABB1F] to-[#548A0E] text-lg font-extrabold text-white shadow-md transition active:scale-[0.99] disabled:opacity-60"
      >
        {busy && <Loader2 className="animate-spin" size={18} />} {data.open ? "Register now" : "Get my pass"}
      </button>
    </motion.form>
  );
}
