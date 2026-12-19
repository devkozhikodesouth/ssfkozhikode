"use client";

import { COUNCIL } from "@/app/utils/councillors";
import { PhoneTab } from "./AttendanceMarker";

export default function CouncillorAttendancePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto max-w-md space-y-4">
        <header className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">SSF Kozhikode South</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">District Council Attendance</h1>
          <p className="text-sm text-slate-500">{COUNCIL.title}</p>
        </header>
        <PhoneTab />
      </div>
    </main>
  );
}
