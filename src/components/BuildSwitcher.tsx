"use client";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { BuildConfig, STOCK, paintHex } from "@/lib/build";
import { WHEELS } from "@/lib/catalog";
import { MyCar, SavedPlan, useStore } from "@/lib/store";

export function buildsFor(saved: SavedPlan[], car?: MyCar) {
  if (!car) return [];
  return saved.filter((b) => b.car && (b.car.id ? b.car.id === car.id : b.car.make === car.make && b.car.model === car.model && b.car.year === car.year));
}
export const buildLabel = (c: BuildConfig) => {
  const w = c.wheel ? WHEELS.find((x) => x.id === c.wheel!.id) : null;
  return w ? `${w.brand} ${w.model}` : c.paint.color !== "stock" ? "Colour change" : "Factory";
};

/** GT7-style build carousel for the active car: Base · saved builds · + New. */
export function BuildSwitcher({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const L = tone === "light";
  const on = L ? "bg-[#17171c] text-white" : "bg-white text-black";
  const off = L ? "text-black/60 hover:bg-black/5" : "text-white/70 hover:bg-white/10";
  const car = useStore((s) => s.car);
  const saved = useStore((s) => s.saved);
  const config = useStore((s) => s.config);
  const active = useStore((s) => s.activeBuild);
  const openSaved = useStore((s) => s.openSaved);
  const load = useStore((s) => s.load);
  const save = useStore((s) => s.save);
  const notify = useStore((s) => s.notify);
  const [naming, setNaming] = useState(false);
  const builds = useMemo(() => buildsFor(saved, car), [saved, car]);
  const activeBuild = builds.find((b) => b.id === active);
  const dirty = activeBuild ? JSON.stringify(activeBuild.config) !== JSON.stringify(config) : JSON.stringify(config) !== JSON.stringify(STOCK);
  if (!car) return null;
  const dot = (c: BuildConfig) => (c.paint.color === "stock" ? car.color?.hex ?? "#444" : paintHex(c));

  return (
    <div className={`${L ? "bg-white shadow-[0_6px_24px_rgba(30,30,60,.10)]" : "glass"} flex max-w-[92vw] items-center gap-1 overflow-x-auto rounded-full p-1 no-scrollbar ${className}`}>
      <button
        onClick={() => { load(STOCK); useStore.setState({ activeBuild: undefined }); }}
        className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs transition ${!activeBuild && !dirty ? on : off}`}
      >
        <span className="h-3 w-3 rounded-full border border-black/20" style={{ background: car.color?.hex ?? "#444" }} /> Base
      </button>
      {builds.map((b) => (
        <motion.button
          layout
          key={b.id}
          onClick={() => openSaved(b.id)}
          className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs transition ${active === b.id ? on : off}`}
          title={buildLabel(b.config)}
        >
          <span className="h-3 w-3 rounded-full border border-black/20" style={{ background: dot(b.config) }} />
          <span className="max-w-[120px] truncate">{b.name}</span>
          {active === b.id && dirty && <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Unsaved changes" />}
        </motion.button>
      ))}
      {naming ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = (new FormData(e.currentTarget).get("n") as string)?.trim() || `Build ${builds.length + 1}`;
            save(name);
            setNaming(false);
            notify(`Saved “${name}”`);
          }}
          className="flex shrink-0 items-center gap-1 pl-1"
        >
          <input name="n" autoFocus placeholder={`Build ${builds.length + 1}`} className={`w-28 rounded-full px-3 py-1.5 text-xs outline-none ${L ? "bg-black/5 text-black" : "bg-white/10"}`} />
          <button className="rounded-full bg-accent p-1.5 text-black" aria-label="Save"><Check size={12} /></button>
        </form>
      ) : (
        <button onClick={() => (dirty && !activeBuild ? setNaming(true) : activeBuild && dirty ? (save(activeBuild.name, activeBuild.id), notify(`Updated “${activeBuild.name}”`)) : setNaming(true))} className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-accent hover:bg-black/5">
          <Plus size={12} /> {activeBuild && dirty ? "Save changes" : dirty ? "Save as build" : "New build"}
        </button>
      )}
    </div>
  );
}

