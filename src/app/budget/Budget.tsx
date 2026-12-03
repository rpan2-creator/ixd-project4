"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Download, MapPin, Navigation, Phone, Share2 } from "lucide-react";
import { SHOPS, partById, vehicleById } from "@/lib/data";
import { BuildConfig, META, buildBudget, checkWheelFit, usd } from "@/lib/logic";
import { encodeBuild, useStore } from "@/lib/store";
import { Btn, Chip, DemoNote, FitBadge, PageHero, Reveal, Ticker, useHydrated } from "@/components/ui";

const SAMPLE: BuildConfig = { wheelPartId: "bbs-cir", wheelSku: "CIR-2085-112-35", finish: "Platinum Silver", tirePartId: "michelin-ps4s", tireSku: "PS4S-2553519", drop: 0.2, bodyHex: "#0d0d0f", caliperHex: "#d8261c" };
const COLORS = ["var(--accent)", "var(--accent-2)", "#8b8b93", "#55555d", "#3dff8a", "#ffc23d", "#6b7cff"];

export function Budget() {
  const h = useHydrated();
  const sp = useSearchParams();
  const builds = useStore((s) => s.builds);
  const vehicles = useStore((s) => s.vehicles);
  const notify = useStore((s) => s.notify);
  const [selected, setSelected] = useState<string | null>(sp.get("build"));
  const build = builds.find((b) => b.id === selected) ?? builds[0];
  const version = build?.versions.find((v) => v.id === build.activeVersion) ?? build?.versions[0];
  const cfg = version?.config ?? SAMPLE;
  const myV = vehicles.find((v) => v.id === build?.myVehicleId) ?? vehicles[0];
  const cat = vehicleById(myV?.vehicleId ?? "");
  const { lines, low, high } = buildBudget(cfg, h ? cat : undefined);
  const wheel = partById(cfg.wheelPartId)!;
  const wv = wheel.wheelVariants!.find((v) => v.sku === cfg.wheelSku)!;
  const tire = partById(cfg.tirePartId ?? "");
  const tv = tire?.tireVariants?.find((v) => v.sku === cfg.tireSku);
  const fit = checkWheelFit(wv, h ? cat : undefined, myV?.trim);
  const mid = (low + high) / 2;

  const inquiry = () =>
    [
      `询价清单 — ${build?.name ?? "示例方案"}`,
      `车辆：${myV ? `${myV.year} ${myV.make} ${myV.model} ${myV.trim}` : "未填写"}`,
      `轮毂：${wheel.brand} ${wheel.model} ${wv.dia}x${wv.width} ET${wv.offset} ${wv.bolt} (${cfg.finish}) ×4`,
      tv ? `轮胎：${tire!.brand} ${tire!.model} ${tv.size} ×4` : "",
      `需要服务：安装、动平衡、四轮定位、TPMS`,
      `平台估算：${usd(low)}–${usd(high)}（${META.currency}, ${META.region}, ${META.date}，演示数据）`,
      `适配状态：${fit.status}；待确认：${fit.questions.join("；")}`,
    ]
      .filter(Boolean)
      .join("\n");

  return (
    <>
      <PageHero kicker="P6 · Budget & next step · Step 8–9" title="WHAT IT COSTS" desc="汇总零件价、估算安装费、配套部件与总价区间。每项标注来源、地区、币种和数据日期 —— 最终报价以商家为准。">
        {h && builds.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {builds.map((b) => (
              <button key={b.id} onClick={() => setSelected(b.id)} className={`rounded-full border px-3 py-1.5 text-xs ${b.id === build?.id ? "border-accent bg-accent/10" : "border-line text-muted"}`}>
                {b.name}
              </button>
            ))}
          </div>
        )}
        {h && !build && (
          <div className="mt-6 max-w-lg">
            <DemoNote>你还没有保存方案，下面展示一个示例方案的预算。去 <Link href="/studio" className="text-accent">Build Studio</Link> 创建你的方案。</DemoNote>
          </div>
        )}
      </PageHero>

      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-[28px] border border-line bg-bg2 p-6 md:p-10">
              <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/20 blur-[100px]" />
              <div className="hud-label">预估总价区间</div>
              <div className="mt-2 flex flex-wrap items-baseline gap-3 font-display text-5xl md:text-7xl">
                <Ticker value={low} format={usd} />
                <span className="text-2xl text-muted">→</span>
                <Ticker value={high} format={usd} className="text-muted" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip>{META.currency}</Chip>
                <Chip>地区 {META.region}</Chip>
                <Chip>数据日期 {META.date}</Chip>
                <Chip tone="warn">估算 · 非报价</Chip>
              </div>
              {/* stacked bar */}
              <div className="mt-8 flex h-4 w-full overflow-hidden rounded-full bg-white/5">
                {lines.map((l, i) => (
                  <motion.div key={l.label} title={l.label} initial={{ width: 0 }} whileInView={{ width: `${(((l.low + l.high) / 2) / mid) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.2, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }} style={{ background: COLORS[i % COLORS.length] }} className="h-full border-r border-bg2" />
                ))}
              </div>
              {build && (
                <div className="mt-6">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">方案预算上限</span>
                    <span className={high > build.budget ? "text-bad" : "text-ok"}>
                      {usd(build.budget)} · {high > build.budget ? `上限可能超出 ${usd(high - build.budget)}` : "在预算内"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Reveal>

          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-line">
              <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-line bg-white/[0.02] px-5 py-3 text-[10px] uppercase tracking-widest text-muted md:grid-cols-[1.4fr_1fr_1fr_auto]">
                <span>项目</span>
                <span className="hidden md:block">价格属性</span>
                <span className="hidden md:block">来源 · 日期</span>
                <span className="text-right">金额</span>
              </div>
              {lines.map((l, i) => (
                <motion.div key={l.label} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line px-5 py-4 last:border-0 hover:bg-white/[0.02] md:grid-cols-[1.4fr_1fr_1fr_auto]">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    {l.partId ? (
                      <Link href={`/parts/${l.partId}`} className="text-sm hover:text-accent">
                        {l.label}
                      </Link>
                    ) : (
                      <span className="text-sm">{l.label}</span>
                    )}
                  </div>
                  <span className="hidden text-xs text-muted md:block">{l.type}</span>
                  <span className="hidden text-xs text-muted md:block">
                    {l.source} · {l.date}
                  </span>
                  <span className="text-right font-mono text-sm">{l.low === l.high ? usd(l.low) : `${usd(l.low)}–${usd(l.high)}`}</span>
                </motion.div>
              ))}
            </div>
          </Reveal>

          <Reveal>
            <h2 className="mb-4 font-display text-2xl">BUY · 购买入口</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[wheel, tire].filter(Boolean).flatMap((p) =>
                p!.merchants.slice(0, 2).map((m) => (
                  <a key={p!.id + m.name} href={m.url} target="_blank" rel="noopener noreferrer sponsored" className="group flex items-center justify-between rounded-2xl border border-line p-4 transition hover:border-accent/50" data-cursor="hover">
                    <div>
                      <div className="text-sm">
                        {p!.brand} {p!.model}
                      </div>
                      <div className="text-[11px] text-muted">
                        {m.name} · {m.type}
                        {m.affiliate && <span className="text-warn"> · 联盟链接</span>}
                      </div>
                    </div>
                    <ArrowUpRight size={16} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                  </a>
                ))
              )}
            </div>
            <p className="mt-2 text-[11px] text-muted">带佣金的购买链接已明确标注。</p>
          </Reveal>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="glass rounded-3xl p-5">
            <div className="hud-label mb-3">方案摘要 · AI-04</div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">轮毂</span>
                <span className="text-right">
                  {wheel.brand} {wheel.model}
                  <br />
                  <span className="font-mono text-xs text-accent2">
                    {wv.dia}x{wv.width} ET{wv.offset}
                  </span>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">轮胎</span>
                <span className="font-mono text-xs">{tv?.size ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">适配</span>
                <FitBadge status={fit.status} size="sm" />
              </div>
              <div className="flex justify-between">
                <span className="text-muted">信息缺口</span>
                <span className="text-right text-xs text-warn">{fit.gaps.length} 项</span>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Btn
                onClick={async () => {
                  await navigator.clipboard.writeText(inquiry());
                  notify("询价清单已复制");
                }}
              >
                <Share2 size={13} /> 复制询价清单
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(new Blob([inquiry()], { type: "text/plain" }));
                  a.download = "inquiry-list.txt";
                  a.click();
                }}
              >
                <Download size={13} /> 导出方案摘要
              </Btn>
              {build && (
                <Btn
                  variant="line"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`${location.origin}/share?d=${encodeBuild(build, myV)}`);
                    notify("分享页链接已复制");
                  }}
                >
                  生成分享页链接
                </Btn>
              )}
            </div>
          </div>

          <div className="glass rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="hud-label">附近能装的门店</span>
              <Link href="/shops" className="flex items-center gap-1 text-xs text-accent">
                地图 <ArrowRight size={12} />
              </Link>
            </div>
            <div className="space-y-2">
              {SHOPS.filter((s) => s.services.some((x) => x.includes("轮毂") || x.includes("轮胎")))
                .sort((a, b) => a.dist - b.dist)
                .slice(0, 3)
                .map((s) => (
                  <div key={s.id} className="rounded-2xl border border-line p-3">
                    <div className="flex items-center justify-between text-sm">
                      {s.name}
                      <span className="font-mono text-xs text-muted">{s.dist} mi</span>
                    </div>
                    <div className="text-[11px] text-muted">{s.services.join(" · ")}</div>
                    <div className="mt-2 flex gap-2">
                      <a href={`tel:${s.phone}`} className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] hairline">
                        <Phone size={10} /> 联系
                      </a>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.addr)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] hairline">
                        <Navigation size={10} /> 导航
                      </a>
                    </div>
                  </div>
                ))}
            </div>
            <div className="mt-3 flex items-center gap-1 text-[10px] text-dim">
              <MapPin size={10} /> 演示门店数据
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
