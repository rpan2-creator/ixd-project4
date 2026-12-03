"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Heart, Plus, Share2, Trash2 } from "lucide-react";
import { CASES, partById, vehicleById } from "@/lib/data";
import { buildBudget, checkWheelFit, finishHex, usd } from "@/lib/logic";
import { BuildStatus, encodeBuild, useStore } from "@/lib/store";
import { CarRender } from "@/components/CarRender";
import { CaseCard } from "@/components/CaseCard";
import { Btn, FitBadge, PageHero, useHydrated } from "@/components/ui";

const STATUSES: BuildStatus[] = ["想法", "比较中", "已购买", "已安装"];

export default function Builds() {
  const h = useHydrated();
  const builds = useStore((s) => s.builds);
  const vehicles = useStore((s) => s.vehicles);
  const favs = useStore((s) => s.favorites);
  const upsert = useStore((s) => s.upsertBuild);
  const remove = useStore((s) => s.removeBuild);
  const notify = useStore((s) => s.notify);
  const [tab, setTab] = useState<"builds" | "favs">("builds");
  const [filter, setFilter] = useState<BuildStatus | "全部">("全部");
  const [del, setDel] = useState<string | null>(null);
  if (!h) return <div className="h-screen" />;
  const shown = builds.filter((b) => filter === "全部" || b.status === filter);

  return (
    <>
      <PageHero kicker="My Builds · Step 10" title="SAVED BUILDS" desc="保存想法、比较中、已购买、已安装等状态；生成分享页或询价清单，与朋友或门店沟通。">
        <div className="mt-6 flex gap-1 rounded-full p-1 hairline w-fit">
          {([
            ["builds", `方案 ${builds.length}`],
            ["favs", `收藏案例 ${favs.length}`],
          ] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className="relative rounded-full px-4 py-2 text-sm">
              {tab === k && <motion.span layoutId="builds-tab" className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${tab === k ? "text-black" : "text-muted"}`}>{l}</span>
            </button>
          ))}
        </div>
      </PageHero>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        {tab === "builds" ? (
          <>
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {(["全部", ...STATUSES] as const).map((s) => (
                <button key={s} onClick={() => setFilter(s)} className={`rounded-full border px-3 py-1.5 text-xs ${filter === s ? "border-accent text-ink" : "border-line text-muted"}`}>
                  {s} {s !== "全部" && <span className="font-mono text-[10px] text-dim">{builds.filter((b) => b.status === s).length}</span>}
                </button>
              ))}
              <div className="ml-auto">
                <Btn href="/studio">
                  <Plus size={14} /> 新方案
                </Btn>
              </div>
            </div>
            {builds.length === 0 ? (
              <Empty title="NO BUILDS YET" desc="从一个案例开始，或直接在 Build Studio 创建方案。" cta={{ href: "/#feed", label: "去逛案例" }} />
            ) : (
              <motion.div layout className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence>
                  {shown.map((b, i) => {
                    const v = b.versions.find((x) => x.id === b.activeVersion) ?? b.versions[0];
                    const w = partById(v.config.wheelPartId)!;
                    const wv = w.wheelVariants!.find((x) => x.sku === v.config.wheelSku)!;
                    const myV = vehicles.find((x) => x.id === b.myVehicleId);
                    const cat = vehicleById(myV?.vehicleId ?? "");
                    const fit = checkWheelFit(wv, cat, myV?.trim);
                    const bud = buildBudget(v.config, cat);
                    const si = STATUSES.indexOf(b.status);
                    return (
                      <motion.div key={b.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.05 }} className="group overflow-hidden rounded-[24px] border border-line bg-bg2 hover:border-line2">
                        <Link href={`/studio?build=${b.id}`} className="block bg-[radial-gradient(ellipse_at_50%_20%,#1d1e24,#0a0a0c_70%)] px-4 pt-6" data-cursor="hover">
                          <CarRender bodyHex={v.config.bodyHex} design={w.design} finish={finishHex(w, v.config.finish)} dia={wv.dia} drop={v.config.drop} caliper={v.config.caliperHex} className="w-full transition-transform duration-700 group-hover:scale-105" />
                        </Link>
                        <div className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-medium">{b.name}</div>
                              <div className="text-xs text-muted">
                                {myV ? `${myV.year} ${myV.make} ${myV.model}` : "未绑定车辆"} · {b.versions.length} 个版本
                              </div>
                            </div>
                            <FitBadge status={fit.status} size="sm" />
                          </div>
                          <div className="flex items-center gap-1">
                            {STATUSES.map((s, k) => (
                              <button key={s} onClick={() => { upsert({ ...b, status: s, updatedAt: Date.now() }); notify(`状态：${s}`); }} className="group/s flex flex-1 flex-col items-center gap-1" aria-label={`设为${s}`}>
                                <motion.span className="h-1 w-full rounded-full" animate={{ background: k <= si ? "var(--accent)" : "rgba(255,255,255,.1)" }} />
                                <span className={`text-[10px] ${k === si ? "text-ink" : "text-dim group-hover/s:text-muted"}`}>{s}</span>
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono">
                              {usd(bud.low)}–{usd(bud.high)}
                            </span>
                            <div className="flex gap-1">
                              <button
                                onClick={async () => {
                                  await navigator.clipboard.writeText(`${location.origin}/share?d=${encodeBuild(b, myV)}`);
                                  notify("分享链接已复制");
                                }}
                                className="rounded-full p-2 hairline hover:bg-white/5"
                                aria-label="分享"
                              >
                                <Share2 size={13} />
                              </button>
                              {del === b.id ? (
                                <button onClick={() => { remove(b.id); setDel(null); }} className="rounded-full bg-bad px-3 text-[11px] text-black">
                                  确认删除
                                </button>
                              ) : (
                                <button onClick={() => setDel(b.id)} className="rounded-full p-2 hairline hover:text-bad" aria-label="删除">
                                  <Trash2 size={13} />
                                </button>
                              )}
                              <Link href={`/budget?build=${b.id}`} className="flex items-center gap-1 rounded-full bg-white/5 px-3 text-[11px] hairline">
                                预算 <ArrowRight size={11} />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </>
        ) : favs.length === 0 ? (
          <Empty title="NO FAVORITES" desc="在案例卡片上点 ♥ 收藏。" cta={{ href: "/#feed", label: "去逛案例" }} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CASES.filter((c) => favs.includes(c.id)).map((c) => (
              <CaseCard key={c.id} c={c} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Empty({ title, desc, cta }: { title: string; desc: string; cta: { href: string; label: string } }) {
  return (
    <div className="rounded-[28px] border border-dashed border-line2 p-16 text-center">
      <Heart className="mx-auto mb-4 text-muted" />
      <div className="font-display text-2xl">{title}</div>
      <p className="mt-2 text-sm text-muted">{desc}</p>
      <div className="mt-6">
        <Btn href={cta.href}>{cta.label}</Btn>
      </div>
    </div>
  );
}
