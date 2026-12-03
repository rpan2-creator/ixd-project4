"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Camera, Check, ChevronRight, Columns2, Copy, Image as ImageIcon, Loader2, Pencil, Plus, RotateCcw, Save, Share2, Sparkles, Undo2, X } from "lucide-react";
import { CASES, STYLES, img, partById, vehicleById } from "@/lib/data";
import { BuildConfig, buildBudget, checkWheelFit, finishHex, tireParts, usd, wheelParts } from "@/lib/logic";
import { Build, BuildStatus, BuildVersion, encodeBuild, uid, useActiveVehicle, useStore } from "@/lib/store";
import { CarRender, CarStage, WheelSVG } from "@/components/CarRender";
import { Btn, Chip, DemoNote, FitBadge, PageHero, Term, Ticker, useHydrated } from "@/components/ui";

const BODY = ["#0d0d0f", "#e9eaec", "#bfc3c8", "#7d8085", "#a3141b", "#1c4ea8", "#1f4a3c", "#d6d3cc", "#c46a1a"];
const CALIPER = ["#d8261c", "#f2c230", "#111111", "#c9ccd1", "#2f6fdc"];
const STATUSES: BuildStatus[] = ["想法", "比较中", "已购买", "已安装"];

const DEFAULT_CFG: BuildConfig = { wheelPartId: "bbs-cir", wheelSku: "CIR-2085-112-35", finish: "Platinum Silver", tirePartId: "michelin-ps4s", tireSku: "PS4S-2553519", drop: 0.2, bodyHex: "#0d0d0f", caliperHex: "#d8261c" };

export function Studio() {
  const h = useHydrated();
  const sp = useSearchParams();
  const router = useRouter();
  const builds = useStore((s) => s.builds);
  const upsert = useStore((s) => s.upsertBuild);
  const myV = useActiveVehicle();
  const buildId = sp.get("build");
  const build = builds.find((b) => b.id === buildId);

  if (!h) return <div className="h-screen" />;
  if (!build)
    return (
      <StartScreen
        builds={builds}
        onCreate={(b) => {
          upsert(b);
          router.replace(`/studio?build=${b.id}`);
        }}
        myVehicleId={myV?.id}
      />
    );
  return <Workspace build={build} initialTab={sp.get("tab") === "photo" ? "photo" : "render"} />;
}

