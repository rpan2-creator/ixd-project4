"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { partById, vehicleById } from "@/lib/data";
import { buildBudget, checkWheelFit, finishHex, usd } from "@/lib/logic";
import { Build, MyVehicle, decodeBuild } from "@/lib/store";
import { CarRender, CarStage } from "@/components/CarRender";
import { Btn, Chip, DemoNote, FitBadge, PageHero } from "@/components/ui";

function ShareInner() {
  const sp = useSearchParams();
  const [data, setData] = useState<{ b: Build; v?: MyVehicle } | null | undefined>(undefined);
  useEffect(() => setData(decodeBuild(sp.get("d") ?? "")), [sp]);
  if (data === undefined) return <div className="h-screen" />;
  if (!data) return <PageHero kicker="Share" title="LINK EXPIRED" desc="分享链接无效。" />;
  const { b, v } = data;
  const ver = b.versions.find((x) => x.id === b.activeVersion) ?? b.versions[0];
  const w = partById(ver.config.wheelPartId)!;
  const wv = w.wheelVariants!.find((x) => x.sku === ver.config.wheelSku)!;
  const t = partById(ver.config.tirePartId ?? "");
  const tv = t?.tireVariants?.find((x) => x.sku === ver.config.tireSku);
  const cat = vehicleById(v?.vehicleId ?? "");
  const fit = checkWheelFit(wv, cat, v?.trim);
  const bud = buildBudget(ver.config, cat);
  return (
    <>
      <PageHero kicker="Shared build · 分享页 / 询价清单" title={b.name} desc={v ? `${v.year} ${v.make} ${v.model} ${v.trim} · ${v.location}` : undefined} />
      <div className="mx-auto grid max-w-6xl gap-6 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr]">
        <CarStage caption="概念渲染">
          <div className="px-4 pb-4 pt-12">
            <CarRender bodyHex={ver.config.bodyHex} design={w.design} finish={finishHex(w, ver.config.finish)} dia={wv.dia} drop={ver.config.drop} caliper={ver.config.caliperHex} className="w-full" />
          </div>
        </CarStage>
        <div className="glass space-y-3 rounded-3xl p-5 text-sm">
          <div className="flex justify-between"><span className="text-muted">目标</span><span>{b.goal || "—"}</span></div>
          <div className="flex justify-between"><span className="text-muted">轮毂</span><span className="text-right">{w.brand} {w.model}<br /><span className="font-mono text-xs">{wv.dia}x{wv.width} ET{wv.offset} {wv.bolt} · {ver.config.finish}</span></span></div>
          <div className="flex justify-between"><span className="text-muted">轮胎</span><span className="font-mono text-xs">{tv ? `${t!.brand} ${tv.size}` : "—"}</span></div>
          <div className="flex items-center justify-between"><span className="text-muted">适配</span><FitBadge status={fit.status} size="sm" /></div>
          <div className="flex justify-between"><span className="text-muted">预估</span><span className="font-mono">{usd(bud.low)}–{usd(bud.high)}</span></div>
          <div className="flex flex-wrap gap-1"><Chip>{b.status}</Chip><Chip>USD · 演示数据</Chip></div>
          <div>
            <div className="hud-label mb-1">待确认问题</div>
            <ul className="space-y-1 text-xs text-muted">{fit.questions.map((q) => <li key={q}>· {q}</li>)}</ul>
          </div>
          <DemoNote>由 OFFSET 生成。同车型案例不代表适配保证，最终报价以商家为准。</DemoNote>
          <Btn href="/" className="w-full">在 OFFSET 中打开</Btn>
        </div>
      </div>
    </>
  );
}

export default function SharePage() {
  return (
    <Suspense>
      <ShareInner />
    </Suspense>
  );
}
