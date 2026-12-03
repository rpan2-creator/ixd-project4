"use client";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Car, Menu, Sparkles, X } from "lucide-react";
import { useActiveVehicle, useStore } from "@/lib/store";
import { useHydrated } from "./ui";
import { Advisor } from "./Advisor";

const NAV = [
  { href: "/", label: "Discover", zh: "发现" },
  { href: "/garage", label: "Garage", zh: "车库" },
  { href: "/studio", label: "Studio", zh: "方案工作室" },
  { href: "/budget", label: "Budget", zh: "预算" },
  { href: "/shops", label: "Shops", zh: "附近门店" },
  { href: "/builds", label: "My Builds", zh: "我的方案" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const [advisor, setAdvisor] = useState(false);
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
  return (
    <div className="grain">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-black">
        跳到主要内容
      </a>
      <Intro />
      <ScrollBar />
      <Nav onAdvisor={() => setAdvisor(true)} />
      <main id="main">{children}</main>
      <Footer />
      <Cursor />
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

function Nav({ onAdvisor }: { onAdvisor: () => void }) {
  const path = usePathname();
  const h = useHydrated();
  const v = useActiveVehicle();
  const buildsCount = useStore((s) => s.builds.length);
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
      <motion.header
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "py-2" : "py-4"}`}
      >
        <div className={`mx-auto flex max-w-[1400px] items-center justify-between gap-4 rounded-full px-4 transition-all duration-500 md:px-5 ${scrolled ? "glass mx-3 py-2 md:mx-6" : "py-2"}`}>
          <Link href="/" className="flex items-center gap-2" data-cursor="hover" aria-label="OFFSET 首页">
            <Logo />
            <span className="font-display text-sm tracking-[0.3em]">OFFSET</span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="主导航">
            {NAV.map((n) => {
              const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className="group relative rounded-full px-3.5 py-2 text-[13px]" data-cursor="hover">
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/10" transition={{ type: "spring", stiffness: 300, damping: 28 }} />}
                  <span className={`relative transition-colors ${active ? "text-ink" : "text-muted group-hover:text-ink"}`}>
                    {n.label}
                    {n.href === "/builds" && h && buildsCount > 0 && <sup className="ml-0.5 font-mono text-[9px] text-accent">{buildsCount}</sup>}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={onAdvisor} className="group hidden items-center gap-2 rounded-full border border-line2 px-3 py-2 text-xs text-muted transition hover:border-fuchsia-400/50 hover:text-ink md:flex" data-cursor="hover">
              <Sparkles size={14} className="text-fuchsia-300 transition group-hover:rotate-12" />
              AI 改装顾问
              <kbd className="rounded bg-white/10 px-1.5 font-mono text-[10px]">⌘K</kbd>
            </button>
            <Link href="/garage" className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-2 text-xs hairline hover:bg-white/10" data-cursor="hover">
              <Car size={14} className={h && v ? "text-ok" : "text-muted"} />
              <span className="max-w-[140px] truncate">{h && v ? `${v.year} ${v.make} ${v.model}` : "添加车辆"}</span>
            </Link>
            <button onClick={() => setOpen(true)} className="rounded-full p-2 hairline lg:hidden" aria-label="打开菜单">
              <Menu size={16} />
            </button>
          </div>
        </div>
      </motion.header>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ clipPath: "circle(0% at 95% 4%)" }} animate={{ clipPath: "circle(150% at 95% 4%)" }} exit={{ clipPath: "circle(0% at 95% 4%)" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} className="fixed inset-0 z-[80] bg-bg p-6">
            <div className="flex justify-end">
              <button onClick={() => setOpen(false)} className="rounded-full p-3 hairline" aria-label="关闭菜单">
                <X />
              </button>
            </div>
            <div className="mt-8 flex flex-col gap-2">
              {NAV.map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.06 }}>
                  <Link href={n.href} className="flex items-baseline justify-between border-b border-line py-4">
                    <span className="font-display text-2xl">{n.label}</span>
                    <span className="text-sm text-muted">{n.zh}</span>
                  </Link>
                </motion.div>
              ))}
              <button onClick={() => { setOpen(false); onAdvisor(); }} className="mt-6 flex items-center gap-2 text-fuchsia-300">
                <Sparkles size={16} /> AI 改装顾问
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="ring-spin" style={{ animationDuration: "20s" }}>
      <circle cx="12" cy="12" r="10.5" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
      {Array.from({ length: 6 }).map((_, i) => (
        <path key={i} d="M11 4 L13 4 L12.6 9.5 L11.4 9.5 Z" fill="var(--text)" transform={`rotate(${i * 60} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2.2" fill="var(--accent)" />
    </svg>
  );
}

/* Big intro: ignition counter → light sweep → curtain wipe (once per session) */
function Intro() {
  const [show, setShow] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (sessionStorage.getItem("offset-intro")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    sessionStorage.setItem("offset-intro", "1");
    let v = 0;
    const t = setInterval(() => {
      v += Math.ceil(Math.random() * 9);
      if (v >= 100) {
        v = 100;
        clearInterval(t);
        setTimeout(() => setShow(false), 650);
      }
      setN(v);
    }, 45);
    return () => clearInterval(t);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[200] flex items-center justify-center bg-bg" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}>
          <motion.div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-accent to-transparent" initial={{ scaleX: 0 }} animate={{ scaleX: n / 100 }} />
          <div className="relative text-center">
            <motion.div initial={{ opacity: 0, letterSpacing: "1em" }} animate={{ opacity: 1, letterSpacing: "0.5em" }} transition={{ duration: 1.2 }} className="font-display text-3xl md:text-6xl">
              OFFSET
            </motion.div>
            <div className="hud-label mt-6">Ignition sequence · 点火中</div>
            <div className="mt-2 font-mono text-6xl tabular-nums text-accent md:text-8xl">{String(n).padStart(3, "0")}</div>
            <div className="hud-label mt-4">真实案例 → 你的车 → 你的方案</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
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
      const t = e.target as HTMLElement;
      hover = !!t.closest("a,button,[data-cursor=hover],input,select,textarea,label");
    };
    const d = () => (down = true);
    const u = () => (down = false);
    const loop = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${mx}px,${my}px,0)`;
      if (ring.current) {
        const s = (hover ? 1.9 : 1) * (down ? 0.7 : 1);
        ring.current.style.transform = `translate3d(${rx}px,${ry}px,0) scale(${s})`;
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
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[120] -translate-x-1/2" aria-live="polite">
      <AnimatePresence>
        {visible && (
          <motion.div key={visible.id} initial={{ y: 40, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }} className="glass flex items-center gap-3 rounded-full px-5 py-3 text-sm shadow-2xl">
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
    <footer className="relative mt-24 overflow-hidden border-t border-line px-5 pb-10 pt-16 md:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="font-display text-[14vw] leading-none text-white/[0.04] md:text-[11vw]">OFFSET</div>
        <div className="mt-8 grid gap-8 text-xs text-muted md:grid-cols-4">
          <div>
            <div className="hud-label mb-2">产品</div>
            先看真实案例找到方向，再把喜欢的方向转成适合自己车辆的方案。
          </div>
          <div>
            <div className="hud-label mb-2">数据说明</div>
            课程原型（Project 4）。价格、fitment、门店为精选/模拟样例数据，界面已标注来源与日期；最终报价以商家为准。
          </div>
          <div>
            <div className="hud-label mb-2">信任与安全</div>
            AI 预览为概念效果，不作为购买或安全依据。同车型案例不代表适配保证。涉及安全、法规或机械兼容请向专业人员核实。
          </div>
          <div>
            <div className="hud-label mb-2">商业披露</div>
            标有「联盟」的购买链接可能产生佣金。图片来自 Unsplash，仅作示意。
          </div>
        </div>
      </div>
    </footer>
  );
}
