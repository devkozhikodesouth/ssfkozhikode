import type { Metadata } from "next";
import { Anek_Malayalam } from "next/font/google";

const font = Anek_Malayalam({ subsets: ["malayalam", "latin"], variable: "--nf-cvk", display: "swap" });

const title = "ചുവടു പതിയുന്ന വഴികൾ 1.0 | SSF Kozhikode South";
const description = "ചുവടു പതിയുന്ന വഴികൾ 1.0 — 2026 ഡിസംബർ 31, 5PM, മർകസ് നോളജ് സിറ്റി. Register and get your pass.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", url: "/chuvadu", title, description, siteName: "SSF Kozhikode South", images: [{ url: "/chuvaduthumb.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/chuvaduthumb.jpg"] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${font.variable} font-[family-name:var(--nf-cvk)]`}>{children}</div>;
}
