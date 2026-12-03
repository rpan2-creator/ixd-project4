"use client";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Camera, Car, Check, ChevronLeft, Columns2, Download, Info, Moon, Redo2, RotateCcw, Save, Share2, Sparkles, Sun, Undo2, Warehouse, X } from "lucide-react";
import { AERO, AERO_PRODUCTS, BRAKES, aeroFor, makePaints, CALIPERS, CATEGORIES, Category, EXHAUSTS, EXHAUST_TIPS, HEIGHTS, LEATHERS, LIGHTING, PAINTS, PAINT_FINISHES, PAINT_METHODS, TAILS, TIRES, TINTS, WHEELS } from "@/lib/catalog";
import { BuildConfig, FIT_COLOR, STOCK, decodeConfig, encodeConfig, fitSummary, lineItems, recommendTire, totals, usd, wheelFit } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import type { SceneCar, SceneHandle } from "@/components/three/CarScene";
import type { CarAnalysis } from "@/components/three/analyze";
import type { ModelAnalysis } from "@/lib/models";
import { useCarModel } from "@/lib/useCarModel";
import { ModelPicker, ModelStatus } from "@/components/ModelPicker";
import { CAMS, type CamPreset, type SceneMode } from "@/components/three/cams";
import { RimIcon } from "@/components/RimIcon";
import { FitBadge, Term, Ticker, useHydrated } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

const CAT_ICON: Record<Category, string> = { wheels: "◎", tires: "◉", aero: "◢", paint: "◐", height: "↧", exhaust: "≋", lighting: "✦", interior: "▣", brakes: "◍", tint: "▤" };