/** GT7 garage carousel: ‹ • • ◉ • › across every car in the garage and every saved build of each. */
export function GarageCarousel({ onSwitch }: { onSwitch: (dir: number, apply: () => void) => void }) {
  const garage = useStore((s) => s.garage);
  const saved = useStore((s) => s.saved);
  const car = useStore((s) => s.car);
  const active = useStore((s) => s.activeBuild);
  const config = useStore((s) => s.config);
  const switchCar = useStore((s) => s.switchCar);
  const openSaved = useStore((s) => s.openSaved);
  const load = useStore((s) => s.load);
  const save = useStore((s) => s.save);
  const notify = useStore((s) => s.notify);
  const [naming, setNaming] = useState(false);
  const items = useMemo(() => garage.flatMap((g) => [{ car: g, build: null as SavedPlan | null }, ...buildsFor(saved, g).map((b) => ({ car: g, build: b }))]), [garage, saved]);
  const idx = Math.max(0, items.findIndex((x) => x.car.id === car?.id && (x.build ? x.build.id === active : !active)));
  const cur = items[idx];
  const activeBuild = cur?.build ?? null;
  const dirty = activeBuild ? JSON.stringify(activeBuild.config) !== JSON.stringify(config) : JSON.stringify(config) !== JSON.stringify(STOCK);
  const go = (to: number) => {
    const n = items[(to + items.length) % items.length];
    if (!n || n === cur) return;
    onSwitch(to > idx ? 1 : -1, () => {
      if (n.car.id !== car?.id) switchCar(n.car.id!);
      if (n.build) openSaved(n.build.id);
      else { load(STOCK); useStore.setState({ activeBuild: undefined }); }
    });
  };
  if (!car || !cur) return null;
  return (
    <div className="absolute inset-x-0 bottom-[112px] z-20 flex flex-col items-center gap-2 px-3 md:bottom-[124px]">
      <div className="flex items-center gap-2 text-[11px] text-white/70">
        <span className="font-semibold text-white">{cur.car.make} {cur.car.model}</span>
        <span className="text-white/30">·</span>
        <span>{cur.build ? cur.build.name : "Base"}</span>
        {dirty && <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Unsaved changes" />}
      </div>
      <div className="flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-1.5 backdrop-blur">
        <button onClick={() => go(idx - 1)} disabled={items.length < 2} aria-label="Previous" className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30">‹</button>
        {items.map((x, k) => (
          <button key={`${x.car.id}${x.build?.id ?? ""}`} onClick={() => go(k)} title={`${x.car.model} · ${x.build ? x.build.name : "Base"}`} aria-label={`${x.car.model} ${x.build ? x.build.name : "Base"}`} className="flex h-6 items-center justify-center px-0.5">
            <motion.span layout className={`block rounded-full ${k === idx ? "h-2.5 w-6 bg-white" : x.build ? "h-1.5 w-1.5 bg-white/40" : "h-2 w-2 border border-white/60"}`} />
          </button>
        ))}
        <button onClick={() => go(idx + 1)} disabled={items.length < 2} aria-label="Next" className="flex h-7 w-7 items-center justify-center rounded-full text-white/70 hover:bg-white/10 disabled:opacity-30">›</button>
        <span className="mx-1 h-4 w-px bg-white/15" />
        {naming ? (
          <form onSubmit={(e) => { e.preventDefault(); const name = (new FormData(e.currentTarget).get("n") as string)?.trim() || `Build ${buildsFor(saved, car).length + 1}`; save(name); setNaming(false); notify(`Saved “${name}”`); }} className="flex items-center gap-1">
            <input name="n" autoFocus placeholder={`Build ${buildsFor(saved, car).length + 1}`} className="w-28 rounded-full bg-white/10 px-3 py-1 text-xs outline-none" />
            <button className="rounded-full bg-accent p-1 text-black" aria-label="Save"><Check size={12} /></button>
          </form>
        ) : (
          <button onClick={() => (activeBuild && dirty ? (save(activeBuild.name, activeBuild.id), notify(`Updated “${activeBuild.name}”`)) : setNaming(true))} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-white/10">
            <Plus size={12} /> {activeBuild && dirty ? "Save changes" : "Save as build"}
          </button>
        )}
      </div>
    </div>
  );
}
