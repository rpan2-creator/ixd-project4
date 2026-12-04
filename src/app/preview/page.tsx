"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowRight, Box, Camera, Car, Download, Eye, Image as ImageIcon, Layers, Upload } from "lucide-react";
import { Studio } from "@/components/Studio";
import { SketchfabEmbed, SketchfabPicker, SfModel, useSketchfab } from "@/components/Sketchfab";
import { RimIcon } from "@/components/RimIcon";
import { WHEELS } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { useHydrated } from "@/components/ui";

type Tab = "exact" | "configure" | "photo";
const TABS: { id: Tab; label: string; icon: typeof Box; hint: string }[] = [
  { id: "configure", label: "My car · 3D Studio", icon: Layers, hint: "Your car's own 3D model — swap parts live" },
  { id: "photo", label: "On my photo", icon: Camera, hint: "Wheels on your own photo" },
  { id: "exact", label: "Community 3D", icon: Eye, hint: "Browse other 3D models of your car, stock and modified" },
];

function Inner() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) ?? "configure");
  useEffect(() => {
    const t = sp.get("tab") as Tab | null;
    if (t) setTab(t);
  }, [sp]);
  const go = (t: Tab) => {
    setTab(t);
    router.replace(`/preview?tab=${t}`, { scroll: false });
  };
  if (!h) return <div className="h-[100svh] bg-[#060608]" />;
  return (
    <div className="relative h-[100svh] overflow-hidden bg-[#060608]">
      {/* tab switcher */}
      <div className={`absolute left-1/2 top-[68px] z-40 -translate-x-1/2 ${tab === "configure" ? "hidden" : ""}`}>
        <div className="glass flex gap-1 rounded-full p-1">
          {TABS.filter((t) => t.id !== "exact" || tab === "exact").map((t) => (
            <button key={t.id} onClick={() => go(t.id)} title={t.hint} className="relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs" data-cursor="hover">
              {tab === t.id && <motion.span layoutId="pv-tab" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", stiffness: 300, damping: 28 }} />}
              <t.icon size={13} className={`relative ${tab === t.id ? "text-black" : "text-muted"}`} />
              <span className={`relative hidden sm:inline ${tab === t.id ? "text-black" : "text-muted"}`}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0">
          {tab === "configure" && <Studio />}
          {tab === "exact" && <Exact onConfigure={() => go("configure")} />}
          {tab === "photo" && <Photo />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Exact({ onConfigure }: { onConfigure: () => void }) {
  const car = useStore((s) => s.car);
  const base = car ? `${car.make} ${car.model}` : "sports car";
  const [query, setQuery] = useState(base);
  const [mode, setMode] = useState<"stock" | "modified">("stock");
  const q = mode === "stock" ? query : `${query} widebody tuned`;
  const { items, loading } = useSketchfab(q, car ? [car.model.split(" ")[0]] : [], car?.year);
  const [active, setActive] = useState<SfModel | null>(null);
  useEffect(() => {
    if (items?.length) setActive(items[0]);
  }, [items]);
  return (
    <div className="flex h-full flex-col gap-3 px-3 pb-3 pt-[116px] md:flex-row md:px-6 md:pb-6">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-line bg-black">
        {active ? <SketchfabEmbed m={active} className="h-full w-full" /> : <div className="flex h-full items-center justify-center text-sm text-muted">{loading ? "Finding 3D models of your car…" : "No model selected"}</div>}

      </div>
      <aside className="glass flex w-full flex-col rounded-3xl p-4 md:w-80">
        <div className="mb-3">
          <div className="font-display text-lg leading-tight">{car ? `${car.year} ${car.make} ${car.model}` : "Pick your car first"}</div>
          <div className="text-[11px] text-muted">Community 3D models — closest model year first. Mods render in the configurator.</div>
        </div>
        <div className="mb-3 flex rounded-full p-1 hairline">
          {(["stock", "modified"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded-full py-1.5 text-xs ${mode === m ? "bg-white text-black" : "text-muted"}`}>
              {m === "stock" ? "Factory" : "Modified versions"}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1">
          <SketchfabPicker items={items} loading={loading} active={active?.uid} onPick={setActive} query={query} onQuery={setQuery} />
        </div>
        <div className="mt-3 space-y-2 border-t border-line pt-3">
          {!car && (
            <Link href="/garage" className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs hairline">
              <Car size={13} /> Add your car
            </Link>
          )}
          <button onClick={onConfigure} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-medium text-black">
            Try mods on it <ArrowRight size={14} />
          </button>
        </div>
      </aside>
    </div>
  );
}

/* Wheels on the user's own photo: drag two overlays onto the wheels, scale, compare. */
function Photo() {
  const car = useStore((s) => s.car);
  const setCar = useStore((s) => s.setCar);
  const config = useStore((s) => s.config);
  const notify = useStore((s) => s.notify);
  const [photo, setPhoto] = useState<string | undefined>(car?.photo);
  const [wheelId, setWheelId] = useState(config.wheel?.id ?? WHEELS[0].id);
  const wheel = WHEELS.find((w) => w.id === wheelId)!;
  const [finish, setFinish] = useState(config.wheel?.finish ?? wheel.finishes[0].id);
  const fin = wheel.finishes.find((f) => f.id === finish) ?? wheel.finishes[0];
  const [pos, setPos] = useState([{ x: 28, y: 68 }, { x: 74, y: 68 }]);
  const [size, setSize] = useState(17);
  const [after, setAfter] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  const onFile = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const cv = document.createElement("canvas");
        const s = Math.min(1, 1600 / im.width);
        cv.width = im.width * s;
        cv.height = im.height * s;
        cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height);
        const d = cv.toDataURL("image/jpeg", 0.85);
        setPhoto(d);
        if (car) setCar({ ...car, photo: d });
      };
      im.src = r.result as string;
    };
    r.readAsDataURL(f);
  };

  async function exportPng() {
    const el = box.current;
    if (!el || !photo) return;
    const img = el.querySelector("img") as HTMLImageElement;
    const cv = document.createElement("canvas");
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    const g = cv.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const svgs = el.querySelectorAll<SVGSVGElement>(".wheel-ov svg");
    for (const [i, svg] of Array.from(svgs).entries()) {
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      const w = new Image();
      await new Promise((ok) => { w.onload = ok; w.src = url; });
      const d = (size / 100) * cv.width;
      g.drawImage(w, (pos[i].x / 100) * cv.width - d / 2, (pos[i].y / 100) * cv.height - d / 2, d, d);
    }
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/jpeg", 0.9);
    a.download = "offset-photo-preview.jpg";
    a.click();
    notify("Preview image saved");
  }

  return (
    <div className="flex h-full flex-col gap-3 px-3 pb-3 pt-[116px] md:flex-row md:px-6 md:pb-6">
      <div
        ref={box}
        className="relative flex min-h-0 flex-1 select-none items-center justify-center overflow-hidden rounded-3xl border border-line bg-black"
        onPointerMove={(e) => {
          if (drag.current === null || !box.current) return;
          const img = box.current.querySelector("img")!.getBoundingClientRect();
          const x = ((e.clientX - img.left) / img.width) * 100;
          const y = ((e.clientY - img.top) / img.height) * 100;
          setPos((p) => p.map((q, i) => (i === drag.current ? { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) } : q)));
        }}
        onPointerUp={() => (drag.current = null)}
        style={{ touchAction: "none" }}
      >
        {photo ? (
          <div className="relative max-h-full">
            <img src={photo} alt="Your car" className="max-h-[calc(100svh-150px)] max-w-full object-contain" draggable={false} />
            {after &&
              pos.map((p, i) => (
                <motion.div key={i} className="absolute cursor-grab active:cursor-grabbing" style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${size}%`, translateX: "-50%", translateY: "-50%" }} onPointerDown={(e) => { drag.current = i; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }} initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 16 }}>
                  <div className="wheel-ov aspect-square w-full">
                    <RimIcon design={wheel.design} color={fin.hex === "#0e0e10" || fin.hex === "#141416" ? "#3a3c42" : fin.hex} lip={fin.lip} size="100%" />
                  </div>
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-2 text-[10px] text-white/70">drag</span>
                </motion.div>
              ))}
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-3 p-10 text-center">
            <ImageIcon size={34} className="text-muted" />
            <div className="text-sm">Upload a side photo of your car</div>
            <div className="max-w-sm text-xs text-muted">Best results: straight side view, both wheels visible. Your photo stays on this device.</div>
            <span className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">
              <Upload size={14} /> Choose photo
            </span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        )}
        {photo && <div className="absolute left-4 top-4 rounded-full bg-fuchsia-500/20 px-2 py-0.5 text-[10px] text-fuchsia-200">Visual reference — not an exact fit render</div>}
      </div>
      <aside className="glass w-full space-y-4 overflow-y-auto rounded-3xl p-4 md:w-80">
        <div>
          <div className="hud-label mb-2">Wheel</div>
          <div className="grid grid-cols-4 gap-2">
            {WHEELS.map((w) => (
              <button key={w.id} onClick={() => { setWheelId(w.id); setFinish(w.finishes[0].id); }} title={`${w.brand} ${w.model}`} className={`rounded-xl border p-1 ${wheelId === w.id ? "border-accent" : "border-line"}`}>
                <RimIcon design={w.design} color={w.finishes[0].hex === "#0e0e10" || w.finishes[0].hex === "#141416" ? "#55575d" : w.finishes[0].hex} size={48} />
              </button>
            ))}
          </div>
          <div className="mt-2 text-xs">
            {wheel.brand} {wheel.model}
          </div>
        </div>
        <div>
          <div className="hud-label mb-2">Finish</div>
          <div className="flex gap-2">
            {wheel.finishes.map((f) => (
              <button key={f.id} onClick={() => setFinish(f.id)} title={f.name} className={`h-8 w-8 rounded-full border-2 ${finish === f.id ? "border-accent" : "border-line"}`} style={{ background: f.hex }} />
            ))}
          </div>
        </div>
        <label className="block">
          <span className="hud-label mb-1 block">Size on photo</span>
          <input type="range" min={8} max={30} step={0.5} value={size} onChange={(e) => setSize(+e.target.value)} className="w-full" />
        </label>
        <div className="flex gap-2">
          <button onPointerDown={() => setAfter(false)} onPointerUp={() => setAfter(true)} onPointerLeave={() => setAfter(true)} className="flex-1 rounded-full py-2 text-xs hairline">
            Hold: before
          </button>
          <button onClick={exportPng} disabled={!photo} className="flex flex-1 items-center justify-center gap-1 rounded-full py-2 text-xs hairline disabled:opacity-40">
            <Download size={12} /> Save image
          </button>
        </div>
        {photo && (
          <label className="block cursor-pointer text-center text-[11px] text-muted underline">
            Use another photo
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        )}
        <p className="text-[11px] text-muted">Drag each wheel onto your car&apos;s wheels and adjust the size. Paint, aero and exhaust preview in the Mod configurator.</p>
      </aside>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
