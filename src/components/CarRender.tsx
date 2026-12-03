"use client";
import { AnimatePresence, motion } from "framer-motion";
import type { WheelDesign } from "@/lib/data";

/* ─────────────────────────────────────────────────────────────
   Stylised side-profile render used for the interactive preview.
   This is a CONCEPT visual (PRD FR-13): it does not represent
   exact proportions, sizes or real installed results.
   ───────────────────────────────────────────────────────────── */

const SPOKES: Record<WheelDesign, { n: number; draw: (r: number, hub: number) => string }> = {
  six: { n: 6, draw: (r, h) => `M ${-5} ${-h} L ${-9} ${-r} L ${9} ${-r} L ${5} ${-h} Z` },
  twin: { n: 5, draw: (r, h) => `M -7 ${-h} L -13 ${-r} L -7 ${-r} L -2 ${-h} Z M 2 ${-h} L 7 ${-r} L 13 ${-r} L 7 ${-h} Z` },
  mesh: { n: 10, draw: (r, h) => `M -1.6 ${-h} L ${r * 0.32} ${-r} L ${r * 0.32 + 3} ${-r} L 1.6 ${-h} Z M 1.6 ${-h} L ${-r * 0.32} ${-r} L ${-r * 0.32 - 3} ${-r} L -1.6 ${-h} Z` },
  multi: { n: 10, draw: (r, h) => `M -2.5 ${-h} L -4 ${-r} L 4 ${-r} L 2.5 ${-h} Z` },
  split5: { n: 5, draw: (r, h) => `M -3 ${-h} L -2 ${-r * 0.5} L -12 ${-r} L -5 ${-r} L 0 ${-r * 0.62} L 5 ${-r} L 12 ${-r} L 2 ${-r * 0.5} L 3 ${-h} Z` },
  five: { n: 5, draw: (r, h) => `M -7 ${-h} L -11 ${-r} L 11 ${-r} L 7 ${-h} Z` },
  y10: { n: 5, draw: (r, h) => `M -3 ${-h} L -3 ${-r * 0.55} L -14 ${-r} L -8 ${-r} L 0 ${-r * 0.7} L 8 ${-r} L 14 ${-r} L 3 ${-r * 0.55} L 3 ${-h} Z` },
};

