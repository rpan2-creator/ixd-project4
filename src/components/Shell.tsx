"use client";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Car as CarIcon, Check, Cog, Gauge, Image as ImageIcon, Menu, Receipt, Search, ShoppingCart, Sparkles, User, X } from "lucide-react";
import { FIT_COLOR, STOCK, fitSummary, lineItems, totals, usd } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { useHydrated } from "./ui";
import { Advisor } from "./Advisor";

export const STEPS = [
  { n: 1, href: "/garage", label: "Your car" },
  { n: 2, href: "/goals", label: "Goals" },
  { n: 3, href: "/inspiration", label: "Real builds" },
  { n: 4, href: "/preview", label: "Preview" },
  { n: 5, href: "/parts", label: "Parts & fit" },
  { n: 6, href: "/cost", label: "Cost" },
  { n: 7, href: "/shops", label: "Buy & install" },
  { n: 8, href: "/plan", label: "My plan" },
];

/* Hub navigation: every area is reachable from anywhere — no forced sequence. */
export const HUB = [
  { n: "01", href: "/garage", label: "My garage", match: ["/garage"] },
  { n: "02", href: "/preview?tab=configure", label: "Studio", match: ["/preview", "/studio"] },
  { n: "03", href: "/inspiration", label: "Builds", match: ["/inspiration"] },
  { n: "04", href: "/parts", label: "Parts", match: ["/parts"] },
];

export function nextFor(path: string, hasCar: boolean): { href: string; label: string } {
  if (!hasCar && !path.startsWith("/garage")) return { href: "/garage", label: "Add your car" };
  if (path.startsWith("/inspiration")) return { href: "/preview?tab=configure", label: "Try it in 3D" };
  if (path.startsWith("/preview")) return { href: "/parts", label: "Parts & fit" };
  if (path.startsWith("/parts")) return { href: "/cost", label: "See the budget" };
  if (path.startsWith("/cost")) return { href: "/shops", label: "Find a shop" };
  if (path.startsWith("/shops")) return { href: "/plan", label: "Save my plan" };
  if (path.startsWith("/goals")) return { href: "/inspiration", label: "See matching builds" };
  if (path.startsWith("/plan")) return { href: "/shops", label: "Contact a shop" };
  return { href: "/preview?tab=configure", label: "Open 3D Studio" };
}

