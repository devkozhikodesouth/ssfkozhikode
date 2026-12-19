"use client";

import { useState } from "react";
import { Phone, Users } from "lucide-react";
import { ManualTab, PhoneTab } from "@/app/councillors/AttendanceMarker";

export default function Page() {
  const [tab, setTab] = useState<"phone" | "manual">("phone");
  return (
    <div className="mx-auto max-w-md space-y-4 px-1 py-4 sm:py-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">SSF Kozhikode South</p>
        <h1 className="mt-1 text-xl font-extrabold text-slate-900">Mark attendance</h1>
      </div>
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
  );
}
