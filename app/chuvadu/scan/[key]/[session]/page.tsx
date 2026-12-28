import { notFound } from "next/navigation";
import { SESSIONS } from "@/app/utils/chuvadu";
import ScanClient from "../../ScanClient";

/* One scanner link per session: /chuvadu/scan/<key>/<session number> (the key is checked by the parent layout) */
export default async function ScanSession({ params }: { params: Promise<{ key: string; session: string }> }) {
  const { key, session } = await params;
  const no = Number(session);
  if (!SESSIONS.some((s) => s.no === no)) notFound();
  return <ScanClient scanKey={key} sessionNo={no} />;
}
