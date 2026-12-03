"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { X } from "lucide-react";
import { CASES, img, partById, vehicleById } from "@/lib/data";
import { caseCompleteness, checkWheelFit, usd } from "@/lib/logic";
import { useActiveVehicle, useStore } from "@/lib/store";
import { Btn, Completeness, FitBadge, PageHero, SourceChip, useHydrated } from "@/components/ui";

export default function Compare() {
  const h = useHydrated();
  const ids = useStore((s) => s.compareCases);
  const toggle = useStore((s) => s.toggleCompare);
  const myV = useActiveVehicle();
  const cat = vehicleById(myV?.vehicleId ?? "");
  if (!h) return <div className="h-screen" />;
  const cases = CASES.filter((c) => ids.includes(c.id));
  const rows: { k: string; f: (c: (typeof CASES)[number]) => React.ReactNode }[] = [
    { k: "车辆", f: (c) => { const v = vehicleById(c.vehicleId)!; return `${c.year} ${v.make} ${v.model} ${c.trim}`; } },
    { k: "风格", f: (c) => c.styles.join(" · ") },
    { k: "轮毂", f: (c) => { const p = partById(c.wheel.partId)!; const w = p.wheelVariants!.find((x) => x.sku === c.wheel.sku)!; return <span>{p.brand} {p.model}<br /><span className="font-mono text-xs text-accent2">{w.dia}x{w.width} ET{w.offset}</span></span>; } },
    { k: "轮胎", f: (c) => (c.tire ? partById(c.tire.partId)!.tireVariants!.find((x) => x.sku === c.tire!.sku)?.size : <span className="text-warn">未提供</span>) },
    { k: "费用", f: (c) => (c.cost.amount !== null ? <span className="font-mono">{usd(c.cost.amount)} <span className="text-[10px] text-muted">{c.cost.type}</span></span> : <span className="text-warn">未提供</span>) },
    { k: "车身高度", f: (c) => (c.drop < 0.1 ? "原厂" : c.drop < 0.5 ? "微降" : "低趴") },
    { k: "来源", f: (c) => <SourceChip source={c.source} /> },
    { k: "完整度", f: (c) => <Completeness pct={caseCompleteness(c).pct} /> },
    { k: "我的车适配", f: (c) => { const p = partById(c.wheel.partId)!; return <FitBadge size="sm" status={checkWheelFit(p.wheelVariants!.find((x) => x.sku === c.wheel.sku), cat, myV?.trim).status} />; } },
  ];
  return (
    <>
      <PageHero kicker="FR-05 · 案例比较" title="CASE VS CASE" desc="并排比较视觉风格、零件、费用与数据可信度。" />
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        {cases.length < 2 ? (
          <div className="rounded-3xl border border-dashed border-line2 p-14 text-center">
            <p className="text-sm text-muted">至少选择 2 个案例进行比较（当前 {cases.length}）。</p>
            <div className="mt-6">
              <Btn href="/#feed">去选择案例</Btn>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="grid min-w-[720px] gap-px overflow-hidden rounded-3xl border border-line bg-line" style={{ gridTemplateColumns: `140px repeat(${cases.length}, 1fr)` }}>
              <div className="bg-bg2" />
              {cases.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="relative bg-bg2">
                  <img src={img(c.cover, 800)} alt="" className="aspect-[4/3] w-full object-cover" />
                  <button onClick={() => toggle(c.id)} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5" aria-label="移除">
                    <X size={12} />
                  </button>
                  <Link href={`/cases/${c.id}`} className="block p-3 font-display text-sm hover:text-accent">
                    {c.title}
                  </Link>
                </motion.div>
              ))}
              {rows.map((r) => (
                <div key={r.k} className="contents">
                  <div className="bg-bg2 p-3 text-xs text-muted">{r.k}</div>
                  {cases.map((c) => (
                    <div key={c.id} className="bg-bg2 p-3 text-sm">
                      {r.f(c)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
