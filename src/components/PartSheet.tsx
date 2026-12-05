"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Wrench, X } from "lucide-react";
import type { PartSheet as Sheet } from "@/app/api/ai/part/route";
import { Category } from "@/lib/catalog";
import { proxied } from "@/lib/img";
import { useStore } from "@/lib/store";

/** How each kind of part is shown to the user before they buy it. */
export const EFFECT: Record<Category, { how: string; where: string }> = {
  wheels: { how: "The real wheel in 3D on your car, in the diameter and finish you pick, with poke and clearance checked.", where: "3D · wheel close-up" },
  tires: { how: "Sidewall height and width change on the 3D wheel; grip class and season shown as data.", where: "3D · wheel close-up + data" },
  aero: { how: "Lip, skirts, diffuser, wing and carbon panels are fitted to your body in 3D, in carbon, gloss or paint-match.", where: "3D · full car" },
  paint: { how: "Any colour and finish (gloss, metallic, satin, matte) on the whole body, live.", where: "3D · full car" },
  height: { how: "The body drops by the real amount of the springs / coilovers / air you pick; fender gap is visible from the side.", where: "3D · side view" },
  brakes: { how: "Caliper colour and big-brake size are drawn behind the wheel; spoke clearance is checked against wheel diameter.", where: "3D · wheel close-up" },
  lighting: { how: "Tail and head-lamp tint change on the car; switch to the night scene to judge it.", where: "3D · rear + night scene" },
  tint: { how: "Glass darkens to the film's VLT, with your state's legal limit flagged.", where: "3D · full car" },
  exhaust: { how: "Tip finish in a rear close-up, a simulated rev for the system type on your engine, plus loudness, weight and power change.", where: "3D close-up + sound + data" },
  engine: { how: "Hidden parts get an engine-bay close-up and numbers instead: estimated hp / torque against factory, install time and what else is required.", where: "Close-up + dyno estimate" },
  interior: { how: "Leather colour and trim from above with the roof faded out.", where: "3D · cabin view" },
};

export function PartSheet({ part, cat, onClose, onAdd }: { part: { id: string; brand: string; name: string; price_from: number | null; price_to: number | null; url: string | null; image: string | null; specs?: { sheet?: unknown } | null }; cat: Category; onClose: () => void; onAdd: (price?: number | null, url?: string) => void }) {
  const car = useStore((s) => s.car);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let off = false;
    setSheet((part.specs?.sheet as Sheet | undefined) ?? null); setErr(null);
    fetch("/api/ai/part", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: part.id, brand: part.brand, name: part.name, category: cat, car: car ? { year: car.year, make: car.make, model: car.model, trim: car.trim } : null }) })
      .then(async (r) => ({ ok: r.ok, j: await r.json() }))
      .then(({ ok, j }) => { if (off) return; if (ok) setSheet(j.sheet); else setErr(j.error ?? "Couldn't load specs"); })
      .catch(() => !off && setErr("Couldn't load specs"));
    return () => { off = true; };
  }, [part.id, part.brand, part.name, cat, car]);
  const img = sheet?.image ?? part.image;
  const Row = ({ k, v }: { k: string; v: string }) => <div className="grid grid-cols-[120px_1fr] gap-3 border-b border-line py-2 text-[12.5px]"><span className="text-muted">{k}</span><span>{v}</span></div>;
  return (
    <motion.div className="fixed inset-0 z-[80] flex justify-end bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.aside initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[520px] flex-col overflow-y-auto bg-bg2 p-6">
        <div className="flex items-start justify-between gap-4">
          <div><div className="hud-label">{part.brand}</div><h2 className="font-display mt-1 text-2xl leading-tight">{part.name}</h2>{car && <div className="mt-1 text-xs text-muted">for your {car.year} {car.make} {car.model}</div>}</div>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-white/5 p-2 hover:bg-white/10"><X size={16} /></button>
        </div>
        {img && <img src={proxied(img)} alt="" className="mt-4 aspect-[16/10] w-full rounded-2xl bg-black object-cover" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />}
        <div className="mt-4 rounded-2xl bg-white/[0.04] p-3.5"><div className="hud-label">How you&rsquo;ll see it · {EFFECT[cat].where}</div><p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">{EFFECT[cat].how}</p></div>
        {!sheet && !err && <div className="mt-8 flex items-center gap-3 text-sm text-muted"><Loader2 size={16} className="animate-spin" /> Reading the maker&rsquo;s page and retailers for specs, sizes and install details…</div>}
        {err && <div className="mt-6 rounded-xl border border-line p-4 text-sm text-muted">{err}. {part.url && <a href={part.url} target="_blank" rel="noopener noreferrer" className="text-accent">Open the maker&rsquo;s site ↗</a>}</div>}
        {sheet && (
          <>
            <p className="mt-5 text-[13.5px] leading-relaxed">{sheet.summary}</p>
            {sheet.performance?.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-2">
                {sheet.performance.map((p) => <div key={p.k} className="rounded-xl bg-accent/10 p-3"><div className="font-mono text-[15px] text-accent">{p.v}</div><div className="mt-0.5 text-[10.5px] text-muted">{p.k}</div></div>)}
              </div>
            )}
            <div className="mt-5"><div className="hud-label mb-1">Specs &amp; sizes</div>{sheet.specs?.map((s) => <Row key={s.k} k={s.k} v={s.v} />)}</div>
            <div className="mt-5 rounded-2xl border border-line p-4">
              <div className="flex items-center gap-2 text-sm font-semibold"><Wrench size={14} /> Install · {sheet.install?.hours} · {sheet.install?.difficulty}</div>
              {sheet.install?.needs?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{sheet.install.needs.map((n) => <span key={n} className="rounded-full bg-warn/10 px-2 py-0.5 text-[10.5px] text-warn">Needs {n}</span>)}</div>}
              <p className="mt-2 text-xs text-muted">{sheet.install?.notes}</p>
            </div>
            <div className="mt-4 rounded-2xl border border-line p-4 text-xs"><span className={sheet.fitment?.claim === "confirmed" ? "text-ok" : sheet.fitment?.claim === "does not fit" ? "text-bad" : "text-warn"}>Fitment: {sheet.fitment?.claim}</span><span className="text-muted"> — {sheet.fitment?.note}</span></div>
            <div className="mt-5 flex items-center justify-between gap-3">
              <div><div className="font-mono text-lg">{sheet.price?.usd ? `$${Math.round(sheet.price.usd).toLocaleString()}` : sheet.price?.text || "See retailer"}</div><div className="text-[11px] text-muted">{sheet.price?.retailer}</div></div>
              <div className="flex gap-2">
                {sheet.url && <a href={sheet.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs hairline hover:bg-white/5">Source <ExternalLink size={12} /></a>}
                <button onClick={() => onAdd(sheet.price?.usd, sheet.url)} className="rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-black">Add to my plan</button>
              </div>
            </div>
          </>
        )}
      </motion.aside>
    </motion.div>
  );
}
