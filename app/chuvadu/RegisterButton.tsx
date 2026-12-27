"use client";

import { ChevronDown } from "lucide-react";
import { motion } from "framer-motion";

/* Scrolls down to the form, then puts the cursor in the first field */
export default function RegisterButton() {
  const go = (e: React.MouseEvent) => {
    e.preventDefault();
    const target = document.getElementById("register");
    if (!target) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    setTimeout(() => document.getElementById("name")?.focus({ preventScroll: true }), smooth ? 900 : 0);
  };
  return (
    <motion.a
      href="#register"
      onClick={go}
      whileTap={{ scale: 0.97 }}
      className="mx-auto mt-6 inline-flex min-h-14 items-center justify-center gap-2 rounded-none bg-gradient-to-b from-[#8ABB1F] to-[#548A0E] px-10 text-lg font-extrabold text-white shadow-[0_10px_24px_rgba(84,138,14,0.4)] lg:mx-0"
    >
      Register now
      <motion.span animate={{ y: [0, 4, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}>
        <ChevronDown size={22} />
      </motion.span>
    </motion.a>
  );
}
