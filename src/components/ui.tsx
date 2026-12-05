"use client";
import { animate, motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";
import Link from "next/link";
import { ReactNode, useEffect, useRef, useState } from "react";
import { FIT_COLOR, FIT_LABEL, FitStatus } from "@/lib/build";
import { GLOSSARY } from "@/lib/glossary";
import { Info, X } from "lucide-react";

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

/* Magnetic button: pulls toward cursor */
export function Magnetic({ children, className = "", strength = 0.35 }: { children: ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      className={`inline-block ${className}`}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

type BtnProps = { children: ReactNode; href?: string; onClick?: () => void; variant?: "primary" | "ghost" | "line"; className?: string; type?: "button" | "submit"; disabled?: boolean; external?: boolean };
export function Btn({ children, href, onClick, variant = "primary", className = "", type = "button", disabled, external }: BtnProps) {
  const base = "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full px-5 py-2.5 text-sm font-medium transition-colors disabled:opacity-40 min-h-11";
  const styles = {
    primary: "bg-accent text-black hover:text-black",
    ghost: "bg-white/5 text-ink hover:bg-white/10 hairline",
    line: "text-ink border border-line2 hover:border-ink",
  }[variant];
  const inner = (
    <>
      {variant === "primary" && (
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      )}
      <span className="relative flex items-center gap-2">{children}</span>
    </>
  );
  const cls = `${base} ${styles} ${className}`;
  if (href)
    return (
      <Magnetic>
        {external ? (
          <a href={href} target="_blank" rel="noopener noreferrer sponsored" className={cls} data-cursor="hover">
            {inner}
          </a>
        ) : (
          <Link href={href} className={cls} data-cursor="hover">
            {inner}
          </Link>
        )}
      </Magnetic>
    );
  return (
    <Magnetic>
      <motion.button whileTap={{ scale: 0.94 }} type={type} disabled={disabled} onClick={onClick} className={cls} data-cursor="hover">
        {inner}
      </motion.button>
    </Magnetic>
  );
}

/* 3D tilt + spotlight card */
export function TiltCard({ children, className = "", intensity = 8 }: { children: ReactNode; className?: string; intensity?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useSpring(0, { stiffness: 150, damping: 18 });
  const ry = useSpring(0, { stiffness: 150, damping: 18 });
  return (
    <motion.div
      ref={ref}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className={`spot-card ${className}`}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        ry.set((px - 0.5) * intensity);
        rx.set(-(py - 0.5) * intensity);
        ref.current!.style.setProperty("--mx", `${px * 100}%`);
        ref.current!.style.setProperty("--my", `${py * 100}%`);
      }}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function Reveal({ children, delay = 0, className = "", y = 40 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* Split text reveal — big display headings */
export function SplitText({ text, className = "", delay = 0, stagger = 0.035, immediate = false }: { text: string; className?: string; delay?: number; stagger?: number; immediate?: boolean }) {
  // The observer sits on the outer span: the clipped inner glyphs would never intersect.
  return (
    <motion.span className={className} aria-label={text} initial="hidden" {...(immediate ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.1 } })}>
      {text.split(" ").map((word, w, words) => {
        const offset = words.slice(0, w).join(" ").length + (w ? 1 : 0);
        return (
          <span key={w} className="inline-block whitespace-nowrap" aria-hidden>
            {word.split("").map((ch, j) => (
              <span key={j} className="inline-block overflow-hidden align-bottom">
                <motion.span
                  className="inline-block"
                  variants={{ hidden: { y: "110%", rotate: 8 }, show: { y: "0%", rotate: 0 } }}
                  transition={{ duration: 0.9, delay: delay + (offset + j) * stagger, ease: [0.16, 1, 0.3, 1] }}
                >
                  {ch}
                </motion.span>
              </span>
            ))}
            {w < words.length - 1 && <span className="inline-block">{" "}</span>}
          </span>
        );
      })}
    </motion.span>
  );
}

export function Counter({ to, prefix = "", suffix = "", className = "" }: { to: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return (
    <span ref={ref} className={className}>
      {prefix}
      {v.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

/* Animated number that tweens when value changes */
export function Ticker({ value, format = (n: number) => n.toLocaleString("en-US"), className = "" }: { value: number; format?: (n: number) => string; className?: string }) {
  const mv = useMotionValue(value);
  const [d, setD] = useState(value);
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.8, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setD(Math.round(x)) });
    return () => c.stop();
  }, [value, mv]);
  return <span className={className}>{format(d)}</span>;
}

export function FitBadge({ status, size = "md" }: { status: FitStatus; size?: "sm" | "md" }) {
  const c = FIT_COLOR[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-2.5 ${size === "sm" ? "py-0.5 text-[11px]" : "py-1 text-xs"} font-medium`} style={{ color: c, borderColor: `color-mix(in srgb, ${c} 40%, transparent)`, background: `color-mix(in srgb, ${c} 10%, transparent)` }}>
      <span className="pulse-dot h-1.5 w-1.5 rounded-full" style={{ background: c, color: c }} />
      {FIT_LABEL[status]}
    </span>
  );
}

export function Chip({ children, tone = "default", className = "" }: { children: ReactNode; tone?: "default" | "accent" | "ok" | "warn" | "ai"; className?: string }) {
  const t = {
    default: "border-line2 text-muted",
    accent: "border-accent/40 text-accent bg-accent/10",
    ok: "border-ok/30 text-ok bg-ok/10",
    warn: "border-warn/30 text-warn bg-warn/10",
    ai: "border-fuchsia-400/30 text-fuchsia-300 bg-fuchsia-400/10",
  }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${t} ${className}`}>{children}</span>;
}

export function SourceChip({ source }: { source: string }) {
  const tone = source === "Verified" ? "ok" : source === "Community" ? "accent" : source === "Shop" ? "warn" : "default";
  return <Chip tone={tone as "ok"}>{source}</Chip>;
}

/* Glossary term with popover (FR-17, progressive disclosure) */
export function Term({ k, children }: { k: keyof typeof GLOSSARY | string; children?: ReactNode }) {
  const g = GLOSSARY[k as string];
  const [open, setOpen] = useState(false);
  if (!g) return <>{children}</>;
  return (
    <span className="relative inline-block">
      <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 border-b border-dashed border-accent/60 text-ink hover:text-accent" data-cursor="hover" aria-expanded={open}>
        {children ?? g.term}
        <Info size={12} className="opacity-60" />
      </button>
      {open && (
        <motion.span
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="glass absolute left-0 top-full z-50 mt-2 block w-72 rounded-xl p-4 text-left text-xs leading-relaxed text-ink shadow-2xl"
          role="dialog"
        >
          <span className="mb-1 flex items-center justify-between">
            <b className="text-sm">{g.term}</b>
            <button onClick={() => setOpen(false)} aria-label="Close" className="text-muted hover:text-ink">
              <X size={14} />
            </button>
          </span>
          <span className="block text-accent2">{g.short}</span>
          <span className="mt-2 block text-muted">{g.long}</span>
          <span className="mt-3 block rounded-lg bg-white/5 p-2 text-[11px]">
            <span className="hud-label block">Ask your shop</span>
            {g.ask}
          </span>
        </motion.span>
      )}
    </span>
  );
}

export function SectionHead({ kicker, title, desc, right }: { kicker: string; title: string; desc?: string; right?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
      <div>
        <div className="hud-label mb-3 flex items-center gap-2">
          <span className="h-px w-8 bg-accent" />
          {kicker}
        </div>
        <h2 className="text-2xl font-extrabold leading-tight md:text-[32px]" style={{ fontStretch: "112%" }}>
          <SplitText text={title} />
        </h2>
        {desc && <p className="mt-3 max-w-xl text-sm text-muted">{desc}</p>}
      </div>
      {right}
    </div>
  );
}

export function PageHero({ kicker, title, desc, children }: { kicker: string; title: string; desc?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden px-5 pb-6 pt-28 md:px-10">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[380px] w-[900px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />
      <div className="relative mx-auto max-w-7xl">
        <div className="hud-label mb-4 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {kicker}
        </div>
        <h1 className="text-[32px] font-extrabold leading-[1.05] tracking-[-0.01em] md:text-[46px]" style={{ fontStretch: "112%" }}>
          <SplitText text={title} stagger={0.02} immediate />
        </h1>
        {desc && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/65">
            {desc}
          </motion.p>
        )}
        {children}
      </div>
    </section>
  );
}

export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-dashed border-line2 bg-white/[0.02] px-3 py-2 text-[11px] leading-relaxed text-muted">
      <Info size={12} className="mt-0.5 shrink-0 text-accent2" />
      <span>{children}</span>
    </div>
  );
}

export function Completeness({ pct }: { pct: number }) {
  const c = pct >= 85 ? "var(--ok)" : pct >= 60 ? "var(--warn)" : "var(--bad)";
  return (
    <div className="flex items-center gap-2" title={`Data completeness ${pct}%`}>
      <div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full" style={{ background: c }} initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
      </div>
      <span className="font-mono text-[10px]" style={{ color: c }}>
        {pct}%
      </span>
    </div>
  );
}

export function Parallax({ children, offset = 80, className = "" }: { children: ReactNode; offset?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [y, setY] = useState(0);
  useEffect(() => {
    const on = () => {
      if (!ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      setY(-p * offset);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [offset]);
  return (
    <div ref={ref} className={className}>
      <div style={{ transform: `translate3d(0, ${y}px, 0)` }} className="h-full w-full">
        {children}
      </div>
    </div>
  );
}

export { useTransform };
