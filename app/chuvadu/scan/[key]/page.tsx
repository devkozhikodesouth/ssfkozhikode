import { redirect } from "next/navigation";
import { SESSIONS } from "@/app/utils/chuvadu";

/* Old link without a session: send to the first session so shared links keep working */
export default async function ScanIndex({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  redirect(`/chuvadu/scan/${key}/${SESSIONS[0].no}`);
}
