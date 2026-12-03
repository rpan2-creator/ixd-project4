"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, ClipboardCopy, HelpCircle, Sparkles, X } from "lucide-react";
import { CASES, GLOSSARY, partById, vehicleById } from "@/lib/data";
import { checkWheelFit, usd } from "@/lib/logic";
import { useActiveVehicle, useStore } from "@/lib/store";
import { WheelSVG } from "@/components/CarRender";
import { Chip, DemoNote, FitBadge, Reveal, SplitText, Term, useHydrated } from "@/components/ui";

export function PartDetail({ id }: { id: string }) {
  const p = partById(id)!;
  const sp = useSearchParams();
  const h = useHydrated();
  const myV = useActiveVehicle();
  const notify = useStore((s) => s.notify);
  const cat = vehicleById(myV?.vehicleId ?? "");
  const [sku, setSku] = useState(sp.get("sku") ?? p.wheelVariants?.[0]?.sku ?? p.tireVariants?.[0]?.sku ?? "");
  const [finish, setFinish] = useState(p.finishes?.[0]);
  const [explain, setExplain] = useState<string | null>(null);
  const wv = p.wheelVariants?.find((v) => v.sku === sku);
  const tv = p.tireVariants?.find((v) => v.sku === sku);
  const fit = p.category === "wheel" ? checkWheelFit(wv, h ? cat : undefined, myV?.trim) : null;
  const usedIn = CASES.filter((c) => c.wheel.partId === p.id || c.tire?.partId === p.id);
  const price = wv?.price ?? tv?.price ?? p.unitPrice ?? 0;

  const summary =
    p.category === "wheel" && wv
      ? `一句话：这是一款 ${wv.dia} 寸、${wv.width} 宽的${p.construction}轮毂，${wv.offset < 35 ? "偏距较小，会更往外突出" : "偏距适中，更接近原厂位置"}，单只约 ${wv.weightLb} 磅。`
      : p.category === "tire" && tv
        ? `一句话：${tv.size} 表示宽 ${tv.size.split("/")[0]}mm、扁平比 ${tv.size.split("/")[1]?.slice(0, 2)}%、适配 ${tv.dia} 寸轮毂。${p.blurb}`
        : p.blurb;

  return (
    <div className="pt-28">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 md:px-10 lg:grid-cols-[1fr_1.1fr]">
        {/* visual */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[32px] border border-line bg-[radial-gradient(circle_at_50%_40%,#22232a,#060608_70%)]">
            <div className="ring-spin absolute h-[78%] w-[78%] rounded-full border border-dashed border-white/10" />
            <div className="absolute h-[64%] w-[64%] rounded-full shadow-[0_0_120px_rgba(255,90,31,.25)]" />
            {p.category === "wheel" ? (
              <motion.div key={sku + finish?.name} initial={{ rotate: -180, scale: 0.7, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} whileHover={{ rotate: 30 }}>
                <WheelSVG standalone design={p.design!} finish={finish?.hex ?? "#aaa"} dia={wv?.dia ?? 19} size={360} />
              </motion.div>
            ) : p.category === "tire" ? (
              <TireDecoder size={tv?.size ?? "255/35R19"} />
            ) : (
              <div className="font-display text-4xl text-muted">{p.model}</div>
            )}
            <div className="absolute bottom-5 left-5 font-mono text-[10px] text-muted">{sku || p.id}</div>
            <div className="absolute bottom-5 right-5">
              <Chip>示意图形 · 非产品照片</Chip>
            </div>
          </div>
          {p.finishes && (
            <div className="mt-4 flex gap-3">
              {p.finishes.map((f) => (
                <button key={f.name} onClick={() => setFinish(f)} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${finish?.name === f.name ? "border-accent" : "border-line text-muted"}`}>
                  <span className="h-4 w-4 rounded-full" style={{ background: f.hex }} /> {f.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* info */}
        <div className="space-y-8">
          <div>
            <div className="hud-label mb-2">P5 · Part & fitment · {p.category === "wheel" ? "轮毂" : p.category === "tire" ? "轮胎" : "配件"}</div>
            <div className="text-sm text-muted">{p.brand}</div>
            <h1 className="font-display text-4xl leading-none md:text-6xl">
              <SplitText text={p.model} stagger={0.025} />
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="font-display text-3xl">{usd(price)}</span>
              <span className="text-xs text-muted">/ {p.unitLabel ?? "只"}</span>
              <Chip>{p.priceType}</Chip>
              <Chip>更新 {p.updated}</Chip>
              <Chip>USD</Chip>
            </div>
            <p className="mt-4 rounded-2xl border border-line bg-white/[0.02] p-4 text-sm leading-relaxed">{summary}</p>
          </div>

          {(p.wheelVariants || p.tireVariants) && (
            <Reveal>
              <div className="hud-label mb-2">选择规格</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(p.wheelVariants ?? []).map((v) => {
                  const f = checkWheelFit(v, h ? cat : undefined, myV?.trim);
                  return (
                    <button key={v.sku} onClick={() => setSku(v.sku)} className={`flex items-center justify-between rounded-xl border p-3 text-left ${sku === v.sku ? "border-accent bg-accent/5" : "border-line hover:border-line2"}`}>
                      <span className="font-mono text-sm">
                        {v.dia}x{v.width} ET{v.offset} <span className="text-[10px] text-muted">{v.bolt}</span>
                      </span>
                      <FitBadge status={f.status} size="sm" />
                    </button>
                  );
                })}
                {(p.tireVariants ?? []).map((v) => (
                  <button key={v.sku} onClick={() => setSku(v.sku)} className={`flex items-center justify-between rounded-xl border p-3 text-left ${sku === v.sku ? "border-accent bg-accent/5" : "border-line hover:border-line2"}`}>
                    <span className="font-mono text-sm">{v.size}</span>
                    <span className="font-mono text-xs text-muted">{usd(v.price)}</span>
                  </button>
                ))}
              </div>
            </Reveal>
          )}

          {wv && (
            <Reveal>
              <div className="hud-label mb-2">规格（点击术语查看解释）</div>
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
                {[
                  ["diameter", "直径", `${wv.dia}"`],
                  ["width", "宽度", `${wv.width}J`],
                  ["offset", "偏距", `ET${wv.offset}`],
                  ["bolt", "孔距", wv.bolt],
                  ["centerbore", "中心孔", `${wv.cb} mm`],
                  ["", "重量", `${wv.weightLb} lb`],
                ].map(([k, l, v]) => (
                  <div key={l} className="bg-bg2 p-4">
                    <div className="text-xs text-muted">{k ? <Term k={k}>{l}</Term> : l}</div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-mono text-lg">{v}</span>
                      {k && (
                        <button onClick={() => setExplain(k)} className="text-fuchsia-300/70 hover:text-fuchsia-300" aria-label={`AI 解释 ${l}`}>
                          <Sparkles size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <AnimatePresence>
                {explain && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="mt-3 rounded-2xl border border-fuchsia-400/20 bg-fuchsia-400/5 p-4 text-sm">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex gap-2">
                          <Chip tone="ai">AI 整理</Chip>
                          <Chip>数据来源：术语词典 + 本页规格</Chip>
                        </div>
                        <button onClick={() => setExplain(null)} aria-label="关闭">
                          <X size={14} />
                        </button>
                      </div>
                      <b>{GLOSSARY[explain].term}</b>：{GLOSSARY[explain].long}
                      {cat && explain === "offset" && (
                        <p className="mt-2 text-muted">
                          结合你的 {cat.model}：数据中推荐 ET{cat.offsetRange[0]}–{cat.offsetRange[1]}，这款为 ET{wv.offset}。{wv.offset < cat.offsetRange[0] ? "它会比推荐范围更往外，可能需要卷边。" : wv.offset > cat.offsetRange[1] ? "它会更往里缩，注意与悬挂间隙。" : "落在数据范围内。"}（仍需实测确认）
                        </p>
                      )}
                      <p className="mt-2 text-xs text-accent2">建议向卖家确认：{GLOSSARY[explain].ask}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Reveal>
          )}

          {fit && (
            <Reveal>
              <div className="glass rounded-3xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="hud-label">适配状态 · 我的车</div>
                    <div className="text-sm">{h && myV ? `${myV.year} ${myV.make} ${myV.model} ${myV.trim}` : "未添加车辆"}</div>
                  </div>
                  <FitBadge status={fit.status} />
                </div>
                {fit.checks.length > 0 && (
                  <div className="mb-4">
                    <div className="hud-label mb-2">匹配依据（数据规则）</div>
                    <div className="space-y-1.5">
                      {fit.checks.map((c, i) => (
                        <motion.div key={c.key} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 rounded-lg bg-black/20 px-3 py-2 text-xs">
                          {c.ok === true ? <Check size={14} className="text-ok" /> : c.ok === false ? <X size={14} className="text-bad" /> : <AlertTriangle size={14} className="text-warn" />}
                          <span className="w-20 text-muted">{c.glossary ? <Term k={c.glossary}>{c.label}</Term> : c.label}</span>
                          <span className="font-mono">{c.detail}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="hud-label mb-2">信息缺口</div>
                    <ul className="space-y-1 text-xs text-warn">
                      {fit.gaps.map((g) => (
                        <li key={g}>· {g}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="hud-label mb-2 flex items-center justify-between">
                      购买前需核实
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(fit.questions.map((q, i) => `${i + 1}. ${q}`).join("\n"));
                          notify("问题清单已复制，可发给店家");
                        }}
                        className="flex items-center gap-1 normal-case tracking-normal text-accent"
                      >
                        <ClipboardCopy size={11} /> 复制
                      </button>
                    </div>
                    <ul className="space-y-1 text-xs">
                      {fit.questions.map((q) => (
                        <li key={q} className="flex gap-1.5">
                          <HelpCircle size={12} className="mt-0.5 shrink-0 text-accent2" /> {q}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {!myV && h && (
                  <Link href="/garage" className="mt-4 inline-block text-xs text-accent">
                    添加车辆 →
                  </Link>
                )}
                <p className="mt-4 text-[10px] text-dim">数据缺失时不默认「适配」。涉及安全或机械兼容请向专业人员核实。fitment 范围为演示数据。</p>
              </div>
            </Reveal>
          )}

          <Reveal>
            <div className="hud-label mb-2">购买入口</div>
            <div className="space-y-2">
              {p.merchants.map((m) => (
                <a key={m.name} href={m.url} target="_blank" rel="noopener noreferrer sponsored" className="group flex items-center justify-between rounded-2xl border border-line p-4 transition hover:border-accent/50 hover:bg-accent/5" data-cursor="hover">
                  <div>
                    <div className="text-sm">{m.name}</div>
                    <div className="flex gap-2 text-[11px] text-muted">
                      {m.type} {m.affiliate && <span className="text-warn">· 联盟链接（可能产生佣金）</span>}
                    </div>
                  </div>
                  <ArrowUpRight size={18} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                </a>
              ))}
            </div>
            <div className="mt-3">
              <DemoNote>价格为演示样例（{p.priceType} · {p.updated}）。接入商品 / affiliate API 后显示实时价格与库存；最终价格以商家为准。</DemoNote>
            </div>
          </Reveal>

          {usedIn.length > 0 && (
            <Reveal>
              <div className="hud-label mb-2">出现在这些真实案例中</div>
              <div className="flex flex-wrap gap-2">
                {usedIn.map((c) => (
                  <Link key={c.id} href={`/cases/${c.id}`} className="rounded-full border border-line px-3 py-1.5 text-xs hover:border-accent">
                    {c.title}
                  </Link>
                ))}
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </div>
  );
}

/* interactive tire-size decoder (FR-17) */
function TireDecoder({ size }: { size: string }) {
  const m = size.match(/(\d+)\/(\d+)Z?R(\d+)/);
  const [w, a, d] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 35, 19];
  const side = (w * a) / 100;
  const total = d * 25.4 + side * 2;
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="-160 -160 320 320" width={320} height={320} aria-hidden>
        <motion.circle r={140} fill="#0c0c0e" stroke={hover === "a" ? "var(--accent)" : "#222"} strokeWidth={hover === "a" ? 3 : 2} initial={{ scale: 0.6 }} animate={{ scale: 1 }} />
        {Array.from({ length: 48 }).map((_, i) => (
          <rect key={i} x={-3} y={-140} width={6} height={12} fill="#1b1b1e" transform={`rotate(${i * 7.5})`} />
        ))}
        <circle r={140 - side / 2.2} fill="#161618" stroke={hover === "d" ? "var(--accent)" : "#2a2a2e"} strokeWidth={hover === "d" ? 3 : 1} />
        <circle r={20} fill="#222" />
      </svg>
      <div className="mt-2 flex gap-1 font-mono text-2xl">
        <span onMouseEnter={() => setHover("w")} onMouseLeave={() => setHover(null)} className={hover === "w" ? "text-accent" : ""}>{w}</span>/
        <span onMouseEnter={() => setHover("a")} onMouseLeave={() => setHover(null)} className={hover === "a" ? "text-accent" : ""}>{a}</span>R
        <span onMouseEnter={() => setHover("d")} onMouseLeave={() => setHover(null)} className={hover === "d" ? "text-accent" : ""}>{d}</span>
      </div>
      <div className="mt-1 h-4 text-xs text-muted">
        {hover === "w" && `胎面宽度 ${w} mm`}
        {hover === "a" && `扁平比 ${a}% → 侧壁高 ${side.toFixed(0)} mm`}
        {hover === "d" && `适配 ${d} 寸轮毂`}
        {!hover && `总直径约 ${total.toFixed(0)} mm · 悬停数字查看`}
      </div>
    </div>
  );
}