export function WheelSVG({ design, finish, dia, caliper = "#d8261c", spinKey, size = 124, standalone = false }: { design: WheelDesign; finish: string; dia: number; caliper?: string; spinKey?: string; size?: number; standalone?: boolean }) {
  const tireR = 62;
  const rimR = 30 + (dia - 17) * 3.6; // 18"→33.6 … 21"→44.4
  const hub = 7;
  const spec = SPOKES[design];
  const g = (
    <g>
      {/* tire */}
      <circle r={tireR} fill="#0b0b0c" />
      <circle r={tireR - 2} fill="none" stroke="#1d1d20" strokeWidth={1.5} />
      <circle r={rimR + 2} fill="none" stroke="#2a2a2e" strokeWidth={2} />
      {/* barrel */}
      <circle r={rimR} fill="#121214" />
      {/* brake disc & caliper */}
      <circle r={rimR * 0.82} fill="url(#disc)" />
      <path d={`M ${rimR * 0.2} ${-rimR * 0.78} A ${rimR * 0.8} ${rimR * 0.8} 0 0 1 ${rimR * 0.75} ${-rimR * 0.3} L ${rimR * 0.55} ${-rimR * 0.2} A ${rimR * 0.6} ${rimR * 0.6} 0 0 0 ${rimR * 0.15} ${-rimR * 0.58} Z`} fill={caliper} opacity={0.95} />
      <motion.g key={spinKey} initial={{ rotate: -540 }} animate={{ rotate: 0 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}>
        {Array.from({ length: spec.n }).map((_, i) => (
          <path key={i} d={spec.draw(rimR - 1, hub + 3)} transform={`rotate(${(360 / spec.n) * i})`} fill={finish} stroke="rgba(0,0,0,.35)" strokeWidth={0.6} />
        ))}
        <circle r={rimR} fill="none" stroke={finish} strokeWidth={3} />
        <circle r={rimR - 1.5} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={0.6} />
        <circle r={hub + 4} fill={finish} />
        <circle r={hub} fill="#0c0c0e" stroke="rgba(255,255,255,.25)" strokeWidth={0.6} />
        {Array.from({ length: 5 }).map((_, i) => (
          <circle key={i} r={1.4} cx={0} cy={-(hub + 1.8)} transform={`rotate(${72 * i})`} fill="#888" />
        ))}
      </motion.g>
      {/* gloss */}
      <ellipse rx={rimR * 0.9} ry={rimR * 0.35} cy={-rimR * 0.45} fill="url(#gloss)" opacity={0.35} />
    </g>
  );
  if (!standalone) return g;
  return (
    <svg viewBox="-66 -66 132 132" width={size} height={size} aria-hidden>
      <Defs />
      {g}
    </svg>
  );
}

function Defs({ body = "#222" }: { body?: string }) {
  return (
    <defs>
      <radialGradient id="disc" cx="0.4" cy="0.4">
        <stop offset="0" stopColor="#6d6f74" />
        <stop offset="0.7" stopColor="#3a3b3f" />
        <stop offset="1" stopColor="#1c1c1f" />
      </radialGradient>
      <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
        <stop offset="0.22" stopColor={body} stopOpacity="0" />
        <stop offset="0.55" stopColor="#000" stopOpacity="0.05" />
        <stop offset="1" stopColor="#000" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3a3f48" />
        <stop offset="0.5" stopColor="#0d0f13" />
        <stop offset="1" stopColor="#1b1f26" />
      </linearGradient>
      <radialGradient id="shadow" cx="0.5" cy="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.9" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

export function CarRender({
  bodyHex = "#1a1b1e",
  design = "six",
  finish = "#9a7a3c",
  dia = 19,
  drop = 0.2,
  caliper = "#d8261c",
  spinKey,
  label,
  className = "",
}: {
  bodyHex?: string;
  design?: WheelDesign;
  finish?: string;
  dia?: number;
  drop?: number;
  caliper?: string;
  spinKey?: string;
  label?: string;
  className?: string;
}) {
  const dy = drop * 9;
  return (
    <svg viewBox="0 0 800 320" className={className} role="img" aria-label={label ?? "车辆概念渲染"}>
      <Defs body={bodyHex} />
      <ellipse cx={400} cy={292} rx={340} ry={16} fill="url(#shadow)" />
      <motion.g animate={{ y: dy }} transition={{ type: "spring", stiffness: 120, damping: 14 }}>
        {/* body */}
        <motion.path
          d="M58,206 C58,186 78,176 118,170 L238,154 C292,112 352,96 428,96 C500,96 556,114 612,146 L702,160 C738,165 752,178 754,198 L754,218 C754,226 748,230 740,230 L683,230 A73,73 0 0 0 537,230 L264,230 A73,73 0 0 0 118,230 L70,230 C62,230 58,224 58,216 Z"
          animate={{ fill: bodyHex }}
          transition={{ duration: 0.8 }}
        />
        <path d="M58,206 C58,186 78,176 118,170 L238,154 C292,112 352,96 428,96 C500,96 556,114 612,146 L702,160 C738,165 752,178 754,198 L754,218 C754,226 748,230 740,230 L683,230 A73,73 0 0 0 537,230 L264,230 A73,73 0 0 0 118,230 L70,230 C62,230 58,224 58,216 Z" fill="url(#bodyGrad)" />
        {/* windows */}
        <path d="M268,154 C312,120 362,108 428,108 C486,108 530,122 574,148 Z" fill="url(#glass)" />
        <path d="M438,108 L446,152" stroke={bodyHex} strokeWidth={6} />
        {/* character lines */}
        <path d="M120,182 C300,170 520,168 742,184" stroke="rgba(255,255,255,.18)" strokeWidth={1.2} fill="none" />
        <path d="M300,214 L520,214" stroke="rgba(0,0,0,.5)" strokeWidth={2} />
        {/* door handle */}
        <rect x={470} y={172} width={34} height={4} rx={2} fill="rgba(255,255,255,.25)" />
        {/* lights */}
        <path d="M60,188 C66,178 84,174 104,174 L102,186 Z" fill="#ffe9c4" opacity={0.9} />
        <path d="M720,166 L752,174 L752,186 L716,178 Z" fill="#ff2a2a" />
        <path d="M720,166 L752,174 L752,186 L716,178 Z" fill="#ff2a2a" filter="blur(6px)" opacity={0.7} />
        {/* mirror */}
        <path d="M290,150 L306,140 L318,146 L304,156 Z" fill={bodyHex} stroke="rgba(255,255,255,.2)" />
        {/* light sweep */}
        <motion.rect y={90} width={120} height={150} fill="url(#sweep)" style={{ mixBlendMode: "overlay" }} initial={{ x: -200 }} animate={{ x: 900 }} transition={{ duration: 3.2, repeat: Infinity, repeatDelay: 2.5, ease: "easeInOut" }} />
      </motion.g>
      {/* wheels */}
      <g transform="translate(191,228)">
        <WheelSVG design={design} finish={finish} dia={dia} caliper={caliper} spinKey={spinKey} />
      </g>
      <g transform="translate(610,228)">
        <WheelSVG design={design} finish={finish} dia={dia} caliper={caliper} spinKey={spinKey} />
      </g>
    </svg>
  );
}

export function CarStage({ children, caption }: { children: React.ReactNode; caption?: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-[radial-gradient(ellipse_at_50%_20%,#1d1e24_0%,#0a0a0c_55%,#050506_100%)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,255,255,.18),transparent_70%)]" />
      {/* floor grid */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:linear-gradient(to_top,black,transparent)] [transform:perspective(400px)_rotateX(60deg)] origin-bottom" />
      {/* pedestal glow ring */}
      <div className="pointer-events-none absolute bottom-[6%] left-1/2 h-16 w-[78%] -translate-x-1/2 rounded-[50%] border border-accent/40 shadow-[0_0_60px_rgba(255,90,31,.35),inset_0_0_30px_rgba(255,90,31,.25)]" />
      <div className="relative">{children}</div>
      <AnimatePresence>
        {caption && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute left-4 top-4">
            <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-400/10 px-2 py-0.5 text-[10px] text-fuchsia-300">{caption}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
