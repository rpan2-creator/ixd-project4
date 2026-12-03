"use client";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Car, GitCompare, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { CASES, PARTS, STYLES, Style, VEHICLES, img } from "@/lib/data";
import { caseCompleteness } from "@/lib/logic";
import { useActiveVehicle, useStore } from "@/lib/store";
import { CaseCard } from "@/components/CaseCard";
import { Btn, Counter, Reveal, SectionHead, SplitText, useHydrated } from "@/components/ui";
import { CarRender, CarStage } from "@/components/CarRender";

export function Discover() {
  return (
    <>
      <Hero />
      <Stats />
      <StylesRail />
      <HowItWorks />
      <Feed />
      <CompareTray />
    </>
  );
}

/* ───────── HERO: dark studio, light bars, cloth-reveal, giant type ───────── */
function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.05, 1.35]);
  const yTitle = useTransform(scrollYProgress, [0, 1], [0, 260]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [mx, setMx] = useState(50);

  return (
    <section ref={ref} className="relative h-[100svh] min-h-[680px] overflow-hidden" onMouseMove={(e) => setMx((e.clientX / window.innerWidth) * 100)}>
      {/* car photo with cloth/curtain reveal */}
      <motion.div style={{ scale }} className="absolute inset-0">
        <motion.img
          src={img("photo-1492144534655-ae79c964c9d7", 2400)}
          alt="暗色摄影棚中的跑车（示意图片）"
          className="h-full w-full object-cover"
          initial={{ clipPath: "inset(48% 20% 48% 20%)", filter: "brightness(0.2) blur(14px)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)", filter: "brightness(0.62) blur(0px)" }}
          transition={{ duration: 2.2, delay: 0.3, ease: [0.76, 0, 0.24, 1] }}
        />
      </motion.div>
      {/* spotlight following cursor */}
      <div className="pointer-events-none absolute inset-0 transition-[background] duration-500" style={{ background: `radial-gradient(600px circle at ${mx}% 30%, rgba(255,255,255,.12), transparent 60%)` }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-bg" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/40" />
      {/* light bars (ref: studio strip lights) */}
      <div className="pointer-events-none absolute inset-0">
        {[18, 34, 52].map((t, i) => (
          <div key={t} className="streak absolute h-[2px] w-[36vw] bg-gradient-to-r from-transparent via-white to-transparent blur-[1px]" style={{ top: `${t}%`, animationDelay: `${i * 1.7 + 1.5}s` }} />
        ))}
        <motion.div initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 0.8, scaleX: 1 }} transition={{ delay: 1.4, duration: 1.4 }} className="absolute left-[8%] top-[12%] h-[3px] w-[30%] origin-left -rotate-[14deg] bg-white shadow-[0_0_30px_8px_rgba(255,255,255,.35)]" />
        <motion.div initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 0.6, scaleX: 1 }} transition={{ delay: 1.7, duration: 1.4 }} className="absolute right-[6%] top-[8%] h-[3px] w-[22%] origin-right rotate-[22deg] bg-white shadow-[0_0_30px_8px_rgba(255,255,255,.3)]" />
      </div>

      <motion.div style={{ y: yTitle, opacity: fade }} className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-16 md:px-10 md:pb-20">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="hud-label mb-5 flex items-center gap-3 !text-white/70">
          <span className="h-1.5 w-1.5 rounded-full bg-accent pulse-dot text-accent" />
          Wheels & Tires · 首个原型品类
          <span className="hidden md:inline">/ 真实车主案例 · 车辆化预览 · 方案比较</span>
        </motion.div>
        <h1 className="font-display text-[13vw] leading-[0.85] md:text-[8.6vw]">
          <SplitText text="REAL BUILDS." delay={1.2} stagger={0.045} />
          <br />
          <span className="text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,.75)]">
            <SplitText text="YOUR CAR." delay={1.6} stagger={0.045} />
          </span>
        </h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.2, duration: 0.9 }} className="mt-6 max-w-xl text-base text-white/75 md:text-lg">
          先看真实案例找到方向，再把喜欢的方向转成适合自己车辆的方案 —— 零件、适配、预算和下一步，一次理清。
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4, duration: 0.9 }} className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/?q=${encodeURIComponent(q)}#feed`);
              document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="glass flex w-full max-w-xl items-center gap-2 rounded-full p-1.5 pl-5"
          >
            <Search size={16} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索车型、轮毂品牌、风格…  如 “M4 TE37”" className="flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-dim" aria-label="搜索案例" />
            <button type="submit" className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">
              搜索
            </button>
          </form>
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={() => window.dispatchEvent(new Event("open-advisor"))}>
              <Sparkles size={14} className="text-fuchsia-300" /> 问 AI 顾问
            </Btn>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8 }} className="mt-10 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-2">
          <Link href="#feed" className="group glass flex items-center justify-between rounded-2xl p-4 hover:border-line2" data-cursor="hover">
            <div>
              <div className="hud-label">入口 A</div>
              <div className="mt-1 text-sm font-medium">逛案例 → 再套用到我的车</div>
            </div>
            <ArrowDown size={18} className="transition group-hover:translate-y-1 group-hover:text-accent" />
          </Link>
          <Link href="/garage?next=feed" className="group glass flex items-center justify-between rounded-2xl p-4 hover:border-line2" data-cursor="hover">
            <div>
              <div className="hud-label">入口 B</div>
              <div className="mt-1 text-sm font-medium">从我的车开始 → 看匹配案例</div>
            </div>
            <Car size={18} className="transition group-hover:translate-x-1 group-hover:text-accent" />
          </Link>
        </motion.div>
      </motion.div>
      <div className="absolute bottom-4 right-6 z-10 hidden text-[10px] text-white/40 md:block">示意图片 · Unsplash</div>
    </section>
  );
}

