"use client";
import { AnimatePresence, animate, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { BuildSummary } from "./BuildSummary";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MoreHorizontal, Target, Gauge, Play, Square, Image as ImageIcon, Armchair, ArrowDownToLine, Ban, Box, Circle, CircleDot, Disc, Lightbulb, Paintbrush, Receipt, ShieldCheck, SunDim, TriangleAlert, Volume2, Wind, ArrowRight, Camera, Car, Check, ChevronLeft, Columns2, Download, Info, Moon, Redo2, RotateCcw, Save, Share2, Sparkles, Sun, Undo2, Warehouse, X } from "lucide-react";
import { AERO, AERO_PRODUCTS, BRAKES, aeroFor, makePaints, CALIPERS, CATEGORIES, Category, EXHAUSTS, EXHAUST_TIPS, HEIGHTS, LEATHERS, LIGHTING, PAINTS, PAINT_FINISHES, PAINT_METHODS, TAILS, TIRES, TINTS, WHEELS } from "@/lib/catalog";
import { BuildConfig, FIT_COLOR, STOCK, paintName, decodeConfig, encodeConfig, fitSummary, lineItems, recommendTire, totals, usd, wheelFit } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import type { SceneHandle } from "@/components/three/CarScene";
import { CarLoading, ModelPicker, ModelStatus } from "@/components/ModelPicker";
import { BuildSwitcher } from "@/components/BuildSwitcher";
import { useWheelModels } from "@/components/three/WheelRim";
import { Showcase } from "@/components/Showcase";
import { useSceneFor } from "@/lib/useMyScene";
import { useTrimSpec } from "@/lib/useTrimSpec";
import { CAMS, type CamPreset, type SceneMode } from "@/components/three/cams";
import { CARBON_PARTS, EXHAUST_GAIN, POWER_MODS, engineFor, estimate, playExhaust, stopExhaust } from "@/lib/power";
import { GarageCarousel } from "@/components/BuildSwitcher";
import { WheelThumb } from "@/components/RimIcon";
import { FitBadge, Term, Ticker, useHydrated } from "@/components/ui";
import { PartSheet, PartStrip, TABS, TAB_GROUPS, WheelSetPanel, type Item as BarItem, type Tab as BarTab } from "@/components/StudioBar";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

const CAT_ICON: Record<Category, string> = { wheels: "◎", tires: "◉", aero: "◢", paint: "◐", height: "↧", exhaust: "≋", lighting: "✦", interior: "▣", brakes: "◍", tint: "▤", engine: "⚡" };

