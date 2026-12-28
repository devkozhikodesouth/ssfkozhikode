"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Loader2, Search, XCircle } from "lucide-react";
import Backdrop from "../Backdrop";
import { CAMP, SESSIONS, normalizeQuery } from "@/app/utils/chuvadu";
import { formatIstTime } from "@/app/utils/councillors";

type Result =
  | { kind: "ok" | "again"; name: string; code: string; division: string; designation: string; at: string }
  | { kind: "error"; text: string };

const RESULT_MS = 3500;

/* A green fingerprint "stamps" onto the screen: the camp's footstep motif */
function Stamp() {
  const mask = { WebkitMaskImage: "url(/fingerprint.png)", maskImage: "url(/fingerprint.png)", WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskPosition: "center", maskPosition: "center" } as const;
  return (
    <div className="relative mx-auto h-28 w-24">
      <motion.span
        className="absolute inset-0 rounded-full bg-[#8ABB1F]/40"
        initial={{ scale: 0.5, opacity: 0.8 }}
        animate={{ scale: 1.9, opacity: 0 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <motion.div
        className="absolute inset-0 bg-gradient-to-b from-[#8ABB1F] to-[#548A0E]"
        style={mask}
        initial={{ scale: 1.6, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      />
    </div>
  );
}

export default function ScanClient({ scanKey: key, sessionNo }: { scanKey: string; sessionNo: number }) {
  const session = SESSIONS.find((x) => x.no === sessionNo) ?? SESSIONS[0];
  const [result, setResult] = useState<Result | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [count, setCount] = useState(0);
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((r: Result) => {
    setResult(r);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setResult(null);
      lock.current = false;
    }, RESULT_MS);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const mark = useCallback(
    async (raw: string, fromScan: boolean) => {
      const q = normalizeQuery(raw);
      if (!q) {
        show({ kind: "error", text: fromScan ? `Not a ${CAMP.codePrefix} pass QR` : "Enter the pass code or a 10-digit mobile number" });
        return;
      }
      setBusy(true);
      try {
        const lr = await fetch(`/api/chuvadu/scan?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}`, { cache: "no-store" });
        const ld = await lr.json();
        if (!ld.success) return show({ kind: "error", text: ld.message || "Not found" });
        const a = ld.attendee;
        const mr = await fetch(`/api/chuvadu/scan?key=${encodeURIComponent(key)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: a.id, session: session.no }),
        });
        const md = await mr.json();
        if (!md.success) return show({ kind: "error", text: md.message || "Could not mark attendance" });
        if (!md.alreadyMarked) setCount((c) => c + 1);
        show({ kind: md.alreadyMarked ? "again" : "ok", name: a.name, code: a.code, division: a.division, designation: a.designation, at: md.markedAt });
      } catch {
        show({ kind: "error", text: "No connection. Please try again." });
      } finally {
        setBusy(false);
      }
    },
    [key, session.no, show]
  );

  const onScan = (raw?: string) => {
    if (!raw || lock.current) return;
    lock.current = true; // one scan at a time until the result clears
    mark(raw, true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    mark(query, false).then(() => setQuery(""));
  };

  return (
    <main className="relative isolate min-h-screen px-4 pb-10 pt-6 text-[#2b2f24]">
      <Backdrop />
      <div className="mx-auto max-w-md space-y-4">
        <header className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#548A0E]">{CAMP.organiser}</p>
          <h1 className="mt-1 text-2xl font-extrabold">Attendance scanner</h1>
          <p className="text-sm text-[#2b2f24]/70">
            {CAMP.title} {CAMP.version}
          </p>
          <p className="mt-1 text-lg font-extrabold text-[#2F4F0A]">{session.title}</p>
          <p className="mt-1 inline-block rounded-none bg-white/80 px-3 py-1 text-xs font-bold text-[#2F4F0A] ring-1 ring-[#8ABB1F]/40">
            Marked on this device: {count}
          </p>
        </header>

        <div className="relative aspect-square w-full overflow-hidden rounded-none bg-black shadow-lg ring-2 ring-[#8ABB1F]/60">
          {!cameraError && (
            <Scanner
              onScan={(codes) => onScan(codes[0]?.rawValue)}
              onError={() => setCameraError(true)}
              constraints={{ facingMode: "environment" }}
              paused={!!result}
              styles={{ container: { width: "100%", height: "100%" }, video: { width: "100%", height: "100%", objectFit: "cover" } }}
            />
          )}
          {cameraError && (
            <p className="flex h-full items-center justify-center p-6 text-center text-sm text-white/80">
              Camera not available. Allow camera access, or type the code below.
            </p>
          )}

          <AnimatePresence>
            {result && (
              <motion.div
                key="result"
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FDFDF8]/95 p-5 text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {result.kind === "error" ? (
                  <>
                    <XCircle className="text-red-500" size={56} />
                    <p className="text-lg font-bold text-red-700">{result.text}</p>
                  </>
                ) : (
                  <>
                    {result.kind === "ok" ? <Stamp /> : <Clock className="text-amber-500" size={56} />}
                    <p className={`text-sm font-extrabold uppercase tracking-wider ${result.kind === "ok" ? "text-[#548A0E]" : "text-amber-700"}`}>
                      {result.kind === "ok" ? "Attendance marked" : `Already marked at ${formatIstTime(result.at)}`}
                    </p>
                    <p className="text-2xl font-extrabold">{result.name}</p>
                    <p className="text-sm font-semibold text-[#548A0E]">{result.designation}</p>
                    <p className="text-sm text-[#2b2f24]/70">
                      {result.division} Division · {result.code} · {session.title}
                    </p>
                    {result.kind === "ok" && <p className="text-xs text-[#2b2f24]/60">{formatIstTime(result.at)}</p>}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <p className="text-center text-sm text-[#2b2f24]/70">Point the camera at the QR code on the pass</p>

        <form onSubmit={submit} className="space-y-2 rounded-none bg-white/85 p-4 ring-1 ring-[#8ABB1F]/30">
          <label htmlFor="q" className="text-sm font-bold">No QR? Enter code or mobile number</label>
          <div className="flex gap-2">
            <input
              id="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`${CAMP.codePrefix}-0012 or 98765 43210`}
              className="min-h-12 min-w-0 flex-1 rounded-none border border-[#8ABB1F]/50 bg-white px-3 text-base outline-none focus:border-[#548A0E] focus:ring-2 focus:ring-[#8ABB1F]/40"
            />
            <button
              disabled={busy || !query.trim()}
              className="flex min-h-12 min-w-12 items-center justify-center rounded-none bg-gradient-to-b from-[#8ABB1F] to-[#548A0E] px-4 font-bold text-white disabled:opacity-60"
              aria-label="Mark attendance"
            >
              {busy ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
