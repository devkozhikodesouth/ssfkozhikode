"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/* Natural, scroll-driven scene (all CSS/SVG, no images): the sky warms from
 * cream to fresh green as you scroll, clouds drift, leaves fall and sway, and
 * layered hills slide up at different speeds for depth. Decorative only. */

const LEAVES = [
  { x: 6, size: 26, dur: 17, delay: 0, hue: "#8ABB1F" },
  { x: 18, size: 18, dur: 22, delay: -7, hue: "#6FA318" },
  { x: 31, size: 30, dur: 19, delay: -12, hue: "#548A0E" },
  { x: 44, size: 16, dur: 25, delay: -3, hue: "#8EC63F" },
  { x: 57, size: 24, dur: 20, delay: -15, hue: "#6FA318" },
  { x: 69, size: 20, dur: 23, delay: -9, hue: "#8ABB1F" },
  { x: 81, size: 28, dur: 18, delay: -5, hue: "#548A0E" },
  { x: 92, size: 17, dur: 24, delay: -18, hue: "#8EC63F" },
];

function Leaf({ size, hue }: { size: number; hue: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M21 3C10 3 4 8.5 4 15c0 1.6.4 3 1 4.2C6.2 20.4 8 21 9.8 21 16.5 21 21 14 21 3Z" fill={hue} opacity="0.85" />
      <path d="M5 20C9 14 13 10 18 6" stroke="#FDFDF8" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.7" />
    </svg>
  );
}

export default function Backdrop() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const greenSky = useTransform(scrollYProgress, [0, 1], [0, 0.9]);
  const sunY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const blobY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const hillBack = useTransform(scrollYProgress, [0, 1], [90, -10]);
  const hillMid = useTransform(scrollYProgress, [0, 1], [120, -30]);
  const hillFront = useTransform(scrollYProgress, [0, 1], [150, -60]);
  const leafLayer = useTransform(scrollYProgress, [0, 1], [0, -240]);
  const still = reduce ? { y: 0 } : undefined;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FDFDF8]">
      <style>{`
        @keyframes cvk-fall { 0% { transform: translate3d(0,-12vh,0) rotate(0deg); } 25% { transform: translate3d(30px,28vh,0) rotate(90deg); } 50% { transform: translate3d(-24px,56vh,0) rotate(200deg); } 75% { transform: translate3d(26px,84vh,0) rotate(290deg); } 100% { transform: translate3d(0,112vh,0) rotate(380deg); } }
        @keyframes cvk-drift { from { transform: translateX(-30vw); } to { transform: translateX(130vw); } }
        @keyframes cvk-glow { 0%,100% { opacity: .55; transform: scale(1); } 50% { opacity: .8; transform: scale(1.08); } }
        @media (prefers-reduced-motion: reduce) { .cvk-anim { animation: none !important; } }
      `}</style>

      {/* sky turns from cream to green with scroll */}
      <motion.div className="absolute inset-0 bg-gradient-to-b from-[#E6E46A]/10 via-[#BFDD6A]/50 to-[#7DB82A]/80" style={{ opacity: reduce ? 0.4 : greenSky }} />

      {/* sun glow */}
      <motion.div className="absolute -right-16 top-6 h-72 w-72" style={reduce ? still : { y: sunY }}>
        <div className="cvk-anim h-full w-full rounded-full bg-[radial-gradient(circle,#FFF6A8_0%,#F2EE86_35%,transparent_70%)]" style={{ animation: "cvk-glow 6s ease-in-out infinite" }} />
      </motion.div>

      {/* soft foliage blobs */}
      <motion.div className="absolute inset-0" style={reduce ? still : { y: blobY }}>
        <div className="absolute -left-24 top-[38%] h-72 w-72 rounded-full bg-[#8ABB1F]/30 blur-3xl" />
        <div className="absolute -right-28 top-[60%] h-96 w-80 rounded-full bg-[#8ABB1F]/25 blur-3xl" />
      </motion.div>

      {/* clouds */}
      {[
        { top: "9%", w: 220, h: 64, dur: 90, delay: 0, o: 0.8 },
        { top: "24%", w: 300, h: 80, dur: 130, delay: -50, o: 0.6 },
        { top: "42%", w: 180, h: 52, dur: 110, delay: -80, o: 0.5 },
      ].map((c, i) => (
        <div
          key={i}
          className="cvk-anim absolute left-0 rounded-full bg-white blur-2xl"
          style={{ top: c.top, width: c.w, height: c.h, opacity: c.o, animation: `cvk-drift ${c.dur}s linear ${c.delay}s infinite` }}
        />
      ))}

      {/* falling leaves (layer also slides with scroll) */}
      <motion.div className="absolute inset-0" style={reduce ? still : { y: leafLayer }}>
        {LEAVES.map((l, i) => (
          <div key={i} className="cvk-anim absolute top-0" style={{ left: `${l.x}%`, animation: `cvk-fall ${l.dur}s linear ${l.delay}s infinite` }}>
            <Leaf size={l.size} hue={l.hue} />
          </div>
        ))}
      </motion.div>

      {/* hills */}
      <div className="absolute inset-x-0 bottom-0 h-[45vh]">
        <motion.svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-24 h-[calc(100%+6rem)] w-full" style={reduce ? still : { y: hillBack }}>
          <path d="M0 150C180 80 340 70 520 120S900 200 1100 130 1340 90 1440 120V320H0Z" fill="#BFDD6A" opacity="0.65" />
        </motion.svg>
        <motion.svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-24 h-[calc(78%+6rem)] w-full" style={reduce ? still : { y: hillMid }}>
          <path d="M0 120C200 190 380 190 600 130S960 40 1180 110 1380 160 1440 130V320H0Z" fill="#8EC63F" opacity="0.8" />
        </motion.svg>
        <motion.svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-24 h-[calc(55%+6rem)] w-full" style={reduce ? still : { y: hillFront }}>
          <path d="M0 90C240 30 420 40 700 100S1120 180 1440 70V320H0Z" fill="#6FA318" opacity="0.9" />
        </motion.svg>
      </div>
    </div>
  );
}
