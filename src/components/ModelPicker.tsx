"use client";
import { useProgress } from "@react-three/drei";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Box, Check, ExternalLink, FlipHorizontal2, Loader2, TriangleAlert, X } from "lucide-react";
import type { CarAnalysis } from "@/components/three/analyze";
import type { MyCar } from "@/lib/store";
import type { CarModelRow } from "@/lib/models";
import type { Candidate, ModelState } from "@/lib/useCarModel";

export function ModelStatus({ state, analysis, error, hasCar, onOpen, carTrim }: { state: ModelState; analysis: CarAnalysis | null; error: boolean; hasCar: boolean; onOpen: () => void; carTrim?: string }) {
  if (!hasCar) return <div className="mt-1 text-[11px] text-white/45">Showing the demo car. Add yours to load its own 3D model.</div>;
  let dot = "bg-warn";
  let text = "";
  if (state.status === "loading" || state.status === "idle") text = "Finding your car's 3D model…";
  else if (state.status === "importing") text = `Importing "${state.candidate.name}" into the library…`;
  else if (state.status === "ready" && !error) {
    dot = analysis?.canSwap === false ? "bg-warn" : "bg-ok";
    const mt = (state.model as { trim?: string | null }).trim;
    const other = mt && carTrim && !carTrim.toLowerCase().includes(mt.toLowerCase()) && !mt.toLowerCase().includes(carTrim.toLowerCase());
    if (other) dot = "bg-warn";
    text = analysis ? (other ? `3D body is the ${state.model.gen ?? ""} ${mt} — the closest we hold; your ${carTrim} body is on our list` : analysis.canSwap ? `Your ${state.model.model} · ${state.model.title}` : "Model loaded — its wheels are baked in, so wheel swaps preview on the demo body") : "Loading model…";
  } else if (error) text = "This model failed to load — pick another";
  else if (state.status === "missing") text = state.reason === "needsToken" ? "3D library not connected yet — showing the demo body" : state.reason === "noMatch" ? "This car isn’t in our 3D library yet — we’ve noted it and will add it" : "Couldn't load the 3D library";
  const busy = state.status === "loading" || state.status === "importing" || (state.status === "ready" && !analysis && !error);
  return (
    <button onClick={onOpen} className="mt-1.5 flex max-w-[min(420px,80vw)] items-center gap-2 rounded-full bg-black/40 px-2.5 py-1 text-left text-[11px] text-white/70 backdrop-blur hairline transition hover:text-white" data-cursor="hover">
      {busy ? <Loader2 size={11} className="shrink-0 animate-spin text-accent" /> : <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />}
      <span className="truncate">{text}</span>
      <span className="shrink-0 text-accent">Change model</span>
    </button>
  );
}