const HUB_ICON: Record<string, React.ReactNode> = { "01": <Gauge size={15} strokeWidth={1.6} />, "02": <ImageIcon size={15} strokeWidth={1.6} />, "03": <Cog size={15} strokeWidth={1.6} />, "04": <Receipt size={15} strokeWidth={1.6} /> };
function HubNav({ light = false }: { light?: boolean }) {
  const path = usePathname();
  if (light)
    return (
      <nav aria-label="Main" className="flex items-center gap-1.5">
        {HUB.slice(0, 3).map((n) => <RoundIcon key={n.href} href={n.href} label={n.label} icon={HUB_ICON[n.n]} />)}
      </nav>
    );
  return (
    <nav aria-label="Main" className="flex items-center gap-0.5">
      {HUB.map((n) => {
        const active = n.match.some((m) => path.startsWith(m));
        return (
          <Link key={n.href} href={n.href} className={`relative rounded-full px-3.5 py-1.5 text-[13px] transition ${active ? "text-ink" : "text-muted hover:text-ink"}`} data-cursor="hover" aria-current={active ? "page" : undefined}>
            {active && <motion.span layoutId="hub-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", stiffness: 320, damping: 30 }} />}
            <span className="relative flex items-baseline gap-1.5"><span className={`text-[9px] tabular-nums ${active ? "text-accent" : "text-white/30"}`}>{n.n}</span>{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Small white round icon button with a hover label (home header, reference style). */
function RoundIcon({ href, onClick, label, icon }: { href?: string; onClick?: () => void; label: string; icon: React.ReactNode }) {
  const cls = "group relative flex h-[30px] w-[30px] items-center justify-center rounded-full bg-white text-[#141418] shadow-[0_3px_10px_rgba(40,38,70,.10)] transition hover:scale-110";
  const tip = <span className="pointer-events-none absolute top-9 whitespace-nowrap rounded-full bg-[#141418] px-2.5 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">{label}</span>;
  return href ? <Link href={href} aria-label={label} className={cls}>{icon}{tip}</Link> : <button onClick={onClick} aria-label={label} className={cls}>{icon}{tip}</button>;
}

function CarChip() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  if (!h) return null;
  return (
    <Link href="/garage" className="group hidden items-center gap-2 rounded-full bg-white/5 py-1.5 pl-2 pr-3 text-xs hairline transition hover:bg-white/10 sm:flex" data-cursor="hover">
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${car ? "bg-accent text-black" : "bg-white/10 text-muted"}`}>
        <CarIcon size={13} />
      </span>
      {car ? <span className="max-w-[150px] truncate">{car.year} {car.make} {car.model}</span> : <span className="text-muted">Add your car</span>}
    </Link>
  );
}

export function useJourney() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const config = useStore((s) => s.config);
  const spec = useSpec();
  const lines = useMemo(() => lineItems(config, spec, car?.trim), [config, spec, car?.trim]);
  const goals = useStore((s) => s.goals);
  const items = useStore((s) => s.items);
  const cases = useStore((s) => s.cases);
  const saved = useStore((s) => s.saved);
  const modified = JSON.stringify(config) !== JSON.stringify(STOCK);
  return { h, car, config, spec, lines, items, modified, done: { 1: !!car, 2: goals.categories.length > 0, 3: cases.length > 0, 4: modified, 5: items.length > 0, 6: false, 7: false, 8: saved.length > 0 } as Record<number, boolean> };
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [advisor, setAdvisor] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAdvisor((a) => !a);
      }
    };
    const open = () => setAdvisor(true);
    window.addEventListener("keydown", on);
    window.addEventListener("open-advisor", open);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("open-advisor", open);
    };
  }, []);
  const immersive = path.startsWith("/preview") || path.startsWith("/studio");
  return (
    <div className="grain">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-black">
        Skip to content
      </a>
      {!immersive && <ScrollBar />}
      <Nav onAdvisor={() => setAdvisor(true)} immersive={immersive} />
      <main id="main" className={immersive ? "" : "pb-24"}>{children}</main>
      {!immersive && (path.startsWith("/parts") || path.startsWith("/inspiration")) && <><div className="h-24" /><BuildBar /></>}
      {!immersive && <Footer />}
      {null /* custom cursor removed: the trailing ring read as input lag */}
      <Toast />
      <Advisor open={advisor} onClose={() => setAdvisor(false)} />
    </div>
  );
}

function ScrollBar() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 120, damping: 20 });
  return <motion.div style={{ scaleX: x }} className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-accent to-accent2" />;
}

export function StepRail({ compact = false }: { compact?: boolean }) {
  const path = usePathname();
  const { h, done } = useJourney();
  const current = STEPS.find((s) => path.startsWith(s.href))?.n ?? 0;
  return (
    <nav aria-label="Build steps" className="flex items-center gap-1">
      {STEPS.map((s, i) => {
        const active = s.n === current;
        const isDone = h && done[s.n] && !active;
        return (
          <div key={s.n} className="flex items-center gap-1">
            <Link href={s.href} className={`group relative flex items-center gap-2 rounded-full px-2.5 py-1.5 text-[12px] transition ${active ? "text-ink" : "text-muted hover:text-ink"}`} data-cursor="hover" aria-current={active ? "step" : undefined}>
              {active && <motion.span layoutId="step-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", stiffness: 300, damping: 28 }} />}
              <span className={`relative flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] transition ${active ? "bg-accent text-black" : isDone ? "bg-ok/20 text-ok" : "border border-line2"}`}>{isDone ? <Check size={11} /> : s.n}</span>
              {!compact && <span className="relative hidden 2xl:inline">{s.label}</span>}
              {!compact && active && <span className="relative 2xl:hidden">{s.label}</span>}
            </Link>
            {i < STEPS.length - 1 && <span className="h-px w-2 bg-line2 lg:w-3" />}
          </div>
        );
      })}
    </nav>
  );
}

function Nav({ onAdvisor, immersive }: { onAdvisor: () => void; immersive: boolean }) {
  const path = usePathname();
  const h = useHydrated();
  const saved = useStore((s) => s.saved.length);
  const car = useStore((s) => s.car);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 30);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <motion.header initial={{ y: -80 }} animate={{ y: 0 }} transition={{ delay: 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || immersive || path === "/" ? "py-2" : "py-4"}`}>
        <div className={`mx-auto grid max-w-[1500px] grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-full px-3 transition-all duration-500 md:px-4 ${scrolled || immersive ? "glass !bg-[#0b0b0e]/85 mx-3 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,.45)] md:mx-6" : "py-2"}`}>
          <div className="hidden min-w-0 md:block"><HubNav /></div>
          <div className="md:hidden"><CarChip /></div>
          <Link href="/" className="flex justify-center" data-cursor="hover" aria-label="OFFSET home">
            <Wordmark tone="dark" stacked />
          </Link>
          <div className="flex items-center justify-end gap-2">
            <div className="hidden md:block"><CarChip /></div>
            <button onClick={onAdvisor} className="group hidden items-center gap-2 rounded-full border border-line2 px-3 py-2 text-xs text-muted transition hover:border-fuchsia-400/50 hover:text-ink lg:flex" data-cursor="hover">
              <Sparkles size={14} className="text-fuchsia-300 transition group-hover:rotate-12" />
              Ask AI
              <kbd className="rounded bg-white/10 px-1.5 font-mono text-[10px]">⌘K</kbd>
            </button>
            <Link href="/plan" className="hidden rounded-full bg-white/5 px-3 py-2 text-xs hairline hover:bg-white/10 xl:block" data-cursor="hover">
              My plan{h && saved > 0 && <span className="ml-1 font-mono text-accent">{saved}</span>}
            </Link>
            <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full px-2 py-2 text-[10px] uppercase tracking-[0.25em] text-white/80 hover:text-white" aria-label="Open menu">
              <span className="hidden sm:inline">Menu</span><Menu size={16} />
            </button>
          </div>
        </div>
      </motion.header>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ clipPath: "circle(0% at 95% 4%)" }} animate={{ clipPath: "circle(150% at 95% 4%)" }} exit={{ clipPath: "circle(0% at 95% 4%)" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} className="fixed inset-0 z-[80] bg-bg p-6">
            <div className="flex justify-end">
              <button onClick={() => setOpen(false)} className="rounded-full p-3 hairline" aria-label="Close menu">
                <X />
              </button>
            </div>
            <div className="mx-auto mt-4 grid max-w-[1400px] gap-10 md:mt-10 md:grid-cols-[1.4fr_1fr]">
              <div className="flex flex-col">
                {[{ href: "/garage", label: "My garage", sub: "Your cars, exact spec" }, { href: "/preview?tab=configure", label: "Studio", sub: "Fit real parts in 3D" }, { href: "/inspiration", label: "Real builds", sub: "Inspiration for your car" }, { href: "/parts", label: "Parts", sub: "Library, fitment, prices" }, { href: "/cost", label: "Quote & shops", sub: "Budget, labour, installers" }, { href: "/plan", label: "My plan", sub: "Saved builds & status" }].map((n, i) => (
                  <motion.div key={n.href} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.06, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                    <Link href={n.href} className="group flex items-baseline justify-between gap-4 border-b border-white/10 py-3 md:py-4">
                      <span className="font-editorial text-[38px] leading-none transition group-hover:translate-x-3 group-hover:italic md:text-[64px]">{n.label}</span>
                      <span className="hidden text-[11px] uppercase tracking-[0.2em] text-white/40 sm:block">{String(i + 1).padStart(2, "0")} · {n.sub}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="flex flex-col justify-end gap-4 text-[13px] text-white/60">
                <button onClick={() => { setOpen(false); onAdvisor(); }} className="flex items-center gap-3 rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/10 p-4 text-left text-fuchsia-100"><Sparkles size={18} /><span><span className="block font-semibold">Ask OFFSET AI</span>Find builds, compare parts, plan to a budget</span></button>
                <p>Every car in your garage keeps its own builds. Parts are filtered to your exact generation and trim.</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* Persistent build bar (PRD §4): car · parts · fit · total · next step */
function BuildBar() {
  const path = usePathname();
  const router = useRouter();
  const { h, car, lines, modified, items } = useJourney();
  if (!h || path === "/" || (!car && !modified)) return null;
  const t = totals(lines);
  const webLow = items.reduce((s, i) => s + (i.price_usd ?? 0), 0);
  t.low += webLow;
  t.high += webLow;
  const f = fitSummary(lines);
  const next = nextFor(path, !!car);
  return (
    <motion.div initial={{ y: 100 }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 26, delay: 0.3 }} className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-24px)] max-w-3xl -translate-x-1/2">
      <div className="glass flex items-center gap-3 rounded-full p-1.5 pl-5 shadow-2xl">
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs">{car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "No car selected"}</div>
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <span>{lines.length + items.length} items</span>
            {lines.length > 0 && (
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: FIT_COLOR[f.worst] }} />
                {f.counts.fits} fit · {f.counts.confirm} confirm{f.counts.nofit ? ` · ${f.counts.nofit} no` : ""}
              </span>
            )}
          </div>
        </div>
        {lines.length > 0 && (
          <div className="hidden text-right sm:block">
            <div className="font-mono text-sm">
              {usd(t.low)}–{usd(t.high)}
            </div>
            <div className="text-[10px] text-muted">est. all-in</div>
          </div>
        )}
        <button onClick={() => router.push(next.href)} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-black" data-cursor="hover">
          {next.label} <ArrowRight size={14} />
        </button>
      </div>
    </motion.div>
  );
}

/** Mark: a sharp peak whose right flank is stepped down — the "offset". */
export function Logo({ size = 22, tone = "dark" }: { size?: number; tone?: "dark" | "light" }) {
  const ink = tone === "light" ? "#17171c" : "var(--text)";
  return (
    <svg width={size * 1.5} height={size} viewBox="0 0 36 24" aria-hidden>
      <path d="M1 23 L13.5 1.5 L16.6 1.5 L5.2 23 Z" fill={ink} />
      <path d="M17.6 6.5 L20.7 6.5 L35 23 L30.6 23 Z" fill="var(--accent)" />
    </svg>
  );
}
export function Wordmark({ tone = "dark", size = 22, stacked = false }: { tone?: "dark" | "light"; size?: number; stacked?: boolean }) {
  const txt = tone === "light" ? "text-[#17171c]" : "text-ink";
  if (stacked)
    return (
      <span className="flex flex-col items-center gap-1">
        <Logo size={size * 0.72} tone={tone} />
        <span className={`text-[9.5px] font-medium tracking-[0.55em] ${txt}`} style={{ marginRight: "-0.55em" }}>OFFSET</span>
      </span>
    );
  return (
    <span className="flex items-center gap-2.5">
      <Logo size={size * 0.72} tone={tone} />
      <span className={`text-[12px] font-medium tracking-[0.5em] ${txt}`}>OFFSET</span>
    </span>
  );
}

function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setEnabled(true);
    document.body.classList.add("has-cursor");
    let rx = 0, ry = 0, mx = 0, my = 0, raf = 0;
    let hover = false, down = false;
    const move = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      hover = !!(e.target as HTMLElement).closest("a,button,[data-cursor=hover],input,select,textarea,label");
    };
    const d = () => (down = true);
    const u = () => (down = false);
    const loop = () => {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      if (dot.current) dot.current.style.transform = `translate3d(${mx}px,${my}px,0)`;
      if (ring.current) {
        ring.current.style.transform = `translate3d(${rx}px,${ry}px,0) scale(${(hover ? 1.8 : 1) * (down ? 0.7 : 1)})`;
        ring.current.style.borderColor = hover ? "var(--accent)" : "rgba(255,255,255,.4)";
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mousedown", d);
    window.addEventListener("mouseup", u);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mousedown", d);
      window.removeEventListener("mouseup", u);
      document.body.classList.remove("has-cursor");
    };
  }, []);
  if (!enabled) return null;
  return (
    <>
      <div ref={ring} className="pointer-events-none fixed left-0 top-0 z-[150] -ml-4 -mt-4 h-8 w-8 rounded-full border transition-[border-color] duration-200" style={{ mixBlendMode: "difference" }} />
      <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[150] -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full bg-accent" />
    </>
  );
}