export function Studio({ topOffset = 0 }: { topOffset?: number }) {
  const carForModel = useStore((s) => s.car);
  const setCarState = useStore((s) => s.setCar);
  const { sceneCar, loading: modelLoading, noDemo, state: ms, analysis, error: modelErr, importUid, choose, hintsOverride, setHintsOverride } = useSceneFor(carForModel);
  const [modelOpen, setModelOpen] = useState(false);
  const [showcase, setShowcase] = useState(false);
  const savedAll = useStore((s) => s.saved);
  const activeBuildId = useStore((s) => s.activeBuild);
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const config = useStore((s) => s.config);
  const set = useStore((s) => s.set);
  const load = useStore((s) => s.load);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const reset = useStore((s) => s.reset);
  const past = useStore((s) => s.past.length);
  const future = useStore((s) => s.future.length);
  const car = useStore((s) => s.car);
  const saved = useStore((s) => s.saved);
  const save = useStore((s) => s.save);
  const notify = useStore((s) => s.notify);
  const coachDone = useStore((s) => s.coachDone);
  const setCoachDone = useStore((s) => s.setCoachDone);
  const spec = useSpec();
  const [cat, setCat] = useState<Category>((sp.get("cat") as Category) ?? "wheels");
  const [panel, setPanel] = useState(!!sp.get("cat"));
  const [tabId, setTabId] = useState<string>(sp.get("cat") === "aero" ? "lip" : (sp.get("cat") ?? "wheels"));
  const tab: BarTab = TABS.find((x) => x.id === tabId) ?? TABS[0];
  const [picked, setPicked] = useState<BarItem | null>(null);
  const openTab = (id: string) => { const tb = TABS.find((x) => x.id === id)!; setTabId(id); setCat(tb.cat); setPanel(true); setPicked(null); goto(tb.cam); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setPicked(null); setPanel(false); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const [mode, setMode] = useState<SceneMode>("garage");
  const [cam, setCam] = useState<CamPreset>("gt");
  const [compare, setCompare] = useState(false);
  const [peek, setPeek] = useState(false);
  const [menu, setMenu] = useState(false);
  const [hot, setHot] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  // GT7-style slide: the car drives out, the next car / build drives in
  const slide = async (dir: number, apply: () => void) => {
    const el = stageRef.current;
    if (!el) return apply();
    await animate(el, { x: dir > 0 ? "-55vw" : "55vw", opacity: 0 }, { duration: 0.35, ease: [0.7, 0, 0.84, 0] });
    apply();
    animate(el, { x: [dir > 0 ? "55vw" : "-55vw", "0vw"], opacity: [0, 1] }, { duration: 0.75, ease: [0.16, 1, 0.3, 1] });
  };
  const [saveOpen, setSaveOpen] = useState(false);
  const scene = useRef<SceneHandle>(null);
  const [wide, setWide] = useState(true);
  const [xl, setXl] = useState(true);
  useEffect(() => {
    const on = () => { setWide(window.innerWidth >= 900); setXl(window.innerWidth >= 1180); };
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // shared links: /studio?c=<encoded>
  useEffect(() => {
    const c = decodeConfig(sp.get("c"));
    if (c) {
      load(c);
      router.replace("/preview?tab=configure");
    }
  }, [sp, load, router]);

  const lines = useMemo(() => lineItems(config, spec, car?.trim), [config, spec, car?.trim]);
  const t = totals(lines);
  const f = fitSummary(lines);

  const goto = (p: CamPreset) => {
    setCam(p);
    scene.current?.goto(p);
  };
  const pickCat = (c: Category) => {
    setCat(c);
    setPanel(true);
    const camFor: Partial<Record<Category, CamPreset>> = { wheels: "wheel", tires: "wheel", brakes: "wheel", aero: "rear", paint: "gt", height: "side", tint: "front", exhaust: "exhaust", engine: "engine", lighting: "rear", interior: "top" };
    if (camFor[c]) goto(camFor[c]!);
  };

  // every part change flies the camera to that part (it also flashes on the car)
  const prevAero = useRef(config.aero);
  const prevParts = useRef({ wheel: config.wheel?.id, height: config.height, exhaust: config.exhaust.system, tint: config.tint, lights: JSON.stringify(config.lighting), carbon: (config.carbon ?? []).join() });
  useEffect(() => {
    const a = prevAero.current, b = config.aero;
    const changed = (k: "lip" | "skirts" | "diffuser") => a[k] !== b[k] || a.picks?.[k] !== b.picks?.[k];
    if (changed("lip")) goto("front");
    else if (changed("skirts")) goto("side");
    else if (changed("diffuser") || a.wing !== b.wing || a.picks?.wing !== b.picks?.wing) goto("rear");
    prevAero.current = b;
    const p = prevParts.current, n = { wheel: config.wheel?.id, height: config.height, exhaust: config.exhaust.system, tint: config.tint, lights: JSON.stringify(config.lighting), carbon: (config.carbon ?? []).join() };
    if (p.wheel !== n.wheel) goto("wheel");
    else if (p.height !== n.height) goto("side");
    else if (p.exhaust !== n.exhaust) goto("exhaust");
    else if (p.tint !== n.tint) goto("front");
    else if (p.lights !== n.lights) goto("rear");
    else if (p.carbon !== n.carbon) goto("gt");
    prevParts.current = n;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [undo, redo]);

  // keep a still of this car for the garage list (captured once the model has settled)
  useEffect(() => {
    if (!analysis || !car?.id) return;
    const t = setTimeout(() => {
      const src = document.querySelector("canvas") as HTMLCanvasElement | null;
      if (!src || !src.width) return;
      const c = document.createElement("canvas");
      c.width = 720; c.height = Math.round((720 * src.height) / src.width);
      c.getContext("2d")?.drawImage(src, 0, 0, c.width, c.height);
      try { localStorage.setItem(`offset-thumb3-${car.id}`, c.toDataURL("image/webp", 0.82)); } catch {}
    }, 3500);
    return () => clearTimeout(t);
  }, [analysis, car?.id, config.paint.color, config.wheel?.id]);

  const ts = useTrimSpec(car);
  if (!h) return <div className="h-[100svh] bg-[#060608]" />;

  const wheelM = config.wheel ? WHEELS.find((w) => w.id === config.wheel!.id) : null;
  const drop = HEIGHTS.find((x) => x.id === config.height)?.inches ?? 0;
  const aeroN = (["lip", "skirts", "diffuser"] as const).filter((k) => config.aero[k]).length + (config.aero.wing !== "none" && config.aero.wing ? 1 : 0) + (config.carbon?.length ?? 0);
  const eng = engineFor(car?.make, car?.model);
  const baseHp = ts?.hp ?? eng?.hp;
  // exact products with published gains replace the generic estimate for what they cover
  const prodGains = Object.entries(config.partMeta ?? {}).filter(([, m]) => m.gain?.hp || m.gain?.tq);
  const exhExplicit = prodGains.some(([k]) => k === "pick:exhaust");
  const modsExplicit = new Set(prodGains.map(([, m]) => m.mod).filter(Boolean));
  const pw0 = estimate(baseHp ? { ...(eng ?? { cyl: ts?.cyl ?? 6, turbo: /turbo/i.test(ts?.aspiration ?? "") }), hp: baseHp, tq: ts?.tq_lbft ?? eng?.tq ?? 0, cyl: ts?.cyl ?? eng?.cyl ?? 6, turbo: ts?.aspiration ? /turbo|super/i.test(ts.aspiration) : eng?.turbo ?? true } : eng, (config.power ?? []).filter((x) => !modsExplicit.has(x)), exhExplicit ? "stock" : config.exhaust.system);
  const addHp = prodGains.reduce((a, [, m]) => a + (m.gain?.hp ?? 0), 0), addTq = prodGains.reduce((a, [, m]) => a + (m.gain?.tq ?? 0), 0);
  const tq0 = ts?.tq_lbft ?? eng?.tq ?? null;
  const pw = { ...pw0, pct: [pw0.pct[0], pw0.pct[1] + (addHp ? 1 : 0)] as [number, number], hp: baseHp ? (pw0.pct[1] > 0 ? pw0.hp ?? baseHp : baseHp) + addHp : pw0.hp, tq: tq0 ? (pw0.pct[1] > 0 ? pw0.tq ?? tq0 : tq0) + addTq : pw0.tq };
  // GT7 sheet: factory performance first, then what has been changed
  const perf: [string, string][] = [
    ["Displacement", ts?.disp_cc ? `${ts.disp_cc.toLocaleString()} cc` : eng?.cyl ? `${eng.cyl}-cyl` : "—"],
    ["Drivetrain", ts?.drive ?? "—"],
    ["Max power", baseHp ? `${baseHp} hp${pw.pct[1] > 0 && pw.hp ? ` → ${pw.hp}` : ""}` : "—"],
    ["Max torque", ts?.tq_lbft ?? eng?.tq ? `${ts?.tq_lbft ?? eng?.tq} lb-ft${pw.pct[1] > 0 && pw.tq ? ` → ${pw.tq}` : ""}` : "—"],
    ["Weight", ts?.weight_kg ? `${ts.weight_kg.toLocaleString()} kg` : "—"],
    ["Aspiration", ((x: string) => (/^na$|natural/i.test(x) ? "Naturally aspirated" : x.charAt(0).toUpperCase() + x.slice(1)))(ts?.aspiration ?? (eng ? (eng.ev ? "Electric" : eng.turbo ? "Turbo" : "Natural") : "—"))],
  ].filter(([, v]) => v !== "—") as [string, string][];
  const trimMin = spec?.trims.find((x) => x.name === car?.trim)?.minWheelDia ?? 0;
  const oeF = spec ? Math.max(spec.oe.dia, trimMin) : 0;
  const oeR = spec?.oeRear ? Math.max(spec.oeRear.dia, oeF + (spec.oeRear.dia - spec.oe.dia)) : oeF;
  const sheet: [string, string, boolean][] = [
    ["Wheels", wheelM ? `${wheelM.brand} ${wheelM.model} ${config.wheel!.dia}″` : spec ? `Factory ${oeF === oeR ? `${oeF}″` : `${oeF}″ / ${oeR}″`}` : "Factory", !!wheelM],
    ["Stance", drop ? `−${drop.toFixed(1)} in` : "Factory", !!drop],
    ["Aero", aeroN ? `${aeroN} part${aeroN > 1 ? "s" : ""}` : "Factory", !!aeroN],
    ["Paint", config.paint.color === "stock" ? car?.color?.name ?? "Factory" : paintName(config), config.paint.color !== "stock"],
  ];
  // six entry points, like the GT7 garage dock
  const GROUPS: { id: string; label: string; icon: React.ReactNode; cats: Category[] }[] = [
    { id: "parts", label: "Wheels & tyres", icon: <CircleDot size={22} strokeWidth={1.4} />, cats: ["wheels", "tires", "brakes"] },
    { id: "body", label: "Body & aero", icon: <Wind size={22} strokeWidth={1.4} />, cats: ["aero", "height"] },
    { id: "look", label: "Paint & lights", icon: <Paintbrush size={22} strokeWidth={1.4} />, cats: ["paint", "lighting", "tint", "interior"] },
    { id: "perf", label: "Performance", icon: <Gauge size={22} strokeWidth={1.4} />, cats: ["engine", "exhaust"] },
  ];
  const group = GROUPS.find((g) => g.cats.includes(cat))!;
  const dockBtn = "group relative flex w-[78px] shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1 pb-2 pt-2.5 text-[10.5px] transition md:w-[96px]";

  return (
    <div className="relative h-[100svh] overflow-hidden bg-[#0b0b0d]">
      {/* 3D viewport — slides out / in when switching car or build (GT7 carousel) */}
      <div ref={stageRef} className="absolute inset-y-0 left-0 right-0" style={{ right: wide && panel && (picked || tab.kind === "fine") ? 380 : 0, bottom: panel && tab.kind !== "fine" ? 300 : 0, transition: "bottom .45s cubic-bezier(.16,1,.3,1), right .45s cubic-bezier(.16,1,.3,1), left .45s cubic-bezier(.16,1,.3,1)" }}>
        <CarScene ref={scene} config={peek ? { ...STOCK } : config} mode={mode} hotspots={hot && !panel} onHotspot={pickCat} className="absolute inset-0" initial="gt" fov={xl && car && !panel ? 40 : 30} focalX={!wide || panel ? 0 : xl && car ? -0.04 : -0.7} car={sceneCar} noDemo={noDemo} />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_60%_45%,transparent_35%,rgba(0,0,0,.6)_100%)]" />
      <AnimatePresence>{car && modelLoading && <CarLoading car={car} state={ms} />}</AnimatePresence>

      {/* top status strip */}
      {car && (
        <div className="absolute inset-x-0 top-[68px] z-10 flex justify-center px-3">
          <div className="flex items-center gap-3 rounded-full bg-black/55 px-4 py-1.5 text-[11px] text-white/70 backdrop-blur">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: car.color?.hex ?? "#888" }} />
            <span className="font-semibold text-white">{car.make} {car.model}</span>
            <span className="text-white/30">|</span>
            <span>{saved.find((b) => b.id === useStore.getState().activeBuild)?.name ?? "Base build"}</span>
            <span className="text-white/30">|</span>
            <span className="font-mono text-white">{usd(t.low)}{t.high > t.low ? `–${usd(t.high)}` : ""}</span>
            <span className="text-white/30">|</span>
            <span className={f.counts.nofit ? "text-bad" : f.counts.confirm ? "text-warn" : "text-ok"}>{f.counts.fits} fit{f.counts.confirm ? ` · ${f.counts.confirm} confirm` : ""}{f.counts.nofit ? ` · ${f.counts.nofit} no fit` : ""}</span>
          </div>
        </div>
      )}

      {/* left: GT7 garage sheet */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.7 }} className={`absolute left-4 z-10 w-[min(290px,calc(100vw-32px))] md:left-8 ${panel ? "hidden 2xl:block" : ""}`} style={{ top: 112 + topOffset }}>
        <div className="text-[12px] uppercase tracking-[0.22em] text-white/45">Your car</div>
        {car ? (
          <>
            <div className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/70"><span className="h-2.5 w-4 rounded-[2px]" style={{ background: `linear-gradient(180deg, ${car.color?.hex ?? "#888"} 0 50%, #fff 50% 100%)` }} />{car.make}</div>
            <div className="mt-1 text-[18px] font-bold leading-tight">{car.model} {car.trim} ’{String(car.year).slice(2)}</div>
            <div className="mt-0.5 text-[11px] text-white/50">Base colour: {car.color?.name ?? "not set"}{car.gen ? ` · ${car.gen}` : ""}</div>
            <div className="mt-2.5"><span className="rounded-md border border-white/25 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide">EST {usd(t.low)}</span></div>
          </>
        ) : (
          <Link href="/garage" className="mt-3 flex items-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-black" data-cursor="hover"><Car size={15} /> Add your car first <ArrowRight size={14} /></Link>
        )}
        <div className="mt-5 hidden space-y-[6px] md:block">
          {perf.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[96px_1fr] items-baseline gap-3 text-[11.5px]"><span className="text-right text-white/45">{k}</span><motion.span key={v} initial={{ opacity: 0, y: 8, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.45 }} className="truncate font-semibold text-white/90">{v}</motion.span></div>
          ))}
          <div className="!my-3 ml-[108px] h-px bg-white/10" />
          {sheet.map(([k, v, on]) => (
            <div key={k} className="grid grid-cols-[96px_1fr] items-baseline gap-3 text-[11.5px]"><span className="text-right text-white/45">{k}</span><motion.span key={v} initial={{ opacity: 0, y: 8, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.45 }} className={`truncate font-semibold ${on ? "text-accent" : "text-white/70"}`}>{v}</motion.span></div>
          ))}
        </div>
        <div className="mt-5 hidden gap-5 md:flex">
          {([
            [<ShieldCheck key="a" size={18} />, `${f.counts.fits} fit`, f.counts.fits > 0 ? "text-ok" : "text-white/35"],
            [<TriangleAlert key="b" size={18} />, `${f.counts.confirm} check`, f.counts.confirm > 0 ? "text-warn" : "text-white/35"],
            [<Ban key="c" size={18} />, `${f.counts.nofit} no fit`, f.counts.nofit > 0 ? "text-bad" : "text-white/35"],
            [<Box key="d" size={18} />, analysis ? "3D ready" : "3D…", analysis ? "text-ok" : "text-white/35"],
          ] as [React.ReactNode, string, string][]).map(([icon, label, cls]) => (
            <div key={label} className={`flex flex-col items-center gap-1 text-[10px] ${cls}`}>{icon}<span>{label}</span></div>
          ))}
        </div>
        <div className="mt-3 hidden md:block"><ModelStatus state={ms} analysis={analysis} error={modelErr} hasCar={!!car} carTrim={car?.trim} onOpen={() => setModelOpen(true)} /></div>
      </motion.div>

      {/* top-right: view presets + one menu for everything else */}
      <div className="absolute right-4 z-20 flex items-start gap-2 md:right-8" style={{ top: 112 + topOffset }}>
        <div className="glass hidden rounded-full p-1 md:flex">
          {(["gt", "side", "rear", "wheel"] as CamPreset[]).map((p) => (
            <button key={p} onClick={() => goto(p)} className="relative rounded-full px-2.5 py-1.5 text-[11px]" data-cursor="hover">
              {cam === p && <motion.span layoutId="cam" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${cam === p ? "text-black" : "text-muted"}`}>{CAMS[p].label}</span>
            </button>
          ))}
        </div>
        <button onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} className={`glass rounded-full px-3.5 py-2 text-[11px] ${peek ? "!bg-white text-black" : "text-white/80"}`} title="Hold to compare with factory">{peek ? "Factory" : "Hold: factory"}</button>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} aria-label="More tools" className="glass flex h-9 w-9 items-center justify-center rounded-full text-white/80"><MoreHorizontal size={16} /></button>
          <AnimatePresence>
            {menu && (
              <motion.div initial={{ opacity: 0, y: -6, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="glass absolute right-0 top-11 w-60 rounded-2xl p-2 text-[12.5px]" onClick={() => setMenu(false)}>
                {([
                  ...(car ? [[<Camera key="rv" size={14} />, "Play the reveal", () => setShowcase(true), false]] : []),
                  [<Sparkles key="ai" size={14} />, "Ask OFFSET AI", () => { (window as unknown as { __advisorQ?: string }).__advisorQ = undefined; window.dispatchEvent(new Event("open-advisor")); }, false],
                  [<Undo2 key="u" size={14} />, "Undo", undo, !past],
                  [<Redo2 key="r" size={14} />, "Redo", redo, !future],
                  [<RotateCcw key="x" size={14} />, "Reset to factory", () => { reset(); notify("Reset to factory"); }, false],
                  [<Camera key="c" size={14} />, "Save image", () => { const c = document.querySelector("canvas"); if (!c) return; const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "offset-build.png"; a.click(); }, false],
                  [<Columns2 key="v" size={14} />, "Compare with a saved build", () => setCompare(true), !saved.length],
                  [<ImageIcon key="i" size={14} />, "Try it on a photo of my car", () => router.push("/preview?tab=photo"), false],
                  [<Share2 key="s" size={14} />, "Copy share link", async () => { await navigator.clipboard.writeText(`${location.origin}/share?c=${encodeConfig(config)}${car ? `&car=${encodeURIComponent(`${car.year}|${car.make}|${car.model}|${car.trim}`)}` : ""}`); notify("Share link copied"); }, false],
                  [<Target key="h" size={14} />, hot ? "Hide part hotspots" : "Show part hotspots", () => setHot((x) => !x), false],
                  [<Sun key="m" size={14} />, mode === "garage" ? "Daylight scene" : mode === "showroom" ? "Night scene" : "Garage scene", () => setMode(mode === "garage" ? "showroom" : mode === "showroom" ? "night" : "garage"), false],
                ] as [React.ReactNode, string, () => void, boolean][]).map(([icon, label, fn, dis]) => (
                  <button key={label} disabled={dis} onClick={fn} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-white/85 hover:bg-white/10 disabled:opacity-35">{icon}{label}</button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* right: the build list — every change, its price, the total and next steps */}
      {car && !panel && xl && (
        <div className="pointer-events-none absolute bottom-[150px] right-8 z-20 flex items-start" style={{ top: 166 + topOffset }}>
          <BuildSummary lines={lines} set={set} onSave={() => setSaveOpen(true)} onOpen={(c) => openTab(TABS.find((x) => x.cat === c)?.id ?? "wheels")} />
        </div>
      )}

      {/* detail sheet for the picked part (or the options of tyres) — the car steps aside */}
      <AnimatePresence>
        {panel && (picked || tab.kind === "fine") && (
          <div className="pointer-events-none absolute bottom-[372px] right-3 top-[104px] md:bottom-[96px] z-30 flex w-[calc(100vw-24px)] items-start justify-end md:right-8 md:w-[340px]">
            {picked ? (
              <PartSheet key={picked.id} item={picked} tab={tab} config={config} set={set} onClose={() => setPicked(null)}>
                {tab.kind === "wheels" ? <WheelSetPanel config={config} set={set} /> : tab.kind === "paint" ? <PanelInner cat={tab.cat} config={config} set={set} canSwap={analysis?.canSwap ?? true} /> : null}
              </PartSheet>
            ) : (
              <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="glass pointer-events-auto max-h-full w-full overflow-y-auto rounded-3xl p-4">
                <div className="mb-3 flex items-center justify-between"><div className="text-[15px] font-semibold">{tab.label}</div><button onClick={() => setPanel(false)} className="rounded-full p-1 text-white/60 hover:text-white" aria-label="Close"><X size={15} /></button></div>
                <PanelInner cat={tab.cat} config={config} set={set} canSwap={analysis?.canSwap ?? true} />
              </motion.aside>
            )}
          </div>
        )}
      </AnimatePresence>

      {/* product strip for the active category */}
      <AnimatePresence>
        {panel && tab.kind !== "fine" && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="pointer-events-none absolute inset-x-0 bottom-[92px] z-30 px-3 md:px-8" style={wide && picked ? { right: 392 } : undefined}>
            <PartStrip key={tab.id} tab={tab} config={config} set={set} picked={picked?.id ?? null} onPick={(i) => setPicked(i)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* GT7 carousel: every car in the garage and every build of it */}
      {car && !panel && <GarageCarousel onSwitch={slide} />}

      {/* CC-BY credit for the 3D model on screen */}
      {ms.status === "ready" && ms.model?.author && (
        <div className="pointer-events-auto absolute bottom-[118px] left-4 z-20 hidden max-w-[320px] truncate text-[10px] text-white/35 md:block md:bottom-[112px]">
          3D model: “{ms.model.title}” by {ms.model.author_url ? <a href={ms.model.author_url} target="_blank" rel="noreferrer" className="underline hover:text-white/70">{ms.model.author}</a> : ms.model.author}
          {ms.model.license ? <> · {ms.model.license_url ? <a href={ms.model.license_url} target="_blank" rel="noreferrer" className="underline hover:text-white/70">{ms.model.license}</a> : ms.model.license}</> : null}
        </div>
      )}
      {/* bottom bar — every category, grouped; Change car · Reveal · Quote at the ends */}
      <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black via-black/90 to-transparent pb-2.5 pt-10">
        <div className="no-scrollbar mx-auto flex max-w-[1500px] items-stretch gap-1 overflow-x-auto px-3 md:px-8">
          <Link href="/garage" className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[10.5px] md:px-3 text-white/60 hover:bg-white/5 hover:text-white"><Car size={18} strokeWidth={1.5} />Change car</Link>
          {TAB_GROUPS.map((g) => (
            <div key={g} className="flex shrink-0 flex-col border-l border-white/10 pl-1.5">
              <div className="px-2 text-[9px] uppercase tracking-[0.18em] text-white/35">{g}</div>
              <div className="flex gap-0.5">
                {TABS.filter((x) => x.group === g).map((x) => {
                  const on = panel && tab.id === x.id;
                  const used = x.kind === "aero" ? (x.slot === "wing" ? config.aero.wing !== "none" : !!config.aero[x.slot!]) : x.kind === "carbon" ? !!config.carbon?.length : lines.some((l) => l.cat === x.cat);
                  return (
                    <button key={x.id} onClick={() => (on ? (setPanel(false), setPicked(null), goto("gt")) : openTab(x.id))} aria-pressed={on} className={`relative shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] transition ${on ? "bg-white font-semibold text-black" : "text-white/70 hover:bg-white/10 hover:text-white"}`}>
                      {x.label}{used && <span className={`ml-1 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full ${on ? "bg-accent" : "bg-accent"}`} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="sticky right-0 ml-auto flex shrink-0 items-center gap-1.5 border-l border-white/10 bg-black pl-2 shadow-[-16px_0_16px_rgba(0,0,0,.9)] md:bg-transparent md:bg-gradient-to-l md:from-black md:via-black/95 md:to-black/70 md:shadow-none">
            <button onClick={() => { (window as unknown as { __advisorQ?: string }).__advisorQ = undefined; window.dispatchEvent(new Event("open-advisor")); }} className="hidden flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10.5px] text-fuchsia-200/80 hover:bg-white/5 hover:text-white md:flex"><Sparkles size={18} strokeWidth={1.5} />Ask AI</button>
            {car && <button onClick={() => setShowcase(true)} className="hidden flex-col items-center gap-1 md:flex rounded-xl px-3 py-2 text-[10.5px] text-white/60 hover:bg-white/5 hover:text-white"><Camera size={18} strokeWidth={1.5} />Reveal</button>}
            <button onClick={() => router.push("/cost")} className="flex flex-col items-center gap-1 rounded-xl bg-accent px-4 py-2 text-[10.5px] font-semibold text-black"><Receipt size={18} strokeWidth={1.5} />Quote {usd(t.low)}</button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {modelOpen && car && (
          <ModelPicker
            state={ms}
            car={car}
            analysis={analysis}
            onClose={() => setModelOpen(false)}
            onImport={(c) => { const cands = "candidates" in ms ? ms.candidates : []; importUid(c, cands).then((m) => m && setCarState({ ...car, modelId: m.id })); }}
            onChoose={(m) => { choose(m); setCarState({ ...car, modelId: m.id }); }}
            onFlip={async (m) => {
              const cur = hintsOverride[m.id] ?? m.analysis ?? {};
              const next = { ...cur, rotY: ((cur.rotY ?? 0) + Math.PI) % (2 * Math.PI) };
              setHintsOverride((h) => ({ ...h, [m.id]: next }));
              await fetch("/api/models/import", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: m.id, analysis: next }) });
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{!coachDone && <Coach onDone={setCoachDone} />}</AnimatePresence>
      <AnimatePresence>{showcase && car && <Showcase car={car} config={config} name={savedAll.find((b) => b.id === activeBuildId)?.name} onClose={() => setShowcase(false)} onStudio={() => setShowcase(false)} />}</AnimatePresence>
      <AnimatePresence>{saveOpen && <SaveDialog onClose={() => setSaveOpen(false)} onSave={(n) => { save(n); notify("Build saved to My builds"); setSaveOpen(false); }} />}</AnimatePresence>
      <AnimatePresence>{compare && <Compare current={config} onClose={() => setCompare(false)} onLoad={(c) => { load(c); setCompare(false); }} />}</AnimatePresence>
    </div>
  );
}

function IconBtn({ children, label, onClick, disabled, boxed }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; boxed?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.88 }} onClick={onClick} disabled={disabled} title={label} aria-label={label} className={`group relative rounded-full p-2 text-muted transition hover:text-ink disabled:opacity-30 ${boxed ? "h-11 w-11 bg-white/5 hairline" : ""} flex items-center justify-center`}>
      {children}
    </motion.button>
  );
}

/* ───────── option panels ───────── */
const LIB_CATS: Category[] = ["height", "brakes", "exhaust", "lighting", "interior", "engine", "tint"];
function Panel(props: { cat: Category; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; canSwap?: boolean }) {
  if (!LIB_CATS.includes(props.cat)) return <PanelInner {...props} />;
  return (
    <div className="space-y-6">
      <LibraryGrid cat={props.cat} config={props.config} set={props.set} />
      {props.cat === "exhaust" && <SoundCheck system={props.config.exhaust.system} />}
      <details className="group rounded-2xl border border-line">
        <summary className="cursor-pointer list-none px-4 py-3 text-[12px] text-muted hover:text-ink">Fine-tune on the car <span className="float-right transition group-open:rotate-180">⌄</span></summary>
        <div className="border-t border-line p-4"><PanelInner {...props} /></div>
      </details>
    </div>
  );
}

/** What a library part does on the 3D car (when it has a visible effect). */
function effectOf(cat: Category, name: string): ((c: BuildConfig) => BuildConfig) | null {
  const n = name.toLowerCase();
  if (cat === "height") return (c) => ({ ...c, height: /air|bag/.test(n) ? "slammed" : /coilover|damper|ddc|has\b|clubsport|road & track/.test(n) ? "coilovers" : /spring|lowering/.test(n) ? "springs" : c.height === "stock" ? "springs" : c.height });
  if (cat === "exhaust") return (c) => ({ ...c, exhaust: { ...c.exhaust, system: /titan/.test(n) ? "titanium" : /axle|slip-on|slip on|muffler/.test(n) ? "axleback" : "catback" } });
  if (cat === "brakes") return /kit|caliper|piston|bbk/.test(n) ? (c) => ({ ...c, brakes: { ...c.brakes, bbk: true } }) : null;
  if (cat === "lighting") {
    if (/tail/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, tails: /smoke|dark|black/.test(n) ? "smoked" : "smoked" } });
    if (/underglow|glow/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, glow: c.lighting.glow ?? "#2a7bff" } });
    if (/yellow|selective/.test(n)) return (c) => ({ ...c, lighting: { ...c.lighting, heads: "yellow", on: true } });
    return null;
  }
  if (cat === "tint") return (c) => ({ ...c, tint: /ppf|wrap|coating/.test(n) ? c.tint : "20" });
  return null;
}

/** Rough, labelled estimate of what a product does — shown on every card. */
function aeroEffect(slot: string, wing?: string) {
  if (slot === "lip") return "≈ +15–30 kg front downforce @ 120 mph";
  if (slot === "diffuser") return "≈ +10–25 kg rear downforce";
  if (slot === "skirts") return "Visual · lower side profile";
  if (wing === "swan" || wing === "gtwing") return "≈ +60–120 kg rear downforce @ 120 mph";
  if (wing === "ducktail") return "≈ +15–35 kg rear downforce";
  return "≈ +5–15 kg rear downforce";
}
function libEffect(cat: Category, name: string) {
  const n = name.toLowerCase();
  if (cat === "height") return /air|bag/.test(n) ? "−60–100 mm parked · adjustable" : /coilover|damper|has\b|clubsport/.test(n) ? "−20–40 mm · adjustable height" : "−25–35 mm · fixed drop";
  if (cat === "exhaust") return /titan/.test(n) ? "+6–10 dB · −8–14 kg" : /axle|slip|muffler/.test(n) ? "+3–5 dB · louder cold start" : "+4–8 dB · +1–3% power";
  if (cat === "brakes") return /pad/.test(n) ? "More bite · less fade" : /line/.test(n) ? "Firmer pedal" : /rotor|disc/.test(n) ? "Better cooling" : "−2–4 m 60–0 mph · less fade";
  if (cat === "engine") return /tune|stage|ecu|flash/.test(n) ? "+15–30% power (turbo)" : /intake/.test(n) ? "+1–3% power · more induction sound" : /intercooler/.test(n) ? "Stable power when hot" : /downpipe/.test(n) ? "+5–10% power with tune" : null;
  if (cat === "lighting") return /tail/.test(n) ? "Visual · check state rules" : /head/.test(n) ? "Visual · DOT-compliant only" : null;
  if (cat === "tint") return /ppf|film|protect/.test(n) ? "Chip & scratch protection" : "Less heat & glare";
  if (cat === "interior") return /seat/.test(n) ? "More support · −5–15 kg" : /wheel/.test(n) ? "Smaller, grippier wheel" : null;
  return null;
}

function LibraryGrid({ cat, config, set }: { cat: Category; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const [lib, setLib] = useState<LibPart[] | null>(null);
  const [brand, setBrand] = useState("All");
  useEffect(() => {
    let off = false;
    setLib(null);
    fetch(`/api/parts?cat=${cat}&limit=300${car ? `&vehicle=${encodeURIComponent(`${car.make} ${car.model}`)}` : ""}`).then((r) => r.json()).then((j) => !off && setLib(j.items ?? [])).catch(() => !off && setLib([]));
    return () => { off = true; };
  }, [cat, car?.make, car?.model]);
  const pickKey = `pick:${cat}`;
  const chosen = (p: LibPart) => config.partMeta?.[pickKey]?.name === p.name || !!config.partMeta?.[`extra:${cat}:${p.id}`];
  const apply = (p: LibPart) => set((c) => {
    const eff = effectOf(cat, p.name);
    const meta = { brand: p.brand, name: p.name, low: p.price_from, high: p.price_to, url: p.url, image: p.image };
    const pm = { ...(c.partMeta ?? {}) };
    if (chosen(p)) {
      if (eff) { delete pm[pickKey]; return { ...STOCK_FOR(cat, c), partMeta: pm }; }
      delete pm[`extra:${cat}:${p.id}`];
      return { ...c, partMeta: pm };
    }
    if (eff) { pm[pickKey] = meta; return { ...eff(c), partMeta: pm }; }
    pm[`extra:${cat}:${p.id}`] = meta;
    return { ...c, partMeta: pm };
  });
  const list = (lib ?? []).filter((p) => brand === "All" || p.brand === brand).sort((a, b) => Number(b.fit === "fits") - Number(a.fit === "fits") || Number(!!b.image) - Number(!!a.image));
  const brands = [...new Set((lib ?? []).map((p) => p.brand))].slice(0, 14);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between"><div className="hud-label">Products for your car <span className="text-white/35">· {lib?.length ?? "…"}</span></div></div>
      <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
        {["All", ...brands].map((b) => <button key={b} onClick={() => setBrand(b)} className={`shrink-0 rounded-full px-2.5 py-1 text-[10.5px] ${brand === b ? "bg-white text-black" : "bg-white/5 text-muted hover:text-ink"}`}>{b}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {list.slice(0, 24).map((p) => {
          const on = chosen(p);
          return (
            <button key={p.id} onClick={() => apply(p)} className={`group overflow-hidden rounded-2xl border text-left transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-white">
                {p.image ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-2 transition group-hover:scale-105" /> : <span className="px-3 text-center text-[11px] font-semibold uppercase tracking-wider text-black/35">{p.brand}</span>}
                {p.fit === "fits" && <span className="absolute left-1.5 top-1.5 rounded-full bg-ok/90 px-1.5 py-0.5 text-[9px] font-semibold text-black">Fits your car</span>}
                {on && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-semibold text-black">In build</span>}
              </div>
              <div className="p-2.5">
                <div className="truncate text-[9.5px] uppercase tracking-wider text-muted">{p.brand}</div>
                <div className="line-clamp-2 min-h-[30px] text-[11.5px] leading-tight">{p.name}</div>
                <div className="mt-1 text-[11px] tabular-nums text-accent2">{p.price_from ? `${usd(p.price_from)}${p.price_to && p.price_to !== p.price_from ? `–${usd(p.price_to)}` : ""}` : "See retailer"}</div>
                {libEffect(cat, p.name) && <div className="mt-1 text-[10px] leading-tight text-ok/90">{libEffect(cat, p.name)} <span className="text-white/30">est.</span></div>}
                {cat === "exhaust" && <span role="link" onClick={(e) => { e.stopPropagation(); window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${p.brand} ${p.name} ${car ? `${car.make} ${car.model}` : ""} sound`)}`, "_blank"); }} className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] hover:bg-white/15">▶ Hear real clips</span>}
              </div>
            </button>
          );
        })}
        {lib === null && <div className="col-span-2 text-xs text-muted">Loading the parts library…</div>}
        {lib && !list.length && <div className="col-span-2 text-xs text-muted">No products for this category in the library yet — we&rsquo;ve noted it.</div>}
      </div>
    </div>
  );
}
const STOCK_FOR = (cat: Category, c: BuildConfig): BuildConfig =>
  cat === "height" ? { ...c, height: "stock" } : cat === "exhaust" ? { ...c, exhaust: { ...c.exhaust, system: "stock" } } : cat === "brakes" ? { ...c, brakes: { ...c.brakes, bbk: false } } : cat === "lighting" ? { ...c, lighting: { tails: "stock", heads: "stock" } } : cat === "tint" ? { ...c, tint: "none" } : c;