function Stats() {
  const brands = ["VOLK RACING", "ENKEI", "BBS", "HRE", "VOSSEN", "APEX", "GRAM LIGHTS", "MICHELIN", "CONTINENTAL", "TOYO"];
  return (
    <section className="relative border-y border-line">
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 divide-x divide-line md:grid-cols-4">
        {[
          { n: CASES.length, l: "精选案例", s: "原型目标 20–30" },
          { n: VEHICLES.length, l: "目标车型", s: "含 Trim / 制动配置" },
          { n: PARTS.length, l: "零件 SKU", s: "轮毂 · 轮胎 · 配件" },
          { n: 4, l: "适配状态", s: "数据规则判定" },
        ].map((x) => (
          <div key={x.l} className="px-5 py-8 md:px-10">
            <Counter to={x.n} className="font-display text-4xl md:text-5xl" />
            <div className="mt-2 text-sm">{x.l}</div>
            <div className="hud-label mt-1">{x.s}</div>
          </div>
        ))}
      </div>
      <div className="overflow-hidden border-t border-line py-4">
        <div className="marquee flex w-max gap-12 whitespace-nowrap font-display text-sm text-white/25">
          {[...brands, ...brands].map((b, i) => (
            <span key={i} className="flex items-center gap-12">
              {b} <span className="text-accent">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Pinned horizontal-scroll style rail (big scroll animation) */
function StylesRail() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["2%", "-62%"]);
  const router = useRouter();
  return (
    <section ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto mb-10 w-full max-w-[1400px] px-5 md:px-10">
          <SectionHead kicker="热门风格 · Trending styles" title="PICK A DIRECTION" desc="先选一个你喜欢的方向。每个风格都对应真实案例和可比较的零件方案。" />
        </div>
        <motion.div style={{ x }} className="flex gap-6 pl-5 md:pl-10">
          {STYLES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                router.push(`/?style=${encodeURIComponent(s.id)}#feed`);
                setTimeout(() => document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" }), 50);
              }}
              className="group relative h-[52vh] w-[78vw] shrink-0 overflow-hidden rounded-[28px] border border-line text-left md:w-[34vw]"
              data-cursor="hover"
            >
              <img src={img(s.img, 1200)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-[1.4s] group-hover:scale-110 group-hover:opacity-90" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute left-6 top-6 font-mono text-xs text-white/50">0{i + 1} / 0{STYLES.length}</div>
              <div className="absolute inset-x-6 bottom-6">
                <div className="font-display text-4xl md:text-6xl">{s.label}</div>
                <div className="mt-2 flex items-center justify-between text-sm text-white/70">
                  {s.desc}
                  <span className="flex items-center gap-1 text-accent opacity-0 transition group-hover:opacity-100">
                    看 {CASES.filter((c) => c.styles.includes(s.id)).length} 个案例 <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </motion.div>
        <div className="mx-auto mt-8 w-full max-w-[1400px] px-5 md:px-10">
          <div className="h-px w-full bg-line">
            <motion.div style={{ scaleX: scrollYProgress }} className="h-px origin-left bg-accent" />
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { k: "01", t: "找案例", d: "按车型、风格、预算筛选真实车主案例。", href: "#feed" },
    { k: "02", t: "套用我的车", d: "添加年份 / 车型 / Trim，看看能否直接套用。", href: "/garage" },
    { k: "03", t: "预览与比较", d: "在车上切换轮毂、颜色、高度，保存多版本对比。", href: "/studio" },
    { k: "04", t: "适配 · 预算 · 行动", d: "看懂 fitment 和总价区间，去买或找附近门店。", href: "/budget" },
  ];
  const [spin, setSpin] = useState(0);
  return (
    <section className="mx-auto max-w-[1400px] px-5 py-28 md:px-10">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div>
          <SectionHead kicker="Workflow" title="FROM CRUSH TO CART" desc="从“这台车好看”到“我该买什么、装在哪” —— 四步走完。" />
          <div className="relative space-y-2">
            <div className="absolute bottom-6 left-[19px] top-6 w-px bg-line" />
            {steps.map((s, i) => (
              <Reveal key={s.k} delay={i * 0.08}>
                <Link href={s.href} onMouseEnter={() => setSpin((x) => x + 1)} className="group relative flex items-start gap-5 rounded-2xl p-3 transition hover:bg-white/[0.03]" data-cursor="hover">
                  <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line2 bg-bg font-mono text-xs transition group-hover:border-accent group-hover:bg-accent group-hover:text-black">{s.k}</span>
                  <div>
                    <div className="font-medium">{s.t}</div>
                    <div className="text-sm text-muted">{s.d}</div>
                  </div>
                  <ArrowRight size={16} className="ml-auto mt-3 -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
        <Reveal>
          <CarStage caption="概念渲染 · 非真实效果">
            <CarRender spinKey={String(spin)} design={(["six", "mesh", "split5", "multi", "twin"] as const)[spin % 5]} finish={["#9a7a3c", "#c9ccd1", "#141416", "#cfd2d6", "#b8963e"][spin % 5]} bodyHex="#141518" dia={19 + (spin % 3)} drop={0.3} className="w-full" />
          </CarStage>
          <p className="mt-3 text-center text-xs text-muted">悬停左侧步骤，体验轮毂切换</p>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────── FEED + FILTERS (FR-01/02/03) ───────── */
const BUDGETS = [2500, 3500, 5000, 8000];

function Feed() {
  const sp = useSearchParams();
  const router = useRouter();
  const h = useHydrated();
  const myV = useActiveVehicle();
  const [vehicle, setVehicle] = useState<string>(sp.get("vehicle") ?? "all");
  const [style, setStyle] = useState<Style | "all">((sp.get("style") as Style) ?? "all");
  const [budget, setBudget] = useState<number>(Number(sp.get("budget")) || 0);
  const [media, setMedia] = useState<"all" | "photo" | "video">("all");
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [mineFirst, setMineFirst] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    setVehicle(sp.get("vehicle") ?? "all");
    setStyle((sp.get("style") as Style) ?? "all");
    setBudget(Number(sp.get("budget")) || 0);
    setQ(sp.get("q") ?? "");
  }, [sp]);

  const list = useMemo(() => {
    let l = CASES.filter((c) => {
      if (vehicle !== "all" && c.vehicleId !== vehicle) return false;
      if (style !== "all" && !c.styles.includes(style)) return false;
      if (budget && (c.cost.amount === null || c.cost.amount > budget)) return false;
      if (media !== "all" && c.media !== media) return false;
      if (q) {
        const v = VEHICLES.find((x) => x.id === c.vehicleId)!;
        const hay = `${c.title} ${v.make} ${v.model} ${v.gen} ${c.trim} ${c.styles.join(" ")} ${c.wheel.partId} ${c.tire?.partId ?? ""} ${PARTS.find((p) => p.id === c.wheel.partId)?.brand} ${PARTS.find((p) => p.id === c.wheel.partId)?.model}`.toLowerCase();
        if (!q.toLowerCase().split(/\s+/).every((t) => hay.includes(t))) return false;
      }
      return true;
    });
    if (h && myV && mineFirst) l = [...l].sort((a, b) => Number(b.vehicleId === myV.vehicleId) - Number(a.vehicleId === myV.vehicleId));
    return l;
  }, [vehicle, style, budget, media, q, h, myV, mineFirst]);

  const active = [vehicle !== "all", style !== "all", budget > 0, media !== "all", !!q].filter(Boolean).length;
  const reset = () => {
    setVehicle("all");
    setStyle("all");
    setBudget(0);
    setMedia("all");
    setQ("");
    router.replace("/#feed", { scroll: false });
  };

  const Pill = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) => (
    <button onClick={onClick} aria-pressed={on} className={`relative whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition ${on ? "text-black" : "text-muted hover:text-ink"}`}>
      {on && <motion.span layoutId={undefined} className="absolute inset-0 rounded-full bg-ink" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} />}
      <span className="relative">{children}</span>
    </button>
  );

  return (
    <section id="feed" className="mx-auto max-w-[1400px] scroll-mt-20 px-5 pb-10 md:px-10">
      <SectionHead
        kicker="Case feed · 案例流"
        title="REAL OWNER BUILDS"
        desc="每个案例标注来源状态与数据完整度。未核验内容不代表官方保证。"
        right={
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="font-mono text-ink">{list.length}</span> 个结果
            {active > 0 && (
              <button onClick={reset} className="flex items-center gap-1 rounded-full px-2 py-1 hairline hover:text-ink">
                <X size={12} /> 清除 {active} 个筛选
              </button>
            )}
          </div>
        }
      />

      <div className="sticky top-[68px] z-30 -mx-2 mb-8 rounded-2xl px-2">
        <div className="glass rounded-2xl p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-full bg-black/30 px-3 py-2">
              <Search size={14} className="text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="车型 / 零件 / 风格" className="w-full bg-transparent text-sm outline-none placeholder:text-dim" aria-label="关键词" />
            </div>
            <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} className="rounded-full border border-line bg-black/30 px-3 py-2 text-xs outline-none" aria-label="车型 / 年份">
              <option value="all">全部车型 / 年份</option>
              {VEHICLES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.make} {v.model} {v.gen} ({v.years[0]}–{v.years[1]})
                </option>
              ))}
            </select>
            <select className="rounded-full border border-line bg-black/30 px-3 py-2 text-xs outline-none" aria-label="改装类别" defaultValue="wheels">
              <option value="wheels">轮毂 / 轮胎</option>
              <option disabled>外观套件（即将推出）</option>
              <option disabled>贴膜（即将推出）</option>
              <option disabled>悬挂（即将推出）</option>
            </select>
            <button onClick={() => setShowFilters((s) => !s)} className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs hairline ${showFilters ? "bg-white/10" : ""}`} aria-expanded={showFilters}>
              <SlidersHorizontal size={13} /> 风格 · 预算 · 媒介
            </button>
            {h && myV && (
              <label className="flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs hairline">
                <input type="checkbox" checked={mineFirst} onChange={(e) => setMineFirst(e.target.checked)} className="accent-[var(--accent)]" />
                优先 {myV.model}
              </label>
            )}
          </div>
          <AnimatePresence initial={false}>
            {(showFilters || style !== "all" || budget > 0 || media !== "all") && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="hud-label mr-2">风格</span>
                    <Pill on={style === "all"} onClick={() => setStyle("all")}>全部</Pill>
                    {STYLES.map((s) => (
                      <Pill key={s.id} on={style === s.id} onClick={() => setStyle(s.id)}>
                        {s.label}
                      </Pill>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="hud-label mr-2">预算 ≤</span>
                    <Pill on={budget === 0} onClick={() => setBudget(0)}>不限</Pill>
                    {BUDGETS.map((b) => (
                      <Pill key={b} on={budget === b} onClick={() => setBudget(b)}>
                        ${b.toLocaleString()}
                      </Pill>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="hud-label mr-2">媒介</span>
                    {(["all", "photo", "video"] as const).map((m) => (
                      <Pill key={m} on={media === m} onClick={() => setMedia(m)}>
                        {{ all: "全部", photo: "图片", video: "视频" }[m]}
                      </Pill>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {h && !myV && (
        <Reveal>
          <Link href="/garage" className="group mb-8 flex items-center justify-between gap-4 rounded-2xl border border-dashed border-line2 p-5 hover:border-accent/60" data-cursor="hover">
            <div className="flex items-center gap-4">
              <Car className="text-accent" />
              <div>
                <div className="text-sm font-medium">添加你的车，优先显示同车型 / 相近代际案例</div>
                <div className="text-xs text-muted">可选步骤 —— 不注册也能继续浏览。</div>
              </div>
            </div>
            <ArrowRight size={18} className="transition group-hover:translate-x-1 group-hover:text-accent" />
          </Link>
        </Reveal>
      )}

      <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((c, i) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, y: 40, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.6, delay: Math.min(i, 6) * 0.05, ease: [0.16, 1, 0.3, 1] }}>
              <CaseCard c={c} priority={i < 3} mine={h && !!myV && myV.vehicleId === c.vehicleId} />
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {list.length === 0 && (
        <div className="rounded-3xl border border-line p-16 text-center">
          <div className="font-display text-2xl">NO MATCH</div>
          <p className="mt-2 text-sm text-muted">当前筛选下没有案例。试试放宽预算或换个风格。</p>
          <div className="mt-6">
            <Btn variant="ghost" onClick={reset}>
              清除筛选
            </Btn>
          </div>
        </div>
      )}
      <p className="mt-10 text-center text-xs text-dim">平均数据完整度 {Math.round(CASES.reduce((s, c) => s + caseCompleteness(c).pct, 0) / CASES.length)}% · 数据缺失会在案例详情中明确展示</p>
    </section>
  );
}

function CompareTray() {
  const h = useHydrated();
  const ids = useStore((s) => s.compareCases);
  const clear = useStore((s) => s.clearCompare);
  const toggle = useStore((s) => s.toggleCompare);
  if (!h) return null;
  return (
    <AnimatePresence>
      {ids.length > 0 && (
        <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
          <div className="glass flex items-center gap-3 rounded-full p-2 pl-4 shadow-2xl">
            <GitCompare size={15} className="text-accent" />
            <div className="flex -space-x-3">
              {ids.map((id) => {
                const c = CASES.find((x) => x.id === id)!;
                return (
                  <button key={id} onClick={() => toggle(id)} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-bg" aria-label={`移除 ${c.title}`}>
                    <img src={img(c.cover, 120)} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-muted">{ids.length}/3</span>
            <Link href="/compare" className="rounded-full bg-accent px-4 py-2 text-xs font-medium text-black">
              比较案例
            </Link>
            <button onClick={clear} className="rounded-full p-2 text-muted hover:text-ink" aria-label="清空比较">
              <X size={14} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
