"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { GitCompare, Heart, Play } from "lucide-react";
import { Case, img, vehicleById } from "@/lib/data";
import { caseCompleteness, usd } from "@/lib/logic";
import { useStore } from "@/lib/store";
import { Completeness, SourceChip, TiltCard, useHydrated } from "./ui";

export function FavButton({ id, className = "" }: { id: string; className?: string }) {
  const h = useHydrated();
  const fav = useStore((s) => s.favorites.includes(id));
  const toggle = useStore((s) => s.toggleFav);
  const notify = useStore((s) => s.notify);
  const [burst, setBurst] = useState(0);
  const on = h && fav;
  return (
    <button
      aria-label={on ? "取消收藏" : "收藏案例"}
      aria-pressed={on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
        if (!on) setBurst((b) => b + 1);
        notify(on ? "已取消收藏" : "已收藏到我的方案");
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
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 h-1 w-1 rounded-full bg-accent"
                initial={{ x: 0, y: 0, opacity: 1 }}
                animate={{ x: Math.cos((i / 8) * Math.PI * 2) * 22, y: Math.sin((i / 8) * Math.PI * 2) * 22, opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function CompareButton({ id }: { id: string }) {
  const h = useHydrated();
  const on = useStore((s) => s.compareCases.includes(id));
  const toggle = useStore((s) => s.toggleCompare);
  return (
    <button
      aria-label="加入比较"
      aria-pressed={h && on}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
      }}
      className={`flex h-9 items-center gap-1 rounded-full px-3 text-[11px] backdrop-blur transition ${h && on ? "bg-accent text-black" : "bg-black/50 text-white"}`}
    >
      <GitCompare size={13} /> {h && on ? "比较中" : "比较"}
    </button>
  );
}

export function CaseCard({ c, priority = false, mine = false }: { c: Case; priority?: boolean; mine?: boolean }) {
  const v = vehicleById(c.vehicleId)!;
  const comp = caseCompleteness(c);
  return (
    <TiltCard className="group rounded-[22px]" intensity={6}>
      <Link href={`/cases/${c.id}`} className="block overflow-hidden rounded-[22px] border border-line bg-bg2 transition-colors hover:border-line2" data-cursor="hover">
        <div className="relative aspect-[4/3] overflow-hidden">
          <img src={img(c.cover, 900)} alt={`${c.year} ${v.make} ${v.model} ${c.title}（示意图片）`} loading={priority ? "eager" : "lazy"} className="h-full w-full scale-105 object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-115" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {c.media === "video" && (
              <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] backdrop-blur">
                <Play size={10} className="fill-white" /> VIDEO
              </span>
            )}
            {mine && <span className="rounded-full bg-ok/90 px-2 py-0.5 text-[10px] text-black">同车型</span>}
            {c.sponsored && <span className="rounded-full bg-warn/90 px-2 py-0.5 text-[10px] text-black">商业赞助</span>}
          </div>
          <div className="absolute right-3 top-3 flex gap-1.5 opacity-100 transition md:translate-y-[-6px] md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100">
            <CompareButton id={c.id} />
            <FavButton id={c.id} />
          </div>
          <div className="absolute inset-x-4 bottom-3">
            <div className="hud-label !text-white/60">
              {c.year} · {v.make} {v.model} {v.gen} · {c.trim}
            </div>
            <div className="mt-1 font-display text-lg leading-tight">{c.title}</div>
          </div>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap gap-1.5">
            {c.styles.map((s) => (
              <span key={s} className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-muted">
                {s}
              </span>
            ))}
            <span className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-muted">轮毂 / 轮胎</span>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <div className="hud-label">预算提示</div>
              <div className="font-mono text-sm">{c.cost.amount !== null ? <>{usd(c.cost.amount)} <span className="text-[10px] text-muted">{c.cost.type}</span></> : <span className="text-muted">未提供</span>}</div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <SourceChip source={c.source} />
              <Completeness pct={comp.pct} />
            </div>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