/* ───────── Step 5: create plan ───────── */
function StartScreen({ builds, onCreate, myVehicleId }: { builds: Build[]; onCreate: (b: Build) => void; myVehicleId?: string }) {
  const [goal, setGoal] = useState("");
  const [style, setStyle] = useState("OEM+");
  const [budget, setBudget] = useState(4000);
  const [usage, setUsage] = useState("日常通勤");
  const myV = useActiveVehicle();
  const create = () => {
    const vid = uid();
    let cfg = { ...DEFAULT_CFG };
    const cat = vehicleById(myV?.vehicleId ?? "");
    if (cat) {
      // pick first wheel SKU that matches the user's bolt pattern
      for (const p of wheelParts()) {
        const v = p.wheelVariants!.find((x) => x.bolt === cat.bolt && checkWheelFit(x, cat, myV?.trim).status !== "nofit");
        if (v) {
          cfg = { ...cfg, wheelPartId: p.id, wheelSku: v.sku, finish: p.finishes![0].name };
          break;
        }
      }
    }
    onCreate({ id: uid(), name: goal ? goal.slice(0, 18) : `${style} 方案`, myVehicleId, goal, style, budget, usage, versions: [{ id: vid, name: "版本 A", config: cfg, createdAt: Date.now() }], activeVersion: vid, status: "想法", updatedAt: Date.now() });
  };
  return (
    <>
      <PageHero kicker="P4 · Build Studio · Step 5" title="START A BUILD" desc="选择目标、风格、预算和日常使用需求；也可以从案例一键复制方向，再更换或增删零件。" />
      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 md:px-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="glass space-y-6 rounded-3xl p-6 md:p-8">
          <label className="block">
            <span className="hud-label">改装目标</span>
            <textarea value={goal} onChange={(e) => setGoal(e.target.value)} rows={2} placeholder="想更运动一点，但日常通勤要舒服" className="mt-2 w-full rounded-xl border border-line bg-black/30 p-3 text-sm outline-none focus:border-accent" />
          </label>
          <div>
            <span className="hud-label">目标风格</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {STYLES.map((s) => (
                <button key={s.id} onClick={() => setStyle(s.id)} className={`relative overflow-hidden rounded-xl border p-3 text-left transition ${style === s.id ? "border-accent" : "border-line hover:border-line2"}`}>
                  <img src={img(s.img, 400)} alt="" className={`absolute inset-0 h-full w-full object-cover transition ${style === s.id ? "opacity-40" : "opacity-15"}`} />
                  <span className="relative block font-display text-xs">{s.label}</span>
                  <span className="relative block text-[10px] text-muted">{s.desc}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between">
              <span className="hud-label">预算上限</span>
              <span className="font-mono text-sm text-accent">
                <Ticker value={budget} format={usd} />
              </span>
            </div>
            <input type="range" min={1500} max={10000} step={250} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-3 w-full" aria-label="预算上限" />
          </div>
          <div>
            <span className="hud-label">日常使用</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {["日常通勤", "周末山路", "赛道日 + 日常", "展示 / 车聚"].map((u) => (
                <button key={u} onClick={() => setUsage(u)} className={`rounded-full border px-3 py-1.5 text-xs ${usage === u ? "border-accent bg-accent/10" : "border-line text-muted"}`}>
                  {u}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted">{myV ? `车辆：${myV.year} ${myV.make} ${myV.model}` : "未添加车辆 —— 适配状态将显示「暂无数据」"}</span>
            <Btn onClick={create}>
              <Plus size={14} /> 创建方案
            </Btn>
          </div>
        </div>
        <div className="space-y-4">
          <div className="hud-label">或：从案例复制方向</div>
          {CASES.filter((c) => !myV || c.vehicleId === myV.vehicleId).concat(myV ? [] : []).slice(0, 4).map((c) => (
            <Link key={c.id} href={`/cases/${c.id}`} className="group flex items-center gap-4 rounded-2xl border border-line p-2 hover:border-line2" data-cursor="hover">
              <img src={img(c.cover, 300)} alt="" className="h-16 w-24 rounded-xl object-cover" />
              <div className="flex-1">
                <div className="text-sm">{c.title}</div>
                <div className="text-xs text-muted">{c.styles.join(" · ")}</div>
              </div>
              <ChevronRight size={16} className="text-muted group-hover:text-accent" />
            </Link>
          ))}
          {builds.length > 0 && (
            <>
              <div className="hud-label pt-4">继续已有方案</div>
              {builds.slice(0, 4).map((b) => (
                <Link key={b.id} href={`/studio?build=${b.id}`} className="flex items-center justify-between rounded-2xl border border-line p-4 text-sm hover:border-line2">
                  {b.name} <Chip>{b.status}</Chip>
                </Link>
              ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ───────── Steps 6–8: preview, compare, fitment, budget ───────── */
function Workspace({ build, initialTab }: { build: Build; initialTab: "render" | "photo" }) {
  const upsert = useStore((s) => s.upsertBuild);
  const notify = useStore((s) => s.notify);
  const vehicles = useStore((s) => s.vehicles);
  const myV = vehicles.find((v) => v.id === build.myVehicleId) ?? vehicles[0];
  const cat = vehicleById(myV?.vehicleId ?? "");
  const version = build.versions.find((v) => v.id === build.activeVersion) ?? build.versions[0];
  const [cfg, setCfg] = useState<BuildConfig>(version.config);
  const [tab, setTab] = useState<"render" | "photo" | "case">(initialTab);
  const [spin, setSpin] = useState("0");
  const [compare, setCompare] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const fromCase = CASES.find((c) => c.id === build.fromCaseId);

  useEffect(() => setCfg(version.config), [version.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const wheel = partById(cfg.wheelPartId)!;
  const wv = wheel.wheelVariants!.find((v) => v.sku === cfg.wheelSku) ?? wheel.wheelVariants![0];
  const fit = checkWheelFit(wv, cat, myV?.trim);
  const budget = buildBudget(cfg, cat);
  const dirty = JSON.stringify(cfg) !== JSON.stringify(version.config);

  const patch = (p: Partial<BuildConfig>) => setCfg((c) => ({ ...c, ...p }));
  const save = (asNew = false) => {
    const now = Date.now();
    let versions: BuildVersion[];
    let active = build.activeVersion;
    if (asNew) {
      const id = uid();
      versions = [...build.versions, { id, name: `版本 ${String.fromCharCode(65 + build.versions.length)}`, config: cfg, createdAt: now }];
      active = id;
    } else versions = build.versions.map((v) => (v.id === version.id ? { ...v, config: cfg } : v));
    upsert({ ...build, versions, activeVersion: active, updatedAt: now, status: versions.length > 1 && build.status === "想法" ? "比较中" : build.status });
    notify(asNew ? "已保存为新版本" : "方案已保存");
  };

  return (
    <div className="pt-24">
      {/* header */}
      <div className="mx-auto max-w-[1500px] px-5 md:px-8">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Link href="/builds" className="hud-label hover:text-ink">
            My Builds
          </Link>
          <ChevronRight size={12} className="text-dim" />
          {editingName ? (
            <input autoFocus defaultValue={build.name} onBlur={(e) => { upsert({ ...build, name: e.target.value || build.name }); setEditingName(false); }} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} className="rounded bg-white/5 px-2 font-display text-lg outline-none" />
          ) : (
            <button onClick={() => setEditingName(true)} className="group flex items-center gap-2 font-display text-lg">
              {build.name} <Pencil size={12} className="text-muted opacity-0 group-hover:opacity-100" />
            </button>
          )}
          <select value={build.status} onChange={(e) => upsert({ ...build, status: e.target.value as BuildStatus })} className="rounded-full border border-line bg-black/30 px-3 py-1 text-xs" aria-label="方案状态">
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {myV ? (
              <Chip tone={cat ? "ok" : "warn"}>
                {myV.year} {myV.make} {myV.model} {myV.trim}
              </Chip>
            ) : (
              <Link href="/garage">
                <Chip tone="warn">添加车辆以检查适配 →</Chip>
              </Link>
            )}
            <ShareButton build={build} />
          </div>
        </div>
        <div className="mb-4 flex flex-wrap gap-2 text-xs text-muted">
          <span>目标：{build.goal || "—"}</span>·<span>风格：{build.style}</span>·<span>预算 ≤ {usd(build.budget)}</span>·<span>{build.usage}</span>
          {fromCase && (
            <>
              ·
              <Link href={`/cases/${fromCase.id}`} className="text-accent">
                来自案例 {fromCase.title}
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-5 px-5 md:px-8 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {/* stage */}
          <div className="relative">
            <div className="absolute left-4 top-4 z-10 flex gap-1 rounded-full bg-black/50 p-1 backdrop-blur">
              {([
                ["render", "概念渲染", Sparkles],
                ["photo", "我的照片", Camera],
                ["case", "案例对照", Columns2],
              ] as const).map(([k, l, Icon]) => (
                <button key={k} onClick={() => setTab(k)} disabled={k === "case" && !fromCase} className="relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs disabled:opacity-30">
                  {tab === k && <motion.span layoutId="stage-tab" className="absolute inset-0 rounded-full bg-white" />}
                  <span className={`relative flex items-center gap-1.5 ${tab === k ? "text-black" : "text-muted"}`}>
                    <Icon size={12} /> {l}
                  </span>
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              {tab === "render" && (
                <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <CarStage>
                    <div className="px-2 pb-6 pt-16 md:px-10">
                      <CarRender bodyHex={cfg.bodyHex} design={wheel.design} finish={finishHex(wheel, cfg.finish)} dia={wv.dia} drop={cfg.drop} caliper={cfg.caliperHex} spinKey={spin} className="w-full" />
                    </div>
                    <div className="absolute right-4 top-4 flex items-center gap-2">
                      <Chip tone="ai">概念效果 · 不代表实际尺寸 / 安装结果</Chip>
                    </div>
                    <div className="absolute bottom-4 left-4 font-mono text-[10px] text-muted">
                      {wheel.brand} {wheel.model} · {wv.dia}x{wv.width} ET{wv.offset} · {cfg.finish}
                    </div>
                  </CarStage>
                </motion.div>
              )}
              {tab === "photo" && (
                <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <PhotoPreview photo={myV?.photo} prompt={`${build.style} style, ${wheel.brand} ${wheel.model} wheels in ${cfg.finish}, ${wv.dia} inch`} finish={finishHex(wheel, cfg.finish)} />
                </motion.div>
              )}
              {tab === "case" && fromCase && (
                <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-3 md:grid-cols-2">
                  <div className="relative overflow-hidden rounded-3xl border border-line">
                    <img src={img(fromCase.cover, 1200)} alt="案例图（示意）" className="aspect-[4/3] h-full w-full object-cover" />
                    <span className="absolute left-3 top-14 rounded-full bg-black/60 px-2 py-0.5 text-[10px]">案例图 · {fromCase.title}</span>
                  </div>
                  <CarStage caption="我的方案 · 概念渲染">
                    <div className="flex aspect-[4/3] items-center px-4">
                      <CarRender bodyHex={cfg.bodyHex} design={wheel.design} finish={finishHex(wheel, cfg.finish)} dia={wv.dia} drop={cfg.drop} caliper={cfg.caliperHex} className="w-full" />
                    </div>
                  </CarStage>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* version bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="hud-label mr-1">版本</span>
            {build.versions.map((v) => (
              <button key={v.id} onClick={() => upsert({ ...build, activeVersion: v.id })} className={`relative rounded-full border px-3 py-1.5 text-xs transition ${v.id === version.id ? "border-accent text-ink" : "border-line text-muted hover:text-ink"}`}>
                {v.name}
                {v.id === version.id && dirty && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-accent" />}
              </button>
            ))}
            <div className="ml-auto flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={() => setCfg(version.config)} disabled={!dirty}>
                <Undo2 size={13} /> 撤销
              </Btn>
              <Btn variant="ghost" onClick={() => save(true)}>
                <Copy size={13} /> 存为新版本
              </Btn>
              <Btn onClick={() => save(false)} disabled={!dirty}>
                <Save size={13} /> 保存
              </Btn>
              <Btn variant="line" onClick={() => setCompare(true)} disabled={build.versions.length < 2}>
                <Columns2 size={13} /> 比较版本
              </Btn>
            </div>
          </div>

          {/* configurator cards (ref: Colors / Wheels / Lights row) */}
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Wheels · 轮毂款式" className="lg:col-span-2">
              <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                {wheelParts().map((p) => {
                  const on = p.id === cfg.wheelPartId;
                  const vv = (cat && p.wheelVariants!.find((x) => x.bolt === cat.bolt)) || p.wheelVariants![0];
                  return (
                    <motion.button
                      key={p.id}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        patch({ wheelPartId: p.id, wheelSku: vv.sku, finish: p.finishes![0].name });
                        setSpin(p.id + Date.now());
                      }}
                      className={`group flex w-[120px] shrink-0 flex-col items-center rounded-2xl border p-2 transition ${on ? "border-accent bg-accent/5" : "border-line hover:border-line2"}`}
                      aria-pressed={on}
                    >
                      <div className="transition-transform duration-700 group-hover:rotate-[60deg]">
                        <WheelSVG standalone design={p.design!} finish={p.finishes![0].hex} dia={vv.dia} size={84} />
                      </div>
                      <div className="mt-1 w-full truncate text-center text-[11px]">{p.brand}</div>
                      <div className="w-full truncate text-center text-[10px] text-muted">{p.model}</div>
                      <div className="font-mono text-[10px] text-accent2">from {usd(Math.min(...p.wheelVariants!.map((x) => x.price)))}</div>
                    </motion.button>
                  );
                })}
              </div>
            </Panel>
            <Panel title="Finish · 颜色">
              <div className="flex flex-wrap gap-3">
                {wheel.finishes!.map((f) => (
                  <button key={f.name} onClick={() => patch({ finish: f.name })} className="group flex flex-col items-center gap-1" aria-pressed={cfg.finish === f.name} title={f.name}>
                    <motion.span animate={{ scale: cfg.finish === f.name ? 1.15 : 1 }} className={`block h-10 w-10 rounded-full border-2 ${cfg.finish === f.name ? "border-accent" : "border-transparent"}`} style={{ background: `radial-gradient(circle at 30% 30%, #fff8, ${f.hex} 55%)` }} />
                    <span className="max-w-[72px] truncate text-[10px] text-muted">{f.name}</span>
                  </button>
                ))}
              </div>
              <div className="hud-label mb-2 mt-4">车身 Body（仅预览）</div>
              <div className="flex flex-wrap gap-2">
                {BODY.map((c) => (
                  <button key={c} onClick={() => patch({ bodyHex: c })} className={`h-6 w-6 rounded-full border-2 transition hover:scale-110 ${cfg.bodyHex === c ? "border-accent" : "border-line"}`} style={{ background: c }} aria-label={`车身颜色 ${c}`} />
                ))}
              </div>
              <div className="hud-label mb-2 mt-4">卡钳 Caliper（仅预览）</div>
              <div className="flex gap-2">
                {CALIPER.map((c) => (
                  <button key={c} onClick={() => patch({ caliperHex: c })} className={`h-6 w-6 rounded-md border-2 transition hover:scale-110 ${cfg.caliperHex === c ? "border-accent" : "border-line"}`} style={{ background: c }} aria-label={`卡钳颜色 ${c}`} />
                ))}
              </div>
            </Panel>
            <Panel title="Size · 规格 SKU" className="lg:col-span-2">
              <div className="grid gap-2 sm:grid-cols-2">
                {wheel.wheelVariants!.map((v) => {
                  const f = checkWheelFit(v, cat, myV?.trim);
                  const on = v.sku === cfg.wheelSku;
                  return (
                    <button key={v.sku} onClick={() => { patch({ wheelSku: v.sku }); setSpin(v.sku + Date.now()); }} className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${on ? "border-accent bg-accent/5" : "border-line hover:border-line2"}`}>
                      <div>
                        <div className="font-mono text-sm">
                          {v.dia}x{v.width} ET{v.offset}
                        </div>
                        <div className="font-mono text-[10px] text-muted">
                          {v.bolt} · CB {v.cb} · {v.weightLb}lb · {usd(v.price)}/只
                        </div>
                      </div>
                      <FitBadge status={f.status} size="sm" />
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-muted">
                <Term k="diameter">直径</Term>
                <Term k="width">宽度</Term>
                <Term k="offset">偏距 ET</Term>
                <Term k="bolt">孔距</Term>
              </div>
            </Panel>
            <Panel title="Tires · 轮胎 & 高度">
              <select
                value={`${cfg.tirePartId}|${cfg.tireSku}`}
                onChange={(e) => {
                  const [p, s] = e.target.value.split("|");
                  patch({ tirePartId: p, tireSku: s });
                }}
                className="w-full rounded-xl border border-line bg-black/30 px-3 py-2 text-xs"
                aria-label="选择轮胎"
              >
                {tireParts().map((p) => (
                  <optgroup key={p.id} label={`${p.brand} ${p.model}`}>
                    {p.tireVariants!.map((t) => (
                      <option key={t.sku} value={`${p.id}|${t.sku}`}>
                        {t.size} · {usd(t.price)} {t.dia !== wv.dia ? "（直径不匹配）" : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              {(() => {
                const tv = partById(cfg.tirePartId ?? "")?.tireVariants?.find((t) => t.sku === cfg.tireSku);
                return tv && tv.dia !== wv.dia ? <div className="mt-2 text-[11px] text-bad">⚠ 轮胎 {tv.dia}" 与轮毂 {wv.dia}" 不匹配</div> : null;
              })()}
              <div className="mt-4 flex justify-between">
                <span className="hud-label">车身高度（视觉）</span>
                <span className="font-mono text-[10px] text-muted">{cfg.drop < 0.1 ? "原厂" : cfg.drop < 0.5 ? "微降" : "低趴"}</span>
              </div>
              <input type="range" min={0} max={1} step={0.05} value={cfg.drop} onChange={(e) => patch({ drop: Number(e.target.value) })} className="mt-2 w-full" aria-label="车身高度" />
              <p className="mt-2 text-[10px] text-muted">降低车身会影响偏距与间隙判断，需要专业确认。</p>
            </Panel>
          </div>
        </div>

        {/* right rail: fitment + budget */}
        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <div className="glass rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="hud-label">Fitment · Step 7</span>
              <AnimatePresence mode="wait">
                <motion.span key={fit.status} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
                  <FitBadge status={fit.status} />
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="space-y-1.5 text-[11px]">
              {fit.checks.map((c) => (
                <motion.div layout key={c.key} className="flex items-center gap-2">
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full ${c.ok === true ? "bg-ok/20 text-ok" : c.ok === false ? "bg-bad/20 text-bad" : "bg-warn/20 text-warn"}`}>{c.ok === true ? <Check size={10} /> : c.ok === false ? <X size={10} /> : "?"}</span>
                  <span className="w-16 text-muted">{c.label}</span>
                  <span className="flex-1 truncate font-mono" title={c.detail}>
                    {c.detail}
                  </span>
                </motion.div>
              ))}
              {fit.checks.length === 0 && <div className="text-muted">{fit.gaps.join("；")}</div>}
            </div>
            <Link href={`/parts/${wheel.id}?sku=${wv.sku}`} className="mt-4 flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs hover:bg-white/10">
              匹配依据 · 信息缺口 · 待确认问题 <ArrowRight size={12} />
            </Link>
            <p className="mt-2 text-[10px] text-dim">状态由数据规则判定，AI 仅负责解释。</p>
          </div>

          <div className="glass rounded-3xl p-5">
            <div className="hud-label mb-2">Budget · Step 8</div>
            <div className="font-display text-3xl">
              <Ticker value={budget.low} format={usd} />
              <span className="text-lg text-muted"> – </span>
              <Ticker value={budget.high} format={usd} className="text-xl text-muted" />
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full" animate={{ width: `${Math.min(100, (budget.high / build.budget) * 100)}%`, background: budget.high > build.budget ? "var(--bad)" : budget.low > build.budget * 0.85 ? "var(--warn)" : "var(--ok)" }} />
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-muted">
              <span>预算上限 {usd(build.budget)}</span>
              <span>{budget.high > build.budget ? `可能超出 ${usd(budget.high - build.budget)}` : "在预算内"}</span>
            </div>
            <div className="mt-3 space-y-1 text-[11px]">
              {budget.lines.slice(0, 4).map((l) => (
                <div key={l.label} className="flex justify-between gap-2">
                  <span className="truncate text-muted">{l.label}</span>
                  <span className="font-mono">{l.low === l.high ? usd(l.low) : `${usd(l.low)}–${usd(l.high)}`}</span>
                </div>
              ))}
            </div>
            <Link href={`/budget?build=${build.id}`} className="mt-4 flex items-center justify-between rounded-xl bg-accent px-3 py-2.5 text-xs font-medium text-black">
              预算明细与下一步 <ArrowRight size={12} />
            </Link>
            <p className="mt-2 text-[10px] text-dim">
              USD · NY · 数据日期见明细 · 最终报价以商家为准
            </p>
          </div>
        </aside>
      </div>

      <AnimatePresence>{compare && <VersionCompare build={build} vehicleId={cat?.id} trim={myV?.trim} onClose={() => setCompare(false)} />}</AnimatePresence>
    </div>
  );
}

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border border-line bg-bg2 p-4 ${className}`}>
      <div className="hud-label mb-3">{title}</div>
      {children}
    </div>
  );
}

function ShareButton({ build }: { build: Build }) {
  const notify = useStore((s) => s.notify);
  const v = useStore((s) => s.vehicles.find((x) => x.id === build.myVehicleId));
  return (
    <button
      onClick={async () => {
        const url = `${location.origin}/share?d=${encodeBuild(build, v)}`;
        try {
          if (navigator.share) await navigator.share({ title: build.name, url });
          else {
            await navigator.clipboard.writeText(url);
            notify("分享链接已复制");
          }
        } catch {}
      }}
      className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs hairline hover:bg-white/5"
    >
      <Share2 size={12} /> 分享 / 询价清单
    </button>
  );
}

/* AI-05 visual preview on the user's own photo — with wait/cancel/retry/undo/versions (NFR 性能) */
function PhotoPreview({ photo: initial, prompt, finish }: { photo?: string; prompt: string; finish: string }) {
  const [photo, setPhoto] = useState(initial);
  const [state, setState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{ src: string; engine: string }[]>([]);
  const [idx, setIdx] = useState(-1);
  const [showOriginal, setShowOriginal] = useState(false);
  const cancelRef = useRef(false);

  async function demoResult(src: string): Promise<string> {
    // Labelled demo fallback: colour-grade + vignette + tint wheels area (NOT a real render).
    const im = new Image();
    im.src = src;
    await im.decode();
    const c = document.createElement("canvas");
    c.width = im.width;
    c.height = im.height;
    const x = c.getContext("2d")!;
    x.filter = "contrast(1.15) saturate(1.1) brightness(0.92)";
    x.drawImage(im, 0, 0);
    x.filter = "none";
    const g = x.createRadialGradient(c.width / 2, c.height / 2, c.width * 0.2, c.width / 2, c.height / 2, c.width * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,.55)");
    x.fillStyle = g;
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = "color";
    x.fillStyle = finish + "55";
    x.fillRect(0, c.height * 0.62, c.width, c.height * 0.38);
    x.globalCompositeOperation = "source-over";
    return c.toDataURL("image/jpeg", 0.85);
  }

  async function run() {
    if (!photo) return;
    cancelRef.current = false;
    setState("running");
    setProgress(0);
    const t = setInterval(() => setProgress((p) => Math.min(95, p + Math.random() * 12)), 220);
    try {
      const r = await fetch("/api/preview", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: photo.slice(0, 200), prompt }) });
      const j = await r.json();
      await new Promise((res) => setTimeout(res, 2200));
      if (cancelRef.current) return;
      const src = j.image ?? (await demoResult(photo));
      setResults((rs) => [...rs, { src, engine: j.engine }]);
      setIdx(results.length);
      setProgress(100);
      setState("done");
    } catch {
      if (!cancelRef.current) setState("error");
    } finally {
      clearInterval(t);
    }
  }

  if (!photo)
    return (
      <CarStage>
        <div className="flex aspect-[16/8] flex-col items-center justify-center gap-4 p-10 text-center">
          <ImageIcon size={32} className="text-muted" />
          <div className="text-sm">上传自己的车辆照片，生成 AI 概念预览</div>
          <p className="max-w-md text-xs text-muted">照片仅在本地使用；接入图像编辑 API 后会在上传前再次说明用途。预览为概念效果，不承诺尺寸、材料或实际安装结果。</p>
          <label className="cursor-pointer rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">
            选择照片
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setPhoto(r.result as string); r.readAsDataURL(f); }} />
          </label>
        </div>
      </CarStage>
    );

  const shown = showOriginal || idx < 0 ? photo : results[idx]?.src;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-black">
      <div className={`relative ${state === "running" ? "scan" : ""}`}>
        <AnimatePresence mode="wait">
          <motion.img key={shown} src={shown} alt={showOriginal || idx < 0 ? "原图" : "AI 概念预览"} initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0 }} className="max-h-[560px] w-full object-contain" />
        </AnimatePresence>
        {state === "running" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px]">
            <Loader2 className="animate-spin text-accent" />
            <div className="mt-3 font-mono text-sm">{Math.round(progress)}%</div>
            <div className="text-xs text-muted">正在生成概念预览…</div>
            <button onClick={() => { cancelRef.current = true; setState("idle"); }} className="mt-3 rounded-full px-3 py-1 text-xs hairline">
              取消
            </button>
          </div>
        )}
      </div>
      <div className="absolute right-4 top-4 flex flex-col items-end gap-1">
        {idx >= 0 && !showOriginal && <Chip tone="ai">AI 生成预览 · 概念效果</Chip>}
        {idx >= 0 && !showOriginal && results[idx]?.engine !== "api" && <Chip tone="warn">演示降级：未接入图像 API</Chip>}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-bg2 p-3">
        <Btn onClick={run} disabled={state === "running"}>
          <Sparkles size={13} /> {results.length ? "重新生成" : "生成预览"}
        </Btn>
        {state === "error" && (
          <Btn variant="ghost" onClick={run}>
            <RotateCcw size={13} /> 失败，重试
          </Btn>
        )}
        {idx >= 0 && (
          <button onPointerDown={() => setShowOriginal(true)} onPointerUp={() => setShowOriginal(false)} onPointerLeave={() => setShowOriginal(false)} className="rounded-full px-3 py-2 text-xs hairline">
            按住看原图
          </button>
        )}
        {idx >= 0 && (
          <button onClick={() => setIdx(-1)} className="flex items-center gap-1 rounded-full px-3 py-2 text-xs hairline">
            <Undo2 size={12} /> 撤销（保留原图）
          </button>
        )}
        <div className="ml-auto flex gap-1.5">
          {results.map((r, i) => (
            <button key={i} onClick={() => setIdx(i)} className={`h-10 w-14 overflow-hidden rounded-lg border-2 ${i === idx ? "border-accent" : "border-transparent"}`} aria-label={`预览版本 ${i + 1}`}>
              <img src={r.src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
      <div className="p-3 pt-0">
        <DemoNote>视觉模型可能改变车型细节、零件比例或场景；预览不作为购买或安全依据。配置 IMAGE_API_URL / IMAGE_API_KEY 后接入真实图像编辑 API。</DemoNote>
      </div>
    </div>
  );
}

/* FR-09: side-by-side version compare */
function VersionCompare({ build, vehicleId, trim, onClose }: { build: Build; vehicleId?: string; trim?: string; onClose: () => void }) {
  const [a, setA] = useState(build.versions[0].id);
  const [b, setB] = useState(build.versions[1]?.id ?? build.versions[0].id);
  const cat = vehicleById(vehicleId ?? "");
  const cols = useMemo(
    () =>
      [a, b].map((id) => {
        const v = build.versions.find((x) => x.id === id)!;
        const w = partById(v.config.wheelPartId)!;
        const wv = w.wheelVariants!.find((x) => x.sku === v.config.wheelSku)!;
        const t = partById(v.config.tirePartId ?? "");
        const tv = t?.tireVariants?.find((x) => x.sku === v.config.tireSku);
        return { v, w, wv, t, tv, fit: checkWheelFit(wv, cat, trim), budget: buildBudget(v.config, cat) };
      }),
    [a, b, build, cat, trim]
  );
  const cheaper = cols[0].budget.high <= cols[1].budget.high ? 0 : 1;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] overflow-y-auto bg-black/85 p-4 backdrop-blur-md" role="dialog" aria-label="版本比较">
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 200, damping: 26 }} className="mx-auto max-w-6xl rounded-3xl border border-line bg-bg2 p-5 md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl">COMPARE</h2>
          <button onClick={onClose} className="rounded-full p-2 hairline" aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          {cols.map((c, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: i ? 40 : -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="space-y-3">
              <select value={i ? b : a} onChange={(e) => (i ? setB : setA)(e.target.value)} className="w-full rounded-full border border-line bg-black/30 px-4 py-2 text-sm">
                {build.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
              <CarStage>
                <CarRender bodyHex={c.v.config.bodyHex} design={c.w.design} finish={finishHex(c.w, c.v.config.finish)} dia={c.wv.dia} drop={c.v.config.drop} caliper={c.v.config.caliperHex} className="w-full" />
              </CarStage>
              <div className="divide-y divide-line rounded-2xl border border-line text-sm">
                <Row k="轮毂" v={`${c.w.brand} ${c.w.model}`} />
                <Row k="规格" v={`${c.wv.dia}x${c.wv.width} ET${c.wv.offset}`} mono />
                <Row k="颜色" v={c.v.config.finish} />
                <Row k="轮胎" v={c.tv ? `${c.t!.brand} ${c.tv.size}` : "—"} />
                <Row k="重量 / 只" v={`${c.wv.weightLb} lb`} mono />
                <Row k="适配" v={<FitBadge status={c.fit.status} size="sm" />} />
                <Row k="预估总价" v={<span className={`font-mono ${i === cheaper ? "text-ok" : ""}`}>{usd(c.budget.low)}–{usd(c.budget.high)}</span>} />
              </div>
            </motion.div>
          ))}
        </div>
        <p className="mt-5 text-center text-xs text-muted">
          差价约 {usd(Math.abs(cols[0].budget.high - cols[1].budget.high))} · 视觉为概念渲染 · 价格为演示数据
        </p>
      </motion.div>
    </motion.div>
  );
}

function Row({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <span className="text-xs text-muted">{k}</span>
      <span className={`text-right ${mono ? "font-mono text-xs" : "text-sm"}`}>{v}</span>
    </div>
  );
}