export function ModelPicker({ state, car, analysis, onClose, onImport, onChoose, onFlip }: { state: ModelState; car: MyCar; analysis: CarAnalysis | null; onClose: () => void; onImport: (c: Candidate) => void; onChoose: (m: CarModelRow) => void; onFlip: (m: CarModelRow) => void }) {
  const library = state.status === "ready" ? state.library : [];
  const current = state.status === "ready" ? state.model : null;
  const candidates = "candidates" in state ? state.candidates : [];
  const inLib = new Set(library.map((m) => m.source_uid));
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex justify-end bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <motion.aside initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} onClick={(e) => e.stopPropagation()} className="glass flex h-full w-full max-w-md flex-col border-l border-line">
        <div className="flex items-start justify-between border-b border-line p-5">
          <div>
            <div className="hud-label">3D model</div>
            <div className="font-display text-xl">{car.year} {car.make} {car.model}</div>
            <p className="mt-1 text-xs text-muted">Models are free-licensed community scans and builds, stored in the OFFSET library. Pick the one that matches your body style.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:text-ink"><X size={16} /></button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {current && (
            <section>
              <div className="hud-label mb-2">Loaded</div>
              <div className="rounded-2xl p-3 hairline">
                <div className="text-sm">{current.title}</div>
                <div className="mt-0.5 text-[11px] text-muted">
                  by {current.author_url ? <a href={current.author_url} target="_blank" rel="noreferrer" className="underline">{current.author}</a> : current.author} · {current.license_url ? <a href={current.license_url} target="_blank" rel="noreferrer" className="underline">{current.license}</a> : current.license} · {current.size_mb} MB
                </div>
                {analysis && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                    <Chip ok={analysis.canSwap}>Wheels {analysis.canSwap ? "detected" : "baked in"}</Chip>
                    <Chip ok={analysis.mats.paint.length > 0}>Paint {analysis.mats.paint.length ? "detected" : "not found"}</Chip>
                    <Chip ok={analysis.mats.glass.length > 0}>Glass {analysis.mats.glass.length ? "detected" : "not found"}</Chip>
                    <Chip ok>{analysis.size.length.toFixed(2)} m long</Chip>
                  </div>
                )}
                <button onClick={() => onFlip(current)} className="mt-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] hairline hover:bg-white/5">
                  <FlipHorizontal2 size={12} /> Front and rear swapped? Flip it
                </button>
              </div>
            </section>
          )}
          {library.length > 1 && (
            <section>
              <div className="hud-label mb-2">In the library</div>
              <div className="space-y-2">
                {library.map((m) => (
                  <button key={m.id} onClick={() => onChoose(m)} className={`flex w-full items-center justify-between rounded-2xl p-3 text-left text-sm hairline ${current?.id === m.id ? "bg-white/10" : "hover:bg-white/5"}`}>
                    <span className="truncate">{m.title}</span>
                    {current?.id === m.id && <Check size={14} className="text-ok" />}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section>
            <div className="hud-label mb-2">More models of this car</div>
            {state.status === "missing" && state.reason === "needsToken" && (
              <div className="mb-3 flex gap-2 rounded-2xl bg-warn/10 p-3 text-xs text-warn">
                <TriangleAlert size={14} className="mt-0.5 shrink-0" /> Importing needs the Sketchfab API token in Vercel (SKETCHFAB_API_TOKEN). Previews still work.
              </div>
            )}
            {state.status === "missing" && state.error && <div className="mb-3 rounded-2xl bg-bad/10 p-3 text-xs text-bad">{state.error}</div>}
            <div className="grid grid-cols-2 gap-3">
              {candidates.map((c) => {
                const importing = state.status === "importing" && state.candidate.uid === c.uid;
                return (
                  <div key={c.uid} className="group overflow-hidden rounded-2xl hairline">
                    <div className="relative aspect-[4/3] bg-black">
                      {c.thumb && <img src={c.thumb} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                      <a href={c.viewerUrl} target="_blank" rel="noreferrer" className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white/70 hover:text-white" aria-label="Open on Sketchfab"><ExternalLink size={11} /></a>
                    </div>
                    <div className="p-2.5">
                      <div className="line-clamp-2 text-[11px] leading-snug">{c.name}</div>
                      <div className="mt-0.5 text-[10px] text-muted">{c.license} · {c.sizeMb} MB</div>
                      <button disabled={state.status === "importing" || inLib.has(c.uid)} onClick={() => onImport(c)} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-white/10 py-1.5 text-[11px] hover:bg-accent hover:text-black disabled:opacity-40">
                        {importing ? <Loader2 size={11} className="animate-spin" /> : <Box size={11} />} {inLib.has(c.uid) ? "In library" : importing ? "Importing…" : "Use this model"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {!candidates.length && <div className="text-xs text-muted">No downloadable models found for this car yet.</div>}
          </section>
        </div>
      </motion.aside>
    </motion.div>
  );
}

function Chip({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 ${ok ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn"}`}>{children}</span>;
}

/** "Building your car" overlay: a side-profile silhouette draws itself while the real download progresses. */
export function CarLoading({ car, state, small = false, light = false }: { car: MyCar; state: ModelState; small?: boolean; light?: boolean }) {
  const { progress, active } = useProgress();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(t); }, []);
  const pct = active ? Math.round(progress) : state.status === "ready" ? 100 : 0;
  const ink = light ? "#17171c" : "#ffffff";
  if (small)
    return (
      <motion.div data-car-loading initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <Silhouette ink={ink} pct={pct} w={220} />
      </motion.div>
    );
  return (
    <motion.div data-car-loading initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.5 }} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <div className="flex flex-col items-center text-center">
        <Silhouette ink={ink} pct={pct} w={420} />
        <div className={`font-display mt-5 text-2xl ${light ? "text-[#17171c]" : ""}`}>{car.year} {car.make} {car.model}</div>
        <div className={`mt-2 flex items-center gap-2 text-xs tabular-nums ${light ? "text-black/50" : "text-muted"}`}>
          <span className="inline-block h-[3px] w-32 overflow-hidden rounded-full bg-current/15" style={{ background: light ? "rgba(0,0,0,.1)" : "rgba(255,255,255,.12)" }}>
            <motion.span className="block h-full bg-accent" animate={{ width: `${Math.max(6, pct)}%` }} transition={{ ease: "easeOut" }} />
          </span>
          {pct >= 100 ? "Fitting paint & wheels" : pct > 0 ? `${pct}%` : state.status === "ready" ? "Fitting paint & wheels" : "Opening the library"}
        </div>
        {slow && <div className={`mt-2 max-w-xs text-[11px] ${light ? "text-black/40" : "text-white/40"}`}>This car is detailed — the first load takes a moment. After that it opens instantly.</div>}
      </div>
    </motion.div>
  );
}

function Silhouette({ ink, pct, w }: { ink: string; pct: number; w: number }) {
  const d = "M14 78 C 30 76 40 70 58 66 L 112 58 C 140 40 170 28 214 26 C 262 24 296 34 330 54 L 372 60 C 392 63 404 70 406 80 L 406 86 C 400 90 392 90 388 90 M 330 90 L 120 90 M 70 90 C 40 90 22 88 14 86 Z";
  return (
    <svg width={w} viewBox="0 0 420 110" fill="none" className="overflow-visible">
      <motion.path d={d} stroke={ink} strokeOpacity={0.18} strokeWidth={1.4} />
      <motion.path d={d} stroke="#ff5a1f" strokeWidth={1.8} strokeLinecap="round" initial={{ pathLength: 0.05 }} animate={{ pathLength: [0.05, 1, 0.05] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
      {[95, 358].map((x) => (
        <g key={x}>
          <circle cx={x} cy={90} r={22} stroke={ink} strokeOpacity={0.25} strokeWidth={1.4} />
          <motion.circle cx={x} cy={90} r={22} stroke="#ff5a1f" strokeWidth={2} strokeDasharray="20 118" animate={{ rotate: 360 }} style={{ originX: `${x}px`, originY: "90px" }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }} />
        </g>
      ))}
      <line x1={0} x2={420} y1={113} y2={113} stroke={ink} strokeOpacity={0.12} />
      <motion.line x1={0} y1={113} y2={113} stroke="#ff5a1f" strokeWidth={2} animate={{ x2: (420 * Math.max(4, pct)) / 100 }} />
    </svg>
  );
}
