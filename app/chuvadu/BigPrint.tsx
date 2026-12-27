"use client";

import { motion, useReducedMotion } from "framer-motion";

/* The big fingerprint on the right. On phones it sits faintly behind the title
 * at the edge of the screen; on desktop it is the right-hand column. */
export default function BigPrint() {
  const reduce = useReducedMotion();
  return (
    <div
      aria-hidden
      className="pointer-events-none hidden lg:static lg:block lg:ml-auto lg:mr-0 lg:w-full lg:max-w-[560px] lg:opacity-[0.55]"
      style={{ perspective: 900 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <motion.img
        src="/fingerprint.png"
        alt=""
        className="w-full grayscale"
        style={{ transformStyle: "preserve-3d" }}
        initial={reduce ? false : { opacity: 0, rotateY: -40, scale: 0.85 }}
        animate={reduce ? undefined : { opacity: 1, rotateY: [-10, 10, -10], rotateX: [4, -4, 4], scale: 1 }}
        transition={{ opacity: { duration: 1 }, scale: { duration: 1 }, rotateY: { duration: 12, repeat: Infinity, ease: "easeInOut" }, rotateX: { duration: 12, repeat: Infinity, ease: "easeInOut" } }}
      />
    </div>
  );
}
