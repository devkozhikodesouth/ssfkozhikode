import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isChuvaduScanKey } from "@/app/lib/chuvaduLink";

export const dynamic = "force-dynamic";

// Volunteer tool (shows names): keep it out of search engines
export const metadata: Metadata = {
  title: "Attendance scanner | SSF Kozhikode South",
  robots: { index: false, follow: false },
};

export default async function ScanLayout({ params, children }: { params: Promise<{ key: string }>; children: React.ReactNode }) {
  const { key } = await params;
  if (!isChuvaduScanKey(key)) notFound();
  return children;
}
