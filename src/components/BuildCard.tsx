"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Box, Heart } from "lucide-react";
import { InspoBuild, img } from "@/lib/inspiration";
import { lineItems, totals, usd } from "@/lib/build";
import { vehicleSpec } from "@/lib/vehicles";
import { useStore } from "@/lib/store";
import { TiltCard, useHydrated } from "./ui";

export function FavButton({ id, className = "" }: { id: string; className?: string }) {
  const h = useHydrated();
  const fav = useStore((s) => s.favorites.includes(id));
  const toggle = useStore((s) => s.toggleFav);
  const [burst, setBurst] = useState(0);
  const on = h && fav;
  return (
    <button
      aria-label={on ? "Remove from favourites" : "Save to favourites"}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
        if (!on) setBurst((b) => b + 1);
      }}
      className={`relative flex h-9 w-9 items-center justify-center rounded-full bg-black/50 backdrop-blur ${className}`}
    >
      <motion.span animate={on ? { scale: [1, 1.5, 1] } : { scale: 1 }} transition={{ duration: 0.4 }}>
        <Heart size={15} className={on ? "fill-accent text-accent" : "text-white"} />
      </motion.span>
      <AnimatePresence>
        {burst > 0 && (
          <motion.span key={burst} className="pointer-events-none absolute inset-0">
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.span key={i} className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-accent" initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos((i / 8) * Math.PI * 2) * 22, y: Math.sin((i / 8) * Math.PI * 2) * 22, opacity: 0 }} transition={{ duration: 0.6 }} />
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function useLoadBuild() {
  const load = useStore((s) => s.load);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  return (b: InspoBuild) => {
    load(b.config, b.id);
    notify(`“${b.title}” loaded in 3D`);
    router.push("/preview?tab=configure");
  };
}

export function BuildCard({ b, mine = false }: { b: InspoBuild; mine?: boolean }) {
  const v = vehicleSpec(b.vehicleId)!;
  const loadBuild = useLoadBuild();
  const est = totals(lineItems(b.config, v, b.trim));
  return (
    <TiltCard className="group rounded-[22px]" intensity={6}>
      <Link href={`/inspiration/${b.id}`} className="block overflow-hidden rounded-[22px] border border-line bg-bg2 transition-colors hover:border-line2" data-cursor="hover">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img src={img(b.photo, 900)} alt={`${b.title} (representative photo)`} loading="lazy" className="h-full w-full scale-105 object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-115" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] backdrop-blur">Sample build</span>
            {mine && <span className="rounded-full bg-ok px-2 py-0.5 text-[10px] text-black">Your platform</span>}
          </div>
          <div className="absolute right-3 top-3">
            <FavButton id={b.id} />
          </div>
          <div className="absolute inset-x-4 bottom-3">
            <div className="hud-label !text-white/60">
              {b.year} {v.make} {v.model} · {b.trim}
            </div>
            <div className="mt-1 font-display text-lg leading-tight">{b.title}</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 p-4">
          <div>
            <div className="flex flex-wrap gap-1">
              {b.styles.map((s) => (
                <span key={s} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted">
                  {s}
                </span>
              ))}
            </div>
            <div className="mt-1.5 font-mono text-xs">
              {usd(est.low)}–{usd(est.high)} <span className="text-[10px] text-muted">est.</span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.preventDefault();
              loadBuild(b);
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[11px] font-medium text-black transition hover:bg-accent"
          >
            <Box size={12} /> Load in 3D
          </button>
        </div>
      </Link>
    </TiltCard>
  );
}