export function Studio({ topOffset = 0 }: { topOffset?: number }) {
  const carForModel = useStore((s) => s.car);
  const setCarState = useStore((s) => s.setCar);
  const { state: ms, importUid, choose } = useCarModel(carForModel);
  const [hintsOverride, setHintsOverride] = useState<Record<string, ModelAnalysis>>({});
  const [modelOpen, setModelOpen] = useState(false);
  const [analysis, setAnalysis] = useState<CarAnalysis | null>(null);
  const [modelErr, setModelErr] = useState(false);
  const readyModel = ms.status === "ready" && !modelErr ? ms.model : null;
  const specTire = useSpec()?.oe.tire;
  const sceneCar = useMemo<SceneCar | null>(
    () => (readyModel?.glb_url ? { url: readyModel.glb_url, hints: hintsOverride[readyModel.id] ?? readyModel.analysis, tire: specTire, onReady: setAnalysis, onError: () => setModelErr(true) } : null),
    [readyModel, hintsOverride, specTire],
  );
  useEffect(() => setModelErr(false), [readyModel?.id]);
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
  const [panel, setPanel] = useState(true);
  const [mode, setMode] = useState<SceneMode>("studio");
  const [cam, setCam] = useState<CamPreset>("hero");
  const [compare, setCompare] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const scene = useRef<SceneHandle>(null);
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 900);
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
    const camFor: Partial<Record<Category, CamPreset>> = { wheels: "wheel", tires: "wheel", brakes: "wheel", aero: "rear", paint: "hero", height: "side", tint: "front", exhaust: "rear", lighting: "rear", interior: "top" };
    if (camFor[c]) goto(camFor[c]!);
  };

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

  if (!h) return <div className="h-[100svh] bg-[#060608]" />;

  return (
    <div className="relative h-[100svh] overflow-hidden bg-[#060608]">
      {/* 3D viewport */}
      <CarScene ref={scene} config={config} mode={mode} hotspots onHotspot={pickCat} className="absolute inset-0" initial="hero" focalX={panel && wide ? -1.1 : 0} car={sceneCar} noDemo={!!car && (ms.status === "loading" || ms.status === "idle" || ms.status === "importing" || (ms.status === "ready" && !modelErr))} />
      <AnimatePresence>
        {car && (ms.status === "loading" || ms.status === "idle" || ms.status === "importing" || (ms.status === "ready" && !analysis && !modelErr)) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center text-center">
              <div className="relative h-24 w-24">
                <span className="absolute inset-0 rounded-full border border-white/10" />
                <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-accent" style={{ animationDuration: "1.1s" }} />
                <span className="absolute inset-3 animate-spin rounded-full border border-transparent border-b-white/40" style={{ animationDuration: "1.8s", animationDirection: "reverse" }} />
              </div>
              <div className="font-display mt-6 text-2xl">Building your {car.model}</div>
              <div className="mt-2 max-w-xs text-xs text-muted">
                {ms.status === "importing" ? `First time anyone opened a ${car.year} ${car.make} ${car.model} — importing its 3D model into the library (about 10 s). Next time it opens instantly.` : ms.status === "ready" ? "Loading the model and fitting wheels, paint and glass…" : "Finding your car's 3D model…"}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* top-left: car + reference notice */}
      <div className="pointer-events-none absolute left-4 z-10 max-w-sm md:left-6" style={{ top: 80 + topOffset }}>
        <div className="pointer-events-auto">
          {car ? (
            <Link href="/garage" className="group flex items-center gap-2" data-cursor="hover">
              <span className={`h-2 w-2 rounded-full ${spec ? "bg-ok" : "bg-warn"}`} />
              <span className="font-display text-lg leading-tight md:text-2xl">
                {car.year} {car.make} <span className="text-accent">{car.model}</span>
              </span>
            </Link>
          ) : (
            <Link href="/garage" className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm" data-cursor="hover">
              <Car size={14} className="text-warn" /> Add your car to check fitment <ArrowRight size={13} />
            </Link>
          )}
          <ModelStatus state={ms} analysis={analysis} error={modelErr} hasCar={!!car} onOpen={() => setModelOpen(true)} />
        </div>
      </div>

      {/* top-right: view controls */}
      <div className="absolute right-4 z-10 flex flex-col items-end gap-2 md:right-6" style={{ top: 80 + topOffset }}>
        <div className="glass flex rounded-full p-1">
          {(["hero", "side", "rear", "wheel", "top"] as CamPreset[]).map((p) => (
            <button key={p} onClick={() => goto(p)} className="relative rounded-full px-2.5 py-1.5 text-[11px]" data-cursor="hover">
              {cam === p && <motion.span layoutId="cam" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${cam === p ? "text-black" : "text-muted"}`}>{CAMS[p].label}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="glass flex rounded-full p-1">
            {([
              ["studio", Warehouse, "Studio"],
              ["showroom", Sun, "Showroom"],
              ["night", Moon, "Night"],
            ] as const).map(([m, Icon, l]) => (
              <button key={m} onClick={() => setMode(m)} title={l} aria-label={l} className={`rounded-full p-2 transition ${mode === m ? "bg-white text-black" : "text-muted hover:text-ink"}`}>
                <Icon size={14} />
              </button>
            ))}
          </div>
          <div className="glass flex rounded-full p-1">
            <IconBtn label="Undo (⌘Z)" onClick={undo} disabled={!past}>
              <Undo2 size={14} />
            </IconBtn>
            <IconBtn label="Redo (⇧⌘Z)" onClick={redo} disabled={!future}>
              <Redo2 size={14} />
            </IconBtn>
            <IconBtn label="Reset to factory" onClick={() => { reset(); notify("Reset to factory"); }}>
              <RotateCcw size={14} />
            </IconBtn>
            <IconBtn label="Save image" onClick={() => { const c = document.querySelector("canvas"); if (!c) return; const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "offset-build.png"; a.click(); }}>
              <Camera size={14} />
            </IconBtn>
          </div>
        </div>
      </div>

      {/* left: category rail */}
      <nav aria-label="Part categories" className="absolute bottom-28 left-4 z-20 flex flex-col justify-center gap-1 md:left-6" style={{ top: 150 + topOffset }}>
        {CATEGORIES.map((c) => {
          const on = cat === c.id && panel;
          const count = lines.filter((l) => l.cat === c.id).length;
          return (
            <button key={c.id} onClick={() => (on ? setPanel(false) : pickCat(c.id))} className={`group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${on ? "bg-white text-black" : "glass text-ink hover:bg-white/10"}`} data-cursor="hover" aria-pressed={on}>
              <span className="w-4 text-center text-sm">{CAT_ICON[c.id]}</span>
              <span className="hidden text-xs font-medium lg:block">{c.label}</span>
              {count > 0 && <span className={`ml-auto h-1.5 w-1.5 rounded-full ${on ? "bg-accent" : "bg-accent"}`} />}
            </button>
          );
        })}
      </nav>

      {/* option panel */}
      <AnimatePresence>
        {panel && (
          <motion.aside
            key={cat}
            initial={{ opacity: 0, x: -30, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            style={{ top: 150 + topOffset }}
            className="glass absolute bottom-28 left-[76px] z-20 flex w-[min(380px,calc(100vw-96px))] flex-col overflow-hidden rounded-3xl lg:left-[196px]"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <div className="font-display text-base">{CATEGORIES.find((c) => c.id === cat)!.label}</div>
                <div className="text-[11px] text-muted">{CATEGORIES.find((c) => c.id === cat)!.hint}</div>
              </div>
              <button onClick={() => setPanel(false)} className="rounded-full p-1.5 text-muted hover:text-ink" aria-label="Close panel">
                <ChevronLeft size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <Panel cat={cat} config={config} set={set} canSwap={analysis?.canSwap ?? true} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* bottom build bar */}
      <div className="absolute inset-x-3 bottom-3 z-30 md:inset-x-6 md:bottom-5">
        <div className="glass mx-auto flex max-w-5xl flex-wrap items-center gap-3 rounded-[28px] p-2 pl-5 md:flex-nowrap">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: lines.length ? FIT_COLOR[f.worst] : "var(--none)" }} />
              {lines.length ? `${f.counts.fits} fit · ${f.counts.confirm} to confirm${f.counts.nofit ? ` · ${f.counts.nofit} don't fit` : ""}${f.counts.nodata ? ` · ${f.counts.nodata} no data` : ""}` : "Factory configuration — pick a category to start"}
            </div>
            <div className="no-scrollbar mt-1 flex gap-1.5 overflow-x-auto">
              {lines.filter((l) => l.partId || ["aero", "paint", "height", "brakes", "tint"].includes(l.cat)).map((l) => (
                <button key={l.name} onClick={() => pickCat(l.cat)} className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[11px] hairline hover:bg-white/10">
                  {l.name}
                </button>
              ))}
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-base md:text-lg">
              <Ticker value={t.low} format={usd} />
              <span className="text-muted">–</span>
              <Ticker value={t.high} format={usd} />
            </div>
            <div className="text-[10px] text-muted">est. parts + install, {lines.length} items</div>
          </div>
          <div className="flex items-center gap-1.5">
            <IconBtn label="Compare with a saved build" onClick={() => setCompare(true)} disabled={!saved.length} boxed>
              <Columns2 size={15} />
            </IconBtn>
            <IconBtn label="Save build" onClick={() => setSaveOpen(true)} boxed>
              <Save size={15} />
            </IconBtn>
            <IconBtn
              label="Copy share link"
              boxed
              onClick={async () => {
                await navigator.clipboard.writeText(`${location.origin}/share?c=${encodeConfig(config)}${car ? `&car=${encodeURIComponent(`${car.year}|${car.make}|${car.model}|${car.trim}`)}` : ""}`);
                notify("Share link copied");
              }}
            >
              <Share2 size={15} />
            </IconBtn>
            <button onClick={() => router.push("/parts")} className="group flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-black disabled:opacity-40" data-cursor="hover">
              Parts &amp; cost <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
            </button>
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
function Panel({ cat, config, set, canSwap = true }: { cat: Category; config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void; canSwap?: boolean }) {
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
  if (cat === "aero") return <AeroPanel config={config} set={set} />;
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
        <Link href="/inspiration?cat=exhaust" className="block rounded-xl bg-white/[0.04] p-3 text-xs text-accent">▶ Hear it: sound clips for your car →</Link>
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
          <Seg value={config.lighting.heads} options={[{ v: "stock", l: "Clear" }, { v: "tinted", l: "Light smoke" }]} onChange={(v) => set((c) => ({ ...c, lighting: { ...c.lighting, heads: v as "stock" | "tinted" } }))} />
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
    { t: "Pick a category", d: "Wheels, aero, paint and more live on the left. Changes render instantly.", pos: "left-[90px] top-1/2 lg:left-[210px]" },
    { t: "Drag to orbit", d: "Rotate, zoom, or jump to a preset view. Tap the glowing dots on the car to edit that part.", pos: "right-6 top-36" },
    { t: "Watch fit & price", d: "Every change is checked against your car and priced. When you're happy, Review & buy.", pos: "bottom-28 right-6" },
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
  const list = WHEELS.filter((w) => (brand === "All" || w.brand === brand) && `${w.brand} ${w.model}`.toLowerCase().includes(q.toLowerCase()));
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
                <RimIcon design={w.design} color={w.finishes[0].hex === "#0e0e10" || w.finishes[0].hex === "#141416" ? "#55575d" : w.finishes[0].hex} size={60} />
              </div>
              <div className="mt-2 text-[10px] uppercase tracking-wider text-muted">{w.brand}</div>
              <div className="text-xs font-medium leading-tight">{w.model}</div>
              <div className="mt-0.5 text-[10px] text-dim">{w.construction} · {w.sizes[0]}–{w.sizes[w.sizes.length - 1]}&quot;</div>
              <div className="mt-1 text-[10px] tabular-nums text-accent2">from {usd(Math.min(...Object.values(w.priceByDia)) * 4)}/set</div>
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full" title={fit.reason} style={{ background: FIT_COLOR[fit.status] }} />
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
function AeroPanel({ config, set }: { config: BuildConfig; set: (fn: (c: BuildConfig) => BuildConfig) => void }) {
  const car = useStore((s) => s.car);
  const products = useMemo(() => aeroFor(car?.make, car?.model), [car?.make, car?.model]);
  const isOn = (slot: string) => (slot === "wing" ? config.aero.wing !== "none" : config.aero[slot as "lip" | "skirts" | "diffuser"]);
  const choose = (slot: "lip" | "skirts" | "diffuser" | "wing", id: string | null) =>
    set((c) => {
      const p = id ? AERO_PRODUCTS.find((x) => x.id === id) : undefined;
      const picks = { ...(c.aero.picks ?? {}), [slot]: id ?? undefined };
      if (slot === "wing") return { ...c, aero: { ...c.aero, picks, wing: id ? p?.wing ?? "gtwing" : "none" } };
      return { ...c, aero: { ...c.aero, picks, [slot]: !!id } };
    });
  return (
    <div className="space-y-5">
      {SLOTS.map(({ slot, label }) => {
        const list = products.filter((p) => p.slot === slot).sort((a, b) => Number(b.listed) - Number(a.listed));
        const pick = config.aero.picks?.[slot];
        return (
          <div key={slot}>
            <div className="mb-2 flex items-center justify-between">
              <div className="hud-label">{label}</div>
              {isOn(slot) && <button onClick={() => choose(slot, null)} className="text-[11px] text-muted hover:text-ink">Remove</button>}
            </div>
            <div className="space-y-1.5">
              {list.map((p) => {
                const on = pick === p.id && isOn(slot);
                return (
                  <button key={p.id} onClick={() => choose(slot, on ? null : p.id)} className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${on ? "border-accent bg-accent/10" : "border-line hover:border-line2"}`}>
                    <span className="min-w-0">
                      <span className="block text-[10px] uppercase tracking-wider text-muted">{p.brand}{p.listed && p.makes ? <span className="ml-1.5 text-ok">· lists your car</span> : null}</span>
                      <span className="block truncate text-xs">{p.name}</span>
                    </span>
                    <span className="shrink-0 text-right text-[11px] tabular-nums text-accent2">{usd(p.price[0])}–{usd(p.price[1])}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <div>
        <div className="hud-label mb-2">Trim pieces</div>
        <Seg value={config.aero.trim} options={[{ v: "stock", l: "Factory" }, { v: "carbon", l: "Carbon" }, { v: "black", l: "Gloss black" }]} onChange={(v) => set((c) => ({ ...c, aero: { ...c.aero, trim: v as BuildConfig["aero"]["trim"] } }))} />
      </div>
      <Note>Shapes are fitted to your car&rsquo;s measured body. Brand parts are platform-specific — &ldquo;lists your car&rdquo; means the brand sells one for your model; confirm the part number for your year.</Note>
    </div>
  );
}
