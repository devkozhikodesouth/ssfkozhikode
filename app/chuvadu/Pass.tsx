"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { CAMP, type Pass } from "@/app/utils/chuvadu";

/* The pass: the QR holds the registration code; volunteers scan it at the door. */
export default function PassCard({ pass }: { pass: Pass }) {
  const card = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    QRCode.toDataURL(pass.code, { margin: 1, width: 360, errorCorrectionLevel: "Q", color: { dark: "#2F4F0A", light: "#FFFFFF" } }).then(setQr);
  }, [pass.code]);

  const save = async () => {
    if (!card.current) return;
    setBusy(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(card.current, { scale: 3, backgroundColor: null, useCORS: true });
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `chuvadu-pass-${pass.code}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      className="mx-auto w-full max-w-[340px] space-y-3"
      initial={{ opacity: 0, rotateY: -100, scale: 0.9 }}
      animate={{ opacity: 1, rotateY: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 60, damping: 13 }}
      style={{ transformPerspective: 1000 }}
    >
      <div ref={card} className="relative overflow-hidden rounded-none bg-[#FDFDF8] p-5 shadow-xl ring-1 ring-[#8ABB1F]/40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fingerprint.png" alt="" className="absolute -right-10 -top-6 w-44 max-w-none opacity-[0.07] grayscale" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#8EC63F]/55 to-transparent" />
        <div className="relative space-y-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/1.png" alt={`${CAMP.title} ${CAMP.version}`} className="mx-auto w-48" />
          <p className="text-xs font-semibold text-[#2b2f24]">
            {CAMP.dateLine} · {CAMP.venue}
          </p>
          <div className="rounded-none bg-white p-4 ring-1 ring-[#8ABB1F]/30">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR ${pass.code}`} className="mx-auto h-40 w-40" />
            ) : (
              <div className="mx-auto h-40 w-40" />
            )}
            <p className="mt-2 text-lg font-extrabold tracking-widest text-[#548A0E]">{pass.code}</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-[#2b2f24]">{pass.name}</p>
            <p className="text-sm font-semibold text-[#548A0E]">{pass.designation}</p>
            <p className="text-sm text-[#2b2f24]/70">{pass.division} Division</p>
          </div>
          <p className="pt-2 text-[10px] font-semibold text-[#2b2f24]/70">
            <b>{CAMP.organiser}</b> · {CAMP.address}
          </p>
        </div>
      </div>
      <button
        onClick={save}
        disabled={busy || !qr}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-none bg-gradient-to-b from-[#8ABB1F] to-[#548A0E] font-bold text-white shadow-md disabled:opacity-60"
      >
        {busy ? <Loader2 className="animate-spin" size={18} /> : <Download size={18} />} Save my pass
      </button>
      <p className="text-center text-xs text-[#2b2f24]/70">Show this QR at the venue to mark your attendance.</p>
    </motion.div>
  );
}
