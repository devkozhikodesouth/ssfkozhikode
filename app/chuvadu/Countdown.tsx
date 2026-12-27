"use client";

import { useEffect, useState } from "react";
import { CAMP } from "@/app/utils/chuvadu";

const target = new Date(CAMP.startsAt).getTime();
const pad = (n: number) => String(n).padStart(2, "0");

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { Days: Math.floor(s / 86400), Hours: Math.floor((s % 86400) / 3600), Minutes: Math.floor((s % 3600) / 60), Seconds: s % 60 };
}

export default function Countdown() {
  // null until mounted, so server and first client render match
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(target - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const started = left !== null && left <= 0;
  const parts = split(left ?? 0);

  return (
    <section aria-label="Countdown to the camp" className="mx-auto mt-5 w-full max-w-[420px] lg:mx-0">
      <p className="text-center text-xs font-extrabold uppercase tracking-[0.2em] text-[#548A0E] lg:text-left">
        {started ? "The camp has begun" : "Starts in"}
      </p>
      <p className="sr-only">{left === null ? "" : `${parts.Days} days, ${parts.Hours} hours and ${parts.Minutes} minutes to go`}</p>
      <div aria-hidden className="mt-2 grid grid-cols-4 gap-2 sm:gap-3">
        {(Object.keys(parts) as (keyof typeof parts)[]).map((label) => (
          <div key={label} className="rounded-none bg-white/80 px-1 py-3 text-center shadow-sm ring-1 ring-[#8ABB1F]/40 backdrop-blur-sm">
            <div className="text-3xl font-extrabold leading-none tabular-nums text-[#548A0E] sm:text-4xl">
              {left === null ? "--" : pad(parts[label])}
            </div>
            <div className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#2b2f24]/70">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