function PanelInner({ cat, config, set, canSwap = true }: { cat: Category; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; canSwap?: boolean }) {
  const spec = useSpec();
  const car = useStore((s) => s.car);
  if (cat === "wheels") return <WheelsPanel config={config} set={set} canSwap={canSwap} />;
  if (cat === "tires") {
    const dia = config.wheel?.dia ?? spec?.oe.dia ?? 18;
    const w = config.wheel ? WHEELS.find((x) => x.id === config.wheel!.id) : undefined;
    const fit = w ? wheelFit(w, dia, spec, car?.trim) : undefined;
    const rec = recommendTire(spec, dia, fit?.variant?.width ?? spec?.oe.width ?? 8.5);
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-line p-3 text-xs">
          <div className="hud-label mb-1">
            <Term k="tiresize">Recommended size</Term>
          </div>
          <div className="font-mono text-lg">{config.wheel ? rec.size : spec?.oe.tire ?? "—"}</div>
          <div className="text-muted">{config.wheel ? `${rec.diffPct >= 0 ? "+" : ""}${rec.diffPct}% overall diameter vs factory (keep within ±3%)` : "Factory size"}</div>
        </div>
        {TIRES.map((tr) => {
          const on = config.tire === tr.id;
          return (
            <button key={tr.id} onClick={() => set((c) => ({ ...c, tire: on ? null : tr.id }))} className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3 text-left transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
              <div>
                <div className="text-sm">
                  {tr.brand} {tr.model}
                </div>
                <div className="text-[11px] text-muted">
                  {tr.type} · UTQG {tr.treadwear} · {tr.blurb}
                </div>
              </div>
              <div className="shrink-0 text-right font-mono text-xs">
                {usd((tr.base + tr.pricePerInch * dia) * 4)}
                <div className="text-[10px] text-muted">set of 4</div>
              </div>
            </button>
          );
        })}
      </div>
    );
  }
  if (cat === "aero") return <div className="space-y-6"><AeroPanel config={config} set={set} /><CarbonPanel config={config} set={set} /></div>;
  if (cat === "engine") return <PowerPanel config={config} set={set} />;
  if (cat === "paint") {
    const oem = makePaints(car?.make);
    const custom = config.paint.color.startsWith("hex:") ? config.paint.color.slice(4, 11) : "#3a4a6a";
    return (
      <div className="space-y-5">
        {oem.length > 0 && (
          <div>
            <div className="hud-label mb-2">{car?.make} factory colours</div>
            <div className="grid grid-cols-4 gap-3">
              {oem.map((p) => {
                const id = `hex:${p.hex}|${p.name}`;
                const on = config.paint.color === id;
                return (
                  <button key={p.name} onClick={() => set((c) => ({ ...c, paint: { ...c.paint, color: id, finish: p.finish ?? "gloss", method: "paint" } }))} className="flex flex-col items-center gap-1.5" aria-pressed={on}>
                    <motion.span animate={{ scale: on ? 1.12 : 1, rotate: on ? 12 : 0 }} className={`block h-11 w-11 rounded-full border-2 ${on ? "border-accent" : "border-line"}`} style={{ background: `radial-gradient(circle at 30% 25%, #ffffff66, ${p.hex} 50%, #000 120%)` }} />
                    <span className="text-center text-[10px] leading-tight text-muted">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <label className="flex items-center justify-between gap-3 rounded-2xl p-3 text-sm hairline">
          <span>
            Any colour
            <span className="block text-[11px] text-muted">Match a wrap swatch or your own paint code</span>
          </span>
          <input type="color" value={custom} onChange={(e) => { const v = e.target.value; set((c) => ({ ...c, paint: { ...c.paint, color: `hex:${v}|Custom ${v}` } })); }} className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent" aria-label="Pick any colour" />
        </label>
        <div className="hud-label -mb-3">Popular wrap colours</div>
        <div className="grid grid-cols-4 gap-3">
          {PAINTS.map((p) => {
            const on = config.paint.color === p.id;
            return (
              <button key={p.id} onClick={() => set((c) => ({ ...c, paint: { ...c.paint, color: p.id } }))} className="flex flex-col items-center gap-1.5" aria-pressed={on}>
                <motion.span animate={{ scale: on ? 1.12 : 1, rotate: on ? 12 : 0 }} className={`block h-11 w-11 rounded-full border-2 ${on ? "border-accent" : "border-line"}`} style={{ background: p.hex ? `radial-gradient(circle at 30% 25%, #ffffff66, ${p.hex} 50%, #000 120%)` : "conic-gradient(from 0deg, #1e2a44, #3a4a6a, #1e2a44)" }} />
                <span className="text-center text-[10px] leading-tight text-muted">{p.name}</span>
              </button>
            );
          })}
        </div>
        <div>
          <div className="hud-label mb-2">Finish</div>
          <Seg value={config.paint.finish} options={PAINT_FINISHES.map((x) => ({ v: x.id, l: x.name }))} onChange={(v) => set((c) => ({ ...c, paint: { ...c.paint, finish: v as BuildConfig["paint"]["finish"] } }))} />
        </div>
        <div>
          <div className="hud-label mb-2">Method</div>
          <div className="space-y-2">
            {PAINT_METHODS.map((m) => (
              <Toggle key={m.id} on={config.paint.method === m.id} radio title={m.name} sub={`${usd(m.price[0])}–${usd(m.price[1])} · ${m.note}`} onClick={() => set((c) => ({ ...c, paint: { ...c.paint, method: m.id as "wrap" | "paint" } }))} />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (cat === "height") {
    return (
      <div className="space-y-2">
        {HEIGHTS.map((o) => (
          <Toggle key={o.id} radio on={config.height === o.id} title={o.name} sub={o.id === "stock" ? "No change" : `${usd(o.price[0])}–${usd(o.price[1])} + install ${usd(o.install[0])}–${usd(o.install[1])} · ${o.note}`} onClick={() => set((c) => ({ ...c, height: o.id }))} />
        ))}
        <Note>Lowering changes wheel clearance. Any wheel on a lowered car is marked &ldquo;confirm with a pro&rdquo;.</Note>
      </div>
    );
  }
  if (cat === "brakes") {
    const dia = config.wheel?.dia ?? spec?.oe.dia ?? 18;
    const bbk = BRAKES.find((b) => b.id === "bbk")!;
    const canBbk = dia >= (bbk.minDia ?? 0);
    return (
      <div className="space-y-4">
        <div>
          <div className="hud-label mb-2">Caliper colour</div>
          <div className="flex flex-wrap gap-3">
            {CALIPERS.map((c) => (
              <button key={c.id} onClick={() => set((x) => ({ ...x, brakes: { ...x.brakes, caliper: c.id } }))} className="flex flex-col items-center gap-1" aria-pressed={config.brakes.caliper === c.id}>
                <motion.span animate={{ scale: config.brakes.caliper === c.id ? 1.15 : 1 }} className={`block h-9 w-9 rounded-lg border-2 ${config.brakes.caliper === c.id ? "border-accent" : "border-line"}`} style={{ background: c.hex }} />
                <span className="text-[10px] text-muted">{c.name}</span>
              </button>
            ))}
          </div>
          {!config.wheel && <p className="mt-2 text-[11px] text-muted">Tip: caliper colour shows best with an aftermarket wheel selected.</p>}
        </div>
        <Toggle on={config.brakes.bbk} title={bbk.name} sub={canBbk ? `${usd(bbk.price[0])}–${usd(bbk.price[1])} · ${bbk.note}` : `Needs ≥ ${bbk.minDia} in wheels — you have ${dia} in`} disabled={!canBbk && !config.brakes.bbk} onClick={() => set((c) => ({ ...c, brakes: { ...c.brakes, bbk: !c.brakes.bbk } }))} />
      </div>
    );
  }
  if (cat === "exhaust") {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Toggle radio on={config.exhaust.system === "stock"} title="Factory exhaust" sub="No change" onClick={() => set((c) => ({ ...c, exhaust: { ...c.exhaust, system: "stock" } }))} />
          {EXHAUSTS.map((e) => (
            <Toggle key={e.id} radio on={config.exhaust.system === e.id} title={e.name} sub={`${usd(e.price[0])}–${usd(e.price[1])} · ${e.note}`} onClick={() => set((c) => ({ ...c, exhaust: { ...c.exhaust, system: e.id as BuildConfig["exhaust"]["system"] } }))} />
          ))}
        </div>
        <div>
          <div className="hud-label mb-2">Tip finish (shown on the car)</div>
          <div className="flex flex-wrap gap-3">
            {EXHAUST_TIPS.map((t) => (
              <button key={t.id} onClick={() => set((c) => ({ ...c, exhaust: { ...c.exhaust, tips: t.id } }))} className="flex flex-col items-center gap-1" aria-pressed={config.exhaust.tips === t.id}>
                <motion.span animate={{ scale: config.exhaust.tips === t.id ? 1.12 : 1 }} className={`block h-9 w-9 rounded-full border-2 ${config.exhaust.tips === t.id ? "border-accent" : "border-line"}`} style={{ background: t.id === "titanium" ? "conic-gradient(#6b5aa8,#c78a3a,#3a6fb0,#6b5aa8)" : `radial-gradient(circle at 30% 30%, #fff, ${t.hex} 60%)` }} />
                <span className="max-w-[64px] truncate text-[10px] text-muted">{t.name}</span>
              </button>
            ))}
          </div>
        </div>
        <SoundCheck system={config.exhaust.system} />
        <Link href="/inspiration?cat=exhaust" className="block rounded-xl bg-white/[0.04] p-3 text-xs text-accent">▶ Real clips: exhaust videos for your car →</Link>
      </div>
    );
  }
  if (cat === "lighting") {
    return (
      <div className="space-y-4">
        <div>
          <div className="hud-label mb-2">Tail lights</div>
          <Seg value={config.lighting.tails} options={TAILS.map((t) => ({ v: t.id, l: t.name }))} onChange={(v) => set((c) => ({ ...c, lighting: { ...c.lighting, tails: v } }))} />
        </div>
        <div>
          <div className="hud-label mb-2">Headlights</div>
          <Seg value={config.lighting.heads} options={[{ v: "stock", l: "Clear" }, { v: "tinted", l: "Light smoke" }, { v: "yellow", l: "Yellow" }]} onChange={(v) => set((c) => ({ ...c, lighting: { ...c.lighting, heads: v as "stock" | "tinted" | "yellow" } }))} />
        </div>
        <Toggle on={!!config.lighting.on} title="Lights on" sub="Switch the lamps on to judge tint and colour — best in the night scene" onClick={() => set((c) => ({ ...c, lighting: { ...c.lighting, on: !c.lighting.on } }))} />
        <div>
          <div className="hud-label mb-2">Underglow</div>
          <div className="flex flex-wrap gap-2">
            {[[null, "Off"], ["#ff5a1f", "Orange"], ["#2a7bff", "Blue"], ["#a04bff", "Purple"], ["#19e68c", "Green"], ["#ffffff", "White"], ["#ff2a4a", "Red"]].map(([hex, l]) => (
              <button key={l} onClick={() => set((c) => ({ ...c, lighting: { ...c.lighting, glow: hex } }))} aria-pressed={(config.lighting.glow ?? null) === hex} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] ${(config.lighting.glow ?? null) === hex ? "bg-white text-black" : "bg-white/5 text-muted hover:text-ink"}`}>{hex && <span className="h-2.5 w-2.5 rounded-full" style={{ background: hex }} />}{l}</button>
            ))}
          </div>
        </div>
        <Note>{LIGHTING.map((l) => `${l.name}: ${usd(l.price[0])}–${usd(l.price[1])}. ${l.note}.`).join(" ")}</Note>
      </div>
    );
  }
  if (cat === "interior") {
    return (
      <div className="space-y-4">
        <div className="hud-label">Leather colour (open-top reference body shows the cabin)</div>
        <div className="grid grid-cols-3 gap-3">
          {LEATHERS.map((l) => (
            <button key={l.id} onClick={() => set((c) => ({ ...c, interior: { leather: l.id } }))} className="flex flex-col items-center gap-1.5" aria-pressed={config.interior.leather === l.id}>
              <motion.span animate={{ scale: config.interior.leather === l.id ? 1.12 : 1 }} className={`block h-11 w-11 rounded-xl border-2 ${config.interior.leather === l.id ? "border-accent" : "border-line"}`} style={{ background: l.hex || "linear-gradient(135deg,#8e1a16,#2a2b2f)" }} />
              <span className="text-[10px] text-muted">{l.name}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  // tint
  return (
    <div className="space-y-2">
      {TINTS.map((o) => (
        <Toggle key={o.id} radio on={config.tint === o.id} title={o.name} sub={o.vlt === null ? "Factory glass" : `${usd(o.price[0])}–${usd(o.price[1])} · ${o.vlt < 70 ? "below NY front-side limit (70%)" : "NY-legal on front sides"}`} onClick={() => set((c) => ({ ...c, tint: o.id }))} />
      ))}
      <Note>
        <Term k="vlt">VLT</Term> laws vary by state. We show New York&apos;s rule by default; your shop should confirm.
      </Note>
    </div>
  );
}

function FitDetail() {
  const spec = useSpec();
  const car = useStore((s) => s.car);
  const config = useStore((s) => s.config);
  if (!config.wheel) return null;
  const w = WHEELS.find((x) => x.id === config.wheel!.id)!;
  const f = wheelFit(w, config.wheel.dia, spec, car?.trim, config.height);
  return (
    <div className="rounded-xl bg-black/30 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-xs">{f.variant ? `${f.variant.dia}x${f.variant.width} ET${f.variant.offset} · ${f.variant.bolt}` : "—"}</span>
        <FitBadge status={f.status} size="sm" />
      </div>
      <div className="space-y-1 text-[11px]">
        {f.checks.map((c) => (
          <div key={c.label} className="flex items-center gap-2">
            <span className={c.ok === true ? "text-ok" : c.ok === false ? "text-bad" : "text-warn"}>{c.ok === true ? "✓" : c.ok === false ? "✕" : "?"}</span>
            <span className="w-24 text-muted">{c.term ? <Term k={c.term}>{c.label}</Term> : c.label}</span>
            <span className="truncate font-mono">{c.part}</span>
            <span className="ml-auto truncate text-dim">{c.mine}</span>
          </div>
        ))}
        {!f.checks.length && <Link href="/garage" className="text-accent">Add your car to run fitment checks →</Link>}
      </div>
    </div>
  );
}

function Toggle({ on, title, sub, onClick, radio, disabled }: { on: boolean; title: string; sub?: string; onClick: () => void; radio?: boolean; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition disabled:opacity-40 ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
      <span className={`relative flex h-5 w-9 shrink-0 items-center rounded-full transition ${radio ? "w-5 justify-center" : ""} ${on ? "bg-accent" : "bg-white/10"}`}>
        {radio ? on && <Check size={12} className="text-black" /> : <motion.span layout className="h-4 w-4 rounded-full bg-white shadow" style={{ marginLeft: on ? 18 : 2 }} />}
      </span>
      <span>
        <span className="block text-sm">{title}</span>
        {sub && <span className="block text-[11px] text-muted">{sub}</span>}
      </span>
    </button>
  );
}

function Seg({ value, options, onChange }: { value: string; options: { v: string; l: string }[]; onChange: (v: string) => void }) {
  return (
    <div className="flex rounded-full p-1 hairline">
      {options.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className="relative flex-1 rounded-full px-2 py-1.5 text-xs">
          {value === o.v && <motion.span layoutId={`seg-${options.map((x) => x.v).join("")}`} className="absolute inset-0 rounded-full bg-white" />}
          <span className={`relative ${value === o.v ? "text-black" : "text-muted"}`}>{o.l}</span>
        </button>
      ))}
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-white/[0.03] p-3 text-[11px] leading-relaxed text-muted">{children}</p>;
}

/* first-visit coach marks */
function Coach({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const tips = [
    { t: "Pick what to change", d: "Paint, wheels, stance, aero and more live in the dock along the bottom. Changes render on your car instantly.", pos: "bottom-32 left-1/2 -translate-x-1/2" },
    { t: "Your garage sheet", d: "The left side always shows what's on the car, whether each part fits, and the running price.", pos: "left-6 top-72" },
    { t: "Save builds, then reveal", d: "Save as many builds of this car as you like and flip between them under the car. Hit Reveal to unveil one, Quote to price it.", pos: "bottom-32 right-6" },
  ];
  const tip = tips[i];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-40 bg-black/40">
      <motion.div key={i} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`absolute w-72 rounded-2xl bg-white p-4 text-black shadow-2xl ${tip.pos}`}>
        <div className="font-mono text-[10px] text-black/50">
          {i + 1} / {tips.length}
        </div>
        <div className="mt-1 font-medium">{tip.t}</div>
        <p className="mt-1 text-sm text-black/70">{tip.d}</p>
        <div className="mt-3 flex justify-between">
          <button onClick={onDone} className="text-xs text-black/50">
            Skip
          </button>
          <button onClick={() => (i < tips.length - 1 ? setI(i + 1) : onDone())} className="rounded-full bg-black px-3 py-1.5 text-xs text-white">
            {i < tips.length - 1 ? "Next" : "Start building"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SaveDialog({ onClose, onSave }: { onClose: () => void; onSave: (name: string) => void }) {
  const car = useStore((s) => s.car);
  const [name, setName] = useState(car ? `${car.model} build` : "My build");
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.form initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); onSave(name); }} className="glass w-full max-w-sm rounded-3xl p-6">
        <div className="font-display text-lg">Save build</div>
        <p className="mt-1 text-xs text-muted">Saved on this device. Accounts and cloud sync come with sign-in.</p>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="mt-4 w-full rounded-xl border border-line bg-black/40 px-3 py-3 text-sm outline-none focus:border-accent" aria-label="Build name" />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm text-muted">
            Cancel
          </button>
          <button className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">Save</button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function Compare({ current, onClose, onLoad }: { current: BuildConfig; onClose: () => void; onLoad: (c: BuildConfig) => void }) {
  const saved = useStore((s) => s.saved);
  const spec = useSpec();
  const car = useStore((s) => s.car);
  const [id, setId] = useState(saved[0]?.id);
  const other = saved.find((s) => s.id === id);
  const cols = [
    { name: "Current", c: current },
    { name: other?.name ?? "—", c: other?.config ?? STOCK },
  ].map((x) => {
    const L = lineItems(x.c, spec, car?.trim);
    return { ...x, L, t: totals(L), f: fitSummary(L) };
  });
  const cats = CATEGORIES.map((c) => c.id);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md" onClick={onClose}>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={(e) => e.stopPropagation()} className="glass max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="font-display text-xl">Compare</div>
          <div className="flex items-center gap-2">
            <select value={id} onChange={(e) => setId(e.target.value)} className="rounded-full border border-line bg-black/40 px-3 py-1.5 text-xs" aria-label="Saved build">
              {saved.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button onClick={onClose} className="rounded-full p-2 hairline" aria-label="Close">
              <X size={14} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-[110px_1fr_1fr] gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm">
          <div className="bg-bg2 p-3" />
          {cols.map((c) => (
            <div key={c.name} className="bg-bg2 p-3 font-medium">
              {c.name}
            </div>
          ))}
          {cats.map((k) => (
            <div key={k} className="contents">
              <div className="bg-bg2 p-3 text-xs text-muted">{CATEGORIES.find((c) => c.id === k)!.label}</div>
              {cols.map((c) => (
                <div key={c.name} className="bg-bg2 p-3 text-xs">
                  {c.L.filter((l) => l.cat === k).map((l) => l.name).join(", ") || <span className="text-dim">Factory</span>}
                </div>
              ))}
            </div>
          ))}
          <div className="bg-bg2 p-3 text-xs text-muted">Fit</div>
          {cols.map((c) => (
            <div key={c.name} className="bg-bg2 p-3">
              <FitBadge status={c.f.worst} size="sm" />
            </div>
          ))}
          <div className="bg-bg2 p-3 text-xs text-muted">Est. total</div>
          {cols.map((c, i) => (
            <div key={c.name} className={`bg-bg2 p-3 font-mono ${cols[i].t.high <= cols[1 - i].t.high ? "text-ok" : ""}`}>
              {usd(c.t.low)}–{usd(c.t.high)}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {other && (
            <button onClick={() => onLoad(other.config)} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">
              <Sparkles size={14} /> Show &ldquo;{other.name}&rdquo; in 3D
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}



/* ───────── Wheels: every brand, filterable ───────── */
function WheelsPanel({ config, set, canSwap }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; canSwap: boolean }) {
  const spec = useSpec();
  const car = useStore((s) => s.car);
  const brands = useMemo(() => [...new Set(WHEELS.map((w) => w.brand))], []);
  const [brand, setBrand] = useState<string>("All");
  const [q, setQ] = useState("");
  const [fitOnly, setFitOnly] = useState(false);
  const sel = config.wheel ? WHEELS.find((w) => w.id === config.wheel!.id) : undefined;
  const real = useWheelModels();
  const list = WHEELS.filter((w) => (brand === "All" || w.brand === brand) && `${w.brand} ${w.model}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => Number(!!real[b.id]) - Number(!!real[a.id]));
  return (
    <div className="space-y-4">
      {!canSwap && <Note>This 3D model has its wheels merged into the body, so new wheels can&rsquo;t be swapped on it. Pick another model with &ldquo;Change model&rdquo; at the top left.</Note>}
      <button onClick={() => set((c) => ({ ...c, wheel: null }))} className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left text-sm transition ${!config.wheel ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
        Factory wheels {!config.wheel && <Check size={14} className="text-accent" />}
      </button>
      <div className="flex items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${WHEELS.length} wheels`} className="min-w-0 flex-1 rounded-full bg-white/5 px-3 py-2 text-xs outline-none hairline placeholder:text-dim focus:bg-white/10" />
        <button onClick={() => setFitOnly((f) => !f)} className={`shrink-0 rounded-full px-3 py-2 text-[11px] ${fitOnly ? "bg-ok/15 text-ok" : "text-muted hairline"}`}>Fits my car</button>
      </div>
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {["All", ...brands].map((b) => (
          <button key={b} onClick={() => setBrand(b)} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] transition ${brand === b ? "bg-white text-black" : "bg-white/5 text-muted hover:text-ink"}`}>{b}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {list.map((w, i) => {
          const dia = spec ? w.sizes.reduce((a, b) => (Math.abs(b - spec.oe.dia) < Math.abs(a - spec.oe.dia) ? b : a)) : w.sizes[0];
          const fit = wheelFit(w, dia, spec, car?.trim);
          if (fitOnly && fit.status === "nofit") return null;
          const on = config.wheel?.id === w.id;
          return (
            <motion.button
              key={w.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 12) * 0.025 }}
              whileHover={{ y: -3 }}
              onClick={() => set((c) => ({ ...c, wheel: { id: w.id, dia: c.wheel?.id === w.id ? c.wheel.dia : dia, finish: c.wheel?.id === w.id ? c.wheel.finish : w.finishes[0].id }, tire: c.tire ?? "michelin-psas4" }))}
              className={`group relative flex flex-col items-center rounded-2xl border p-3 text-center transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}
              aria-pressed={on}
            >
              <div className="transition-transform duration-700 group-hover:rotate-[72deg]">
                <WheelThumb id={w.id} design={w.design} color={w.finishes[0].hex === "#0e0e10" || w.finishes[0].hex === "#141416" ? "#55575d" : w.finishes[0].hex} size={64} />
              </div>
              <div className="mt-2 text-[10px] uppercase tracking-wider text-muted">{w.brand}</div>
              <div className="text-xs font-medium leading-tight">{w.model}</div>
              <div className="mt-0.5 text-[10px] text-dim">{w.construction} · {w.sizes[0]}–{w.sizes[w.sizes.length - 1]}&quot;</div>
              <div className="mt-1 text-[10px] tabular-nums text-accent2">from {usd(Math.min(...Object.values(w.priceByDia)) * 4)}/set</div>
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full" title={fit.reason} style={{ background: FIT_COLOR[fit.status] }} />
              {real[w.id] && <span className="absolute left-2 top-2 rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-semibold text-accent">REAL 3D</span>}
            </motion.button>
          );
        })}
      </div>
      {sel && config.wheel && (
        <motion.div key={sel.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="sticky bottom-0 space-y-4 rounded-2xl border border-line bg-[#101115]/95 p-4 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">{sel.brand} {sel.model}</div>
              <div className="text-[11px] text-muted">{sel.construction} · {sel.blurb}</div>
            </div>
            <Link href={`/parts/${sel.id}`} className="text-[11px] text-accent">Details</Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sel.sizes.map((d) => {
              const fr = wheelFit(sel, d, spec, car?.trim);
              const on = config.wheel!.dia === d;
              return (
                <button key={d} onClick={() => set((c) => ({ ...c, wheel: { ...c.wheel!, dia: d } }))} className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs tabular-nums transition ${on ? "border-accent bg-accent text-black" : "border-line hover:border-line2"}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: on ? "#000" : FIT_COLOR[fr.status] }} />
                  {d}&quot;
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3">
            {sel.finishes.map((fi) => (
              <button key={fi.id} onClick={() => set((c) => ({ ...c, wheel: { ...c.wheel!, finish: fi.id } }))} className="flex flex-col items-center gap-1" aria-pressed={config.wheel!.finish === fi.id}>
                <motion.span animate={{ scale: config.wheel!.finish === fi.id ? 1.12 : 1 }} className={`block h-8 w-8 rounded-full border-2 ${config.wheel!.finish === fi.id ? "border-accent" : "border-transparent"}`} style={{ background: `radial-gradient(circle at 30% 30%, #fff8, ${fi.hex} 55%)`, boxShadow: fi.lip ? `inset 0 0 0 3px ${fi.lip}` : undefined }} />
                <span className="max-w-[64px] truncate text-[10px] text-muted">{fi.name}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ───────── Aero: by slot, real brands that list your car first ───────── */
const SLOTS: { slot: "lip" | "skirts" | "diffuser" | "wing"; label: string }[] = [
  { slot: "lip", label: "Front lip / splitter" },
  { slot: "skirts", label: "Side skirts" },
  { slot: "diffuser", label: "Rear diffuser" },
  { slot: "wing", label: "Spoiler / wing" },
];
type LibPart = { id: string; brand: string; name: string; price_from: number | null; price_to: number | null; image: string | null; url: string | null; vehicle: string | null; fit?: "fits" | "check" | "no"; render?: { slot?: string; wing?: string; carbon?: string } | null };
function AeroPanel({ config, set }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const builtIn = useMemo(() => aeroFor(car?.make, car?.model), [car?.make, car?.model]);
  const [lib, setLib] = useState<LibPart[] | null>(null);
  useEffect(() => {
    let off = false;
    fetch(`/api/parts?cat=aero&limit=300${car ? `&vehicle=${encodeURIComponent(`${car.make} ${car.model}`)}` : ""}`).then((r) => r.json()).then((j) => !off && setLib(j.items ?? [])).catch(() => !off && setLib([]));
    return () => { off = true; };
  }, [car?.make, car?.model]);
  const isOn = (slot: string) => (slot === "wing" ? config.aero.wing !== "none" : config.aero[slot as "lip" | "skirts" | "diffuser"]);
  const choose = (slot: "lip" | "skirts" | "diffuser" | "wing", id: string | null, wing?: string, meta?: LibPart) =>
    set((c) => {
      const p = id ? AERO_PRODUCTS.find((x) => x.id === id) : undefined;
      const picks = { ...(c.aero.picks ?? {}), [slot]: id ?? undefined };
      const partMeta = meta && id ? { ...(c.partMeta ?? {}), [id]: { brand: meta.brand, name: meta.name, low: meta.price_from, high: meta.price_to, url: meta.url, image: meta.image } } : c.partMeta;
      if (slot === "wing") return { ...c, partMeta, aero: { ...c.aero, picks, wing: id ? ((wing ?? p?.wing ?? "gtwing") as BuildConfig["aero"]["wing"]) : "none" } };
      return { ...c, partMeta, aero: { ...c.aero, picks, [slot]: !!id } };
    });
  type Item = { id: string; brand: string; name: string; low?: number | null; high?: number | null; image?: string | null; fits: boolean; wing?: string; meta?: LibPart };
  const itemsFor = (slot: string): Item[] => {
    const fromLib = (lib ?? []).filter((p) => p.render?.slot === slot).map((p) => ({ id: p.id, brand: p.brand, name: p.name, low: p.price_from, high: p.price_to, image: p.image, fits: p.fit === "fits", wing: p.render?.wing, meta: p }));
    const fromBuiltIn = builtIn.filter((p) => p.slot === slot).map((p) => ({ id: p.id, brand: p.brand, name: p.name, low: p.price[0], high: p.price[1], image: null, fits: !!p.listed, wing: p.wing }));
    return [...fromLib, ...fromBuiltIn].sort((x, y) => Number(y.fits) - Number(x.fits) || Number(!!y.image) - Number(!!x.image));
  };
  return (
    <div className="space-y-5">
      {SLOTS.map(({ slot, label }) => {
        const list = itemsFor(slot);
        const pick = config.aero.picks?.[slot];
        return (
          <div key={slot}>
            <div className="mb-2 flex items-center justify-between">
              <div className="hud-label">{label} <span className="text-white/35">· {list.length}</span></div>
              {isOn(slot) && <button onClick={() => choose(slot, null)} className="text-[11px] text-muted hover:text-ink">Remove</button>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {list.slice(0, 12).map((p) => {
                const on = pick === p.id && isOn(slot);
                return (
                  <button key={p.id} onClick={() => choose(slot, on ? null : p.id, p.wing, p.meta)} className={`group overflow-hidden rounded-2xl border text-left transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-white">
                      {p.image ? <img src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-2 transition group-hover:scale-105" /> : <AeroShape slot={slot} wing={p.wing} />}
                      {p.fits && <span className="absolute left-1.5 top-1.5 rounded-full bg-ok/90 px-1.5 py-0.5 text-[9px] font-semibold text-black">Fits your car</span>}
                      {on && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-semibold text-black">On car</span>}
                    </div>
                    <div className="p-2.5">
                      <div className="truncate text-[9.5px] uppercase tracking-wider text-muted">{p.brand}</div>
                      <div className="line-clamp-2 min-h-[30px] text-[11.5px] leading-tight">{p.name}</div>
                      <div className="mt-1 text-[11px] tabular-nums text-accent2">{p.low ? `${usd(p.low)}${p.high && p.high !== p.low ? `–${usd(p.high)}` : ""}` : "See retailer"}</div>
                      <div className="mt-1 text-[10px] leading-tight text-ok/90">{aeroEffect(slot, p.wing)} <span className="text-white/30">est.</span></div>
                    </div>
                  </button>
                );
              })}
              {lib === null && <div className="col-span-2 text-xs text-muted">Loading the parts library…</div>}
            </div>
          </div>
        );
      })}
      <div>
        <div className="hud-label mb-2">Trim pieces</div>
        <Seg value={config.aero.trim} options={[{ v: "stock", l: "Factory" }, { v: "carbon", l: "Carbon" }, { v: "black", l: "Gloss black" }]} onChange={(v) => set((c) => ({ ...c, aero: { ...c.aero, trim: v as BuildConfig["aero"]["trim"] } }))} />
      </div>
      <Note>Picking a part fits it to your car&rsquo;s measured body and flies the camera there. The 3D shape is representative of the part type (splitter, ducktail, swan-neck…); the photo and specs are the real product — confirm the part number for your year before buying.</Note>
    </div>
  );
}

/** Product-type silhouette when a part has no photo yet. */
function AeroShape({ slot, wing }: { slot: string; wing?: string }) {
  const d = slot === "lip" ? "M8 34 L 92 34 L 86 40 L 14 40 Z M10 30 Q 50 22 90 30" : slot === "skirts" ? "M6 34 L 94 30 L 94 36 L 6 40 Z" : slot === "diffuser" ? "M10 26 L 90 26 L 84 40 L 16 40 Z M30 26 L 26 40 M50 26 L50 40 M70 26 L 74 40" : wing === "ducktail" ? "M10 36 Q 60 34 90 22 L 92 30 Q 60 40 10 40 Z" : wing === "swan" ? "M8 16 L 92 16 L 92 22 L 8 22 Z M30 22 Q 26 32 34 40 M70 22 Q 66 32 74 40" : wing === "trunklip" ? "M10 36 Q 50 34 90 30 L 90 34 Q 50 40 10 40 Z" : "M8 14 L 92 14 L 92 20 L 8 20 Z M32 20 L 32 40 M68 20 L 68 40";
  return <svg viewBox="0 0 100 50" className="h-1/2 w-3/4" fill="#1b1b20" stroke="#1b1b20" strokeWidth="1.6" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

/* ── exhaust: simulated note + what changes ── */
function SoundCheck({ system }: { system: string }) {
  const car = useStore((s) => s.car);
  const eng = engineFor(car?.make, car?.model);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => stopExhaust(), []);
  const play = (sys: string) => { if (playing === sys) { stopExhaust(); return; } setPlaying(sys); playExhaust(sys, eng, () => setPlaying(null)); };
  const g = EXHAUST_GAIN[system] ?? EXHAUST_GAIN.stock;
  const gain = eng?.turbo === false ? g.na : g.turbo;
  if (eng?.ev) return <div className="rounded-xl bg-white/[0.04] p-3 text-xs text-muted">Electric car — no exhaust note to simulate.</div>;
  return (
    <div className="rounded-2xl border border-line p-3.5">
      <div className="flex items-center justify-between"><div className="hud-label">Sound check · simulated</div><span className="text-[10px] text-muted">{eng ? `${eng.cyl}-cyl ${eng.turbo ? "turbo" : "NA"}` : "generic 4-cyl"}</span></div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(["stock", system] as string[]).filter((x, i, a) => a.indexOf(x) === i).map((sys) => (
          <button key={sys} onClick={() => play(sys)} className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${playing === sys ? "bg-accent text-black" : "bg-white/[0.06] hover:bg-white/10"}`}>
            {playing === sys ? <Square size={13} /> : <Play size={13} />}
            <span><span className="block font-semibold">{sys === "stock" ? "Factory" : "This system"}</span><span className="opacity-70">Rev to redline</span></span>
          </button>
        ))}
      </div>
      {playing && (
        <div className="mt-3 flex h-8 items-end gap-[3px]">
          {Array.from({ length: 36 }).map((_, i) => (
            <motion.span key={i} className="w-full rounded-sm bg-accent" animate={{ height: ["15%", `${30 + ((i * 37) % 70)}%`, "20%"] }} transition={{ repeat: Infinity, duration: 0.35 + ((i * 13) % 10) / 25, ease: "easeInOut" }} />
          ))}
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[["Loudness", g.db ? `+${g.db} dB` : "Factory"], ["Power", gain[1] ? `+${gain[0]}–${gain[1]}%` : "—"], ["Weight", system === "titanium" ? "−8 to −14 kg" : system === "catback" ? "−2 to −6 kg" : "—"]].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-white/[0.04] px-1 py-2"><div className="font-mono text-[13px]">{v}</div><div className="text-[9.5px] text-muted">{k}</div></div>
        ))}
      </div>
      <p className="mt-2.5 text-[10.5px] leading-relaxed text-muted">A synthesised note based on your engine layout and the system type — it shows the character (deeper, louder, raspier), not a recording of a specific brand. Use the real clips below before you buy.</p>
    </div>
  );
}

/* ── engine & power: bolt-ons with estimated gains ── */
function PowerPanel({ config, set }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const eng = engineFor(car?.make, car?.model);
  const mods = config.power ?? [];
  const est = estimate(eng, mods, config.exhaust.system);
  const toggle = (id: string) => set((c) => ({ ...c, power: (c.power ?? []).includes(id) ? (c.power ?? []).filter((x) => x !== id) : [...(c.power ?? []), id] }));
  if (eng?.ev) return <div className="rounded-xl bg-white/[0.04] p-4 text-sm text-muted">Electric drivetrain — bolt-on engine parts don&rsquo;t apply. Look at wheels, tyres, suspension and brakes instead.</div>;
  const max = eng ? eng.hp * 1.75 : 175;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line p-3.5">
        <div className="flex items-center justify-between"><div className="hud-label">Estimated output</div><span className="text-[10px] text-muted">{eng ? `${eng.cyl}-cyl ${eng.turbo ? "turbo" : "naturally aspirated"}` : "add a supported car for hp figures"}</span></div>
        {[["Factory", eng?.hp ?? 100, eng ? `${eng.hp} hp · ${eng.tq} lb-ft` : "100%"], ["This build", est.hp ?? 100 + (est.pct[0] + est.pct[1]) / 2, eng ? `${est.hp} hp · ${est.tq} lb-ft` : `+${est.pct[0]}–${est.pct[1]}%`]].map(([k, v, label], i) => (
          <div key={k as string} className="mt-3">
            <div className="flex justify-between text-[11px]"><span className="text-muted">{k}</span><span className={`font-mono ${i ? "text-accent" : ""}`}>{label}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/[0.06]"><motion.div className={`h-full rounded-full ${i ? "bg-accent" : "bg-white/40"}`} animate={{ width: `${Math.min(100, ((v as number) / max) * 100)}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} /></div>
          </div>
        ))}
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted">{est.pct[1] > 0 ? `About +${est.pct[0]}–${est.pct[1]}% at the crank${est.addHp ? ` (+${est.addHp[0]}–${est.addHp[1]} hp)` : ""}. ` : ""}Typical dyno ranges for these parts on {eng?.turbo === false ? "naturally aspirated" : "turbocharged"} engines — real results depend on the exact product, fuel and tune.</p>
      </div>
      <div className="space-y-2">
        {POWER_MODS.filter((m) => !(m.turboOnly && eng && !eng.turbo)).map((m) => {
          const g = eng?.turbo === false ? m.na : m.turbo;
          const on = mods.includes(m.id);
          const needsTune = m.needs === "tune" && on && !mods.includes("tune");
          return (
            <button key={m.id} onClick={() => toggle(m.id)} aria-pressed={on} className={`w-full rounded-2xl border p-3 text-left transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
              <div className="flex items-start justify-between gap-3">
                <div><div className="text-[13px] font-semibold">{m.name}</div><div className="mt-0.5 text-[11px] text-muted">{m.what}</div></div>
                <span className="shrink-0 rounded-md bg-white/[0.07] px-2 py-1 font-mono text-[11px] text-accent">{g[1] ? `+${g[0]}–${g[1]}%` : "support"}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted"><span>{usd(m.price[0])}–{usd(m.price[1])}</span><span>Install {m.hours} · {usd(m.install[0])}–{usd(m.install[1])}</span></div>
              <div className="mt-1 text-[10.5px] text-white/45">{m.brands}</div>
              <div className={`mt-1 text-[10.5px] ${needsTune ? "text-warn" : "text-white/45"}`}>{needsTune ? "Needs an ECU tune to run properly — add one above." : m.note}</div>
            </button>
          );
        })}
      </div>
      <Link href="/parts?cat=engine" className="block rounded-xl bg-white/[0.04] p-3 text-xs text-accent">Find exact products for your car, with live specs →</Link>
    </div>
  );
}

/* ── carbon body panels ── */
function CarbonPanel({ config, set }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const on = config.carbon ?? [];
  const [avail, setAvail] = useState<string[] | null>(null);
  const [lib, setLib] = useState<LibPart[]>([]);
  useEffect(() => { const t = setInterval(() => { const p = (window as unknown as { __panels?: string[] }).__panels; if (p) setAvail(p); }, 800); return () => clearInterval(t); }, []);
  useEffect(() => {
    let off = false;
    fetch(`/api/parts?cat=aero&limit=300${car ? `&vehicle=${encodeURIComponent(`${car.make} ${car.model}`)}` : ""}`).then((r) => r.json()).then((j) => !off && setLib((j.items ?? []).filter((p: LibPart) => p.render?.carbon))).catch(() => {});
    return () => { off = true; };
  }, [car?.make, car?.model]);
  const toggle = (id: string, meta?: LibPart) => set((x) => {
    const cur = x.carbon ?? [];
    const partMeta = meta ? { ...(x.partMeta ?? {}), [`carbon:${id}`]: { brand: meta.brand, name: meta.name, low: meta.price_from, high: meta.price_to, url: meta.url, image: meta.image } } : x.partMeta;
    return { ...x, partMeta, carbon: cur.includes(id) ? cur.filter((y) => y !== id) : [...cur, id] };
  });
  return (
    <div>
      <div className="hud-label mb-2">Carbon body panels</div>
      <div className="grid grid-cols-2 gap-2">
        {CARBON_PARTS.map((c) => {
          const shown = !avail || avail.includes(c.id);
          const brandParts = lib.filter((p) => p.render?.carbon === c.id).sort((x, y) => Number(y.fit === "fits") - Number(x.fit === "fits") || Number(!!y.image) - Number(!!x.image));
          const hero = brandParts.find((p) => p.image);
          const isOn = on.includes(c.id);
          return (
            <button key={c.id} onClick={() => toggle(c.id, brandParts[0])} className={`overflow-hidden rounded-2xl border text-left transition ${isOn ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
              <div className="relative flex aspect-[4/3] items-center justify-center bg-[radial-gradient(circle_at_30%_30%,#3a3a40,#121215)]">
                {hero?.image ? <img src={hero.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <span className="text-[11px] uppercase tracking-[0.2em] text-white/40">{c.id}</span>}
                {isOn && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-semibold text-black">On car</span>}
              </div>
              <div className="p-2.5">
                <div className="text-[11.5px] font-semibold">{c.name}</div>
                <div className="text-[10.5px] text-muted">{brandParts.length ? `${brandParts.length} brand option${brandParts.length > 1 ? "s" : ""}` : c.weight}{shown ? "" : " · priced, not drawn here"}</div>
                <div className="mt-1 text-[11px] tabular-nums text-accent2">{usd(c.price[0])}–{usd(c.price[1])}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
