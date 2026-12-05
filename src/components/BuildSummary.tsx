"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, MapPin, Save, X } from "lucide-react";
import { BuildConfig, Line, STOCK, totals, usd } from "@/lib/build";
import { CATEGORIES, Category } from "@/lib/catalog";

/** Take one category back to factory, including any exact products picked for it. */
export function clearCat(cat: Category, c: BuildConfig): BuildConfig {
  const pm = { ...(c.partMeta ?? {}) };
  for (const k of Object.keys(pm)) if (k === `pick:${cat}` || k.startsWith(`extra:${cat}:`)) delete pm[k];
  const n: BuildConfig = { ...c, partMeta: pm };
  switch (cat) {
    case "wheels": return { ...n, wheel: null, tire: null };
    case "tires": return { ...n, tire: null };
    case "aero": {
      for (const id of Object.values(c.aero.picks ?? {})) if (id) delete pm[id];
      return { ...n, aero: { ...STOCK.aero }, carbon: [] };
    }
    case "paint": return { ...n, paint: { ...STOCK.paint } };
    case "height": return { ...n, height: "stock" };
    case "exhaust": return { ...n, exhaust: { ...STOCK.exhaust } };
    case "brakes": return { ...n, brakes: { ...STOCK.brakes } };
    case "lighting": return { ...n, lighting: { ...STOCK.lighting } };
    case "tint": return { ...n, tint: "none" };
    case "interior": return { ...n, interior: { ...STOCK.interior } };
    case "engine": return { ...n, power: [] };
    default: return n;
  }
}

/** Right-hand build list: every change on the car with its price, the all-in total and the next steps. */
export function BuildSummary({ lines, set, onSave, onOpen }: { lines: Line[]; set: (fn: (c: BuildConfig) => BuildConfig) => void; onSave: () => void; onOpen: (cat: Category) => void }) {
  const t = totals(lines);
  const cats = CATEGORIES.filter((c) => lines.some((l) => l.cat === c.id));
  return (
    <motion.aside initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="glass pointer-events-auto flex max-h-full w-[300px] flex-col overflow-hidden rounded-3xl">
      <div className="flex items-baseline justify-between px-4 pb-2 pt-4">
        <div className="text-[13px] font-semibold">Your build</div>
        <div className="text-[11px] text-white/45">{cats.length ? `${cats.length} change${cats.length > 1 ? "s" : ""}` : "Factory"}</div>
      </div>
      {cats.length ? (
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2">
          {cats.map((c) => {
            const ls = lines.filter((l) => l.cat === c.id);
            const lo = ls.reduce((a, l) => a + l.low + l.install[0], 0), hi = ls.reduce((a, l) => a + l.high + l.install[1], 0);
            return (
              <div key={c.id} className="group rounded-2xl px-2 py-2 hover:bg-white/5">
                <div className="flex items-center justify-between gap-2">
                  <button onClick={() => onOpen(c.id as Category)} className="text-left text-[10px] uppercase tracking-[0.16em] text-white/45 hover:text-accent">{c.label}</button>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-white/80">{usd(lo)}{hi > lo ? `–${usd(hi)}` : ""}</span>
                    <button onClick={() => set((x) => clearCat(c.id as Category, x))} className="rounded-full p-0.5 text-white/30 opacity-0 transition hover:bg-white/10 hover:text-white group-hover:opacity-100" aria-label={`Remove ${c.label}`} title={`Back to factory ${c.label.toLowerCase()}`}><X size={12} /></button>
                  </div>
                </div>
                {ls.map((l, i) => (
                  <div key={i} className="mt-0.5 flex items-start gap-1.5 text-[12px] leading-snug">
                    <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${l.fit === "fits" ? "bg-ok" : l.fit === "nofit" ? "bg-bad" : "bg-warn"}`} />
                    <span className="min-w-0 flex-1 truncate" title={`${l.name}${l.detail ? ` — ${l.detail}` : ""}`}>{l.name}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="px-4 pb-3 text-[12px] leading-relaxed text-white/55">Pick a category below — wheels, aero, paint, exhaust… Only parts made for your car are shown, and each one lands on the car with its price.</div>
      )}
      <div className="border-t border-white/10 px-4 pb-4 pt-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-white/50">All-in estimate</span>
          <span className="font-mono text-[15px] font-semibold">{usd(t.low)}{t.high > t.low ? `–${usd(t.high)}` : ""}</span>
        </div>
        <div className="mt-0.5 text-right text-[10px] text-white/35">parts {usd(t.parts[0])}+ · labour {usd(t.labor[0])}+{t.align[0] ? " · alignment" : ""}</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={onSave} disabled={!cats.length} className="flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] hairline hover:bg-white/5 disabled:opacity-40"><Save size={13} /> Save</button>
          <Link href="/shops" className="flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] hairline hover:bg-white/5"><MapPin size={13} /> Shops</Link>
          <Link href="/cost" className="col-span-2 flex items-center justify-center gap-1.5 rounded-full bg-accent py-2.5 text-[12.5px] font-semibold text-black">Full quote & where to buy <ArrowRight size={13} /></Link>
        </div>
      </div>
    </motion.aside>
  );
}
