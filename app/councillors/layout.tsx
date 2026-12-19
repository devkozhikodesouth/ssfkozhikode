import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "District Council Attendance | SSF Kozhikode South",
  description: "Mark your attendance for the SSF Kozhikode South District Council 2027–2028.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
