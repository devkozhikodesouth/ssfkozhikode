"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { CAMP } from "@/app/utils/chuvadu";

/* Light 3D: CSS perspective only (no 3D library). The title tilts toward the
 * pointer/finger, with the fingerprint floating on a deeper layer behind it.
 * A slow idle float keeps it alive on phones where nobody is hovering. */
export default function Hero3D() {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0); // -0.5 … 0.5
  const py = useMotionValue(0);
  const spring = { stiffness: 140, damping: 16, mass: 0.4 };
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [-16, 16]), spring);
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [14, -14]), spring);

  const move = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div className="mx-auto w-[78%] max-w-[340px] lg:mx-0 lg:w-full lg:max-w-[560px]" style={{ perspective: 900 }}>
      <motion.div
        ref={box}
        onPointerMove={reduce ? undefined : move}
        onPointerLeave={reset}
        onPointerUp={reset}
        style={{ rotateX: reduce ? 0 : rotX, rotateY: reduce ? 0 : rotY, transformStyle: "preserve-3d", touchAction: "pan-y" }}
        initial={reduce ? false : { opacity: 0, rotateX: 40, y: 30 }}
        animate={{ opacity: 1, rotateX: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 70, damping: 14 }}
      >
        <motion.div
          style={{ transformStyle: "preserve-3d" }}
          animate={reduce ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* deep layer: grey fingerprint */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img
            src="/fingerprint.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 w-[70%] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-[0.12] grayscale"
            style={{ z: -70 }}
            animate={reduce ? undefined : { rotate: [-5, 5, -5], scale: [1.05, 1.12, 1.05] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
          {/* front layer: title */}
          <motion.h1 style={{ z: 50 }}>
            <Image
              src="/1.png"
              alt={`${CAMP.title} ${CAMP.version}`}
              width={1716}
              height={1347}
              priority
              sizes="(min-width: 1024px) 560px, (min-width: 640px) 340px, 78vw"
              className="h-auto w-full drop-shadow-[0_14px_14px_rgba(84,138,14,0.35)]"
            />
          </motion.h1>
        </motion.div>
      </motion.div>
    </div>
  );
}