function Toast() {
  const toast = useStore((s) => s.toast);
  const [visible, setVisible] = useState<typeof toast>();
  useEffect(() => {
    if (!toast) return;
    setVisible(toast);
    const t = setTimeout(() => setVisible(undefined), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed left-1/2 top-20 z-[120] -translate-x-1/2" aria-live="polite">
      <AnimatePresence>
        {visible && (
          <motion.div key={visible.id} initial={{ y: -30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }} className="glass flex items-center gap-3 rounded-full px-5 py-3 text-sm shadow-2xl">
            <span className="h-2 w-2 rounded-full bg-ok" />
            {visible.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line px-5 pb-28 pt-16 md:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="font-display text-[14vw] leading-none text-white/[0.04] md:text-[11vw]">OFFSET</div>
        <div className="mt-8 grid gap-8 text-xs text-muted md:grid-cols-4">
          <div>
            <div className="hud-label mb-2">OFFSET</div>
            See it on your car. Know it fits. Know what it costs.
            <div className="mt-3 flex flex-col gap-1">
              <Link href="/shops" className="hover:text-ink">Shops</Link>
              <Link href="/plan" className="hover:text-ink">My plans</Link>
            </div>
          </div>
          <div>
            <div className="hud-label mb-2">Data</div>
            Vehicles: NHTSA vPIC (live). Parts, builds, videos and shops: live web search via the Claude API, each with its source link. Exact-car 3D models: Sketchfab (creator credited). Prices are estimates or as listed; the seller&apos;s quote is final.
          </div>
          <div>
            <div className="hud-label mb-2">3D</div>
            Renders are visualisations on a reference body, not a guarantee of clearance. Reference model: &ldquo;Ferrari 458 Italia&rdquo; by vicent091036 via the three.js examples.
          </div>
          <div>
            <div className="hud-label mb-2">Disclosure</div>
            Links marked &ldquo;affiliate&rdquo; may earn a commission. Sample builds are demo content. Photos: Unsplash.
          </div>
        </div>
      </div>
    </footer>
  );
}
