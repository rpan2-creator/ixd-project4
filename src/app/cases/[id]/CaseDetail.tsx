"use client";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Captions, Check, Flag, MapPin, Pause, Play, Share2, Sparkles, Wrench, X } from "lucide-react";
import { CASES, img, partById, vehicleById } from "@/lib/data";
import { caseCompleteness, checkWheelFit, configFromCase, finishHex, usd } from "@/lib/logic";
import { uid, useActiveVehicle, useStore } from "@/lib/store";
import { CompareButton, FavButton } from "@/components/CaseCard";
import { CarRender, CarStage } from "@/components/CarRender";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Btn, Chip, Completeness, DemoNote, FitBadge, Reveal, SourceChip, SplitText, Term, useHydrated } from "@/components/ui";

export function CaseDetail({ id }: { id: string }) {
  const c = CASES.find((x) => x.id === id)!;
  const v = vehicleById(c.vehicleId)!;
  const wheel = partById(c.wheel.partId)!;
  const wv = wheel.wheelVariants!.find((x) => x.sku === c.wheel.sku)!;
  const rearWv = c.wheel.rearSku ? wheel.wheelVariants!.find((x) => x.sku === c.wheel.rearSku) : undefined;
  const tire = c.tire ? partById(c.tire.partId) : undefined;
  const tv = tire?.tireVariants?.find((x) => x.sku === c.tire!.sku);
  const comp = caseCompleteness(c);
  const h = useHydrated();
  const myV = useActiveVehicle();
  const upsert = useStore((s) => s.upsertBuild);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const [video, setVideo] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.05, 1.2]);

  const myFit = h && myV ? checkWheelFit(wv, vehicleById(myV.vehicleId), myV.trim) : null;
  const caseFit = checkWheelFit(wv, v, c.trim);

  function createBuild() {
    const cfg = configFromCase(c);
    const vid = uid();
    const b = {
      id: uid(),
      name: `${c.title} 方向`,
      myVehicleId: myV?.id,
      fromCaseId: c.id,
      goal: c.goal,
      style: c.styles[0],
      budget: c.cost.amount ?? 4000,
      usage: c.styles.includes("Track") ? "赛道日 + 日常" : "日常通勤",
      versions: [{ id: vid, name: "版本 A · 案例原方案", config: cfg, createdAt: Date.now() }],
      activeVersion: vid,
      status: "想法" as const,
      updatedAt: Date.now(),
    };
    upsert(b);
    notify("已用该案例创建方案");
    router.push(`/studio?build=${b.id}`);
  }

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: c.title, url });
      else {
        await navigator.clipboard.writeText(url);
        notify("链接已复制");
      }
    } catch {}
  }

  return (
    <article>
      {/* HERO */}
      <section ref={ref} className="relative h-[92svh] min-h-[620px] overflow-hidden">
        <motion.img style={{ y: imgY, scale: imgScale }} src={img(c.cover, 2400)} alt={`${c.title}（示意图片）`} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-black/50" />
        <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-12 md:px-10">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <SourceChip source={c.source} />
            {c.sponsored && <Chip tone="warn">商业赞助 · 已披露</Chip>}
            {c.styles.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
            <span className="text-[10px] text-white/50">{c.license}</span>
          </div>
          <div className="hud-label !text-white/70">
            {c.year} {v.make} {v.model} {v.gen} · {c.trim} · {c.color}
          </div>
          <h1 className="mt-2 font-display text-5xl leading-[0.9] md:text-8xl">
            <SplitText text={c.title} stagger={0.03} delay={0.3} />
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Btn onClick={createBuild}>
              <Sparkles size={15} /> 用该案例创建我的方案
            </Btn>
            {c.media === "video" && (
              <Btn variant="ghost" onClick={() => setVideo(true)}>
                <Play size={14} className="fill-white" /> 播放视频
              </Btn>
            )}
            <FavButton id={c.id} className="!h-11 !w-11" />
            <CompareButton id={c.id} />
            <button onClick={share} className="flex h-11 items-center gap-2 rounded-full bg-black/50 px-4 text-sm backdrop-blur hover:bg-black/70" data-cursor="hover">
              <Share2 size={14} /> 分享
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 md:px-10 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-14">
          {/* Owner story */}
          <Reveal>
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent2 font-display text-sm text-black">{c.owner.name[0]}</div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <b>{c.owner.name}</b> <span className="text-muted">{c.owner.handle}</span>
                  <span className="flex items-center gap-1 text-xs text-muted">
                    <MapPin size={12} /> {c.owner.city}
                  </span>
                </div>
                <div className="mt-1 text-xs text-accent2">改装目标：{c.goal}</div>
                <p className="mt-3 text-lg leading-relaxed text-ink/90">“{c.story}”</p>
              </div>
            </div>
          </Reveal>

          {/* Gallery */}
          <Reveal>
            <div className="hud-label mb-3">媒体 · 细节图（示意，注明拍摄者和许可）</div>
            <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto">
              {c.gallery.map((g, i) => (
                <motion.div key={g + i} whileHover={{ y: -6 }} className="relative h-56 w-80 shrink-0 snap-start overflow-hidden rounded-2xl border border-line">
                  <img src={img(g, 900)} alt={`细节图 ${i + 1}（示意）`} loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 text-[10px] text-white/70">© Unsplash · 示意</span>
                </motion.div>
              ))}
            </div>
          </Reveal>

          {/* Before / after */}
          <Reveal>
            <div className="mb-3 flex items-center justify-between">
              <div className="hud-label">前后对比 · 拖动滑块</div>
              <Chip tone="ai">示意渲染 · 非真实照片</Chip>
            </div>
            <CarStage>
              <BeforeAfter
                beforeLabel="原厂示意"
                afterLabel="本案例"
                before={
                  <div className="bg-[#0a0a0c]">
                    <CarRender bodyHex={c.bodyHex} design="five" finish="#8e9298" dia={v.trims.find((t) => t.name === c.trim)?.minWheelDia ?? v.diaRange[0]} drop={0} className="w-full" />
                  </div>
                }
                after={<CarRender bodyHex={c.bodyHex} design={wheel.design} finish={finishHex(wheel, c.wheel.finish)} dia={wv.dia} drop={c.drop} className="w-full" />}
              />
            </CarStage>
          </Reveal>

          {/* Mod list */}
          <Reveal>
            <h2 className="mb-4 font-display text-2xl">MOD LIST</h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {[
                { p: wheel, title: `${wheel.brand} ${wheel.model}`, spec: `${wv.dia}x${wv.width} ET${wv.offset} · ${wv.bolt} · CB ${wv.cb}${rearWv ? ` ｜ 后 ${rearWv.dia}x${rearWv.width} ET${rearWv.offset}` : ""}`, extra: `${c.wheel.finish} · ${wheel.construction} · ${wv.weightLb} lb`, qty: 4 },
                ...(tire && tv ? [{ p: tire, title: `${tire.brand} ${tire.model}`, spec: tv.size, extra: tire.blurb, qty: 4 }] : []),
              ].map((row) => (
                <Link key={row.p.id} href={`/parts/${row.p.id}?sku=${row.p.category === "wheel" ? wv.sku : tv?.sku}`} className="group flex items-center gap-4 p-4 transition hover:bg-white/[0.03]" data-cursor="hover">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 font-mono text-[10px] text-muted">{row.p.category === "wheel" ? "WHL" : "TIRE"}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{row.title}</div>
                    <div className="font-mono text-xs text-accent2">{row.spec}</div>
                    <div className="truncate text-xs text-muted">{row.extra}</div>
                  </div>
                  <div className="text-right text-xs text-muted">×{row.qty}</div>
                  <ArrowRight size={16} className="text-muted transition group-hover:translate-x-1 group-hover:text-accent" />
                </Link>
              ))}
              {c.extra.length > 0 && (
                <div className="p-4 text-xs text-muted">
                  <span className="hud-label mr-2">搭配零件 / 额外调整</span>
                  {c.extra.join(" · ")}
                </div>
              )}
              {!tire && <div className="p-4 text-xs text-warn">轮胎规格：车主未提供</div>}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
              <span>
                <Term k="offset" />
              </span>
              <span>
                <Term k="centerbore" />
              </span>
              <span>
                <Term k="tiresize" />
              </span>
              {rearWv && (
                <span>
                  <Term k="stagger" />
                </span>
              )}
            </div>
          </Reveal>

          {/* Install */}
          <Reveal>
            <h2 className="mb-4 font-display text-2xl">INSTALL</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <Info k="安装门店" v={c.install.shop ?? "未提供"} missing={!c.install.shop} />
              <Info k="工时" v={c.install.hours ? `${c.install.hours} h` : "未提供"} missing={!c.install.hours} />
              <Info k="安装说明" v={c.install.note} />
            </div>
          </Reveal>

          {/* Comments */}
          <Reveal>
            <h2 className="mb-4 font-display text-2xl">COMMUNITY</h2>
            <div className="space-y-3">
              {[
                { n: "kai.drives", t: "同款车原厂高度装同尺寸，确实无摩擦，确认 +1。", tag: "社区验证" },
                { n: "nora_v", t: "请问有实际测量的翼子板间隙吗？", tag: "提问" },
              ].map((m) => (
                <div key={m.n} className="rounded-2xl border border-line p-4 text-sm">
                  <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                    @{m.n} <Chip>{m.tag}</Chip>
                  </div>
                  {m.t}
                </div>
              ))}
              <div className="flex items-center gap-4 text-xs text-muted">
                <button className="flex items-center gap-1 hover:text-ink" onClick={() => notify("已提交举报，平台将审核")}>
                  <Flag size={12} /> 举报内容 / 版权
                </button>
                <span>车主可随时删除案例与媒体</span>
              </div>
            </div>
          </Reveal>
        </div>

        {/* SIDEBAR (HUD) */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Reveal>
            <div className="glass rounded-3xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="hud-label">Vehicle · 车辆配置</div>
                <span className="font-mono text-[10px] text-muted">{c.id.toUpperCase()}</span>
              </div>
              <div className="font-display text-xl">
                {v.make} <span className="text-accent">{v.model}</span>
              </div>
              <div className="text-xs text-muted">
                {c.year} · {v.gen} · {c.trim}
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <HudRow k="颜色" v={c.color} />
                <HudRow k="动力" v={v.hp} />
                <HudRow k="驱动" v={v.drive} />
                <HudRow k="原厂胎" v={v.stockTire} />
                <HudRow k="孔距" v={v.bolt} />
                <HudRow k="已有改装" v={c.existingMods.join("、") || "无"} />
              </dl>
            </div>
          </Reveal>

          <Reveal delay={0.05}>
            <div className="glass rounded-3xl p-5">
              <div className="hud-label mb-3">Cost · 费用</div>
              {c.cost.amount !== null ? (
                <div className="font-display text-4xl">{usd(c.cost.amount)}</div>
              ) : (
                <div className="flex items-center gap-2 text-warn">
                  <AlertTriangle size={16} /> 车主未提供费用
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                <Chip>{c.cost.type}</Chip>
                <Chip>地区 {c.cost.region}</Chip>
                <Chip>{c.cost.date}</Chip>
                <Chip>USD</Chip>
              </div>
              <p className="mt-3 text-[11px] text-muted">最终报价以商家为准。</p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="glass rounded-3xl p-5">
              <div className="hud-label mb-3">Fitment · 适配信息</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">车主实际使用</span>
                  <span className="max-w-[60%] text-right">{c.fitmentNote}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">实际测量</span>
                  <span className={c.measured ? "text-ok" : "text-warn"}>{c.measured ? "已提供" : "未提供"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">核验来源</span>
                  <SourceChip source={c.source} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">对该案例车辆（规则）</span>
                  <FitBadge status={caseFit.status} size="sm" />
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-line bg-black/30 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium">能直接套用到我的车吗？</span>
                  {myFit && <FitBadge status={myFit.status} size="sm" />}
                </div>
                {h && myV ? (
                  <div className="space-y-1 text-[11px] text-muted">
                    <div>
                      我的车：{myV.year} {myV.make} {myV.model} {myV.trim || "（未填 Trim）"}
                    </div>
                    {myFit!.checks.slice(0, 6).map((ch) => (
                      <div key={ch.key} className="flex items-center gap-2">
                        {ch.ok === true ? <Check size={11} className="text-ok" /> : ch.ok === false ? <X size={11} className="text-bad" /> : <AlertTriangle size={11} className="text-warn" />}
                        {ch.label}：{ch.detail}
                      </div>
                    ))}
                    <Link href={`/parts/${wheel.id}?sku=${wv.sku}`} className="mt-2 inline-flex items-center gap-1 text-accent">
                      查看完整依据与待确认问题 <ArrowRight size={11} />
                    </Link>
                  </div>
                ) : (
                  <Link href="/garage" className="text-[11px] text-accent">
                    添加车辆后查看匹配状态 →
                  </Link>
                )}
              </div>
              <p className="mt-3 text-[11px] text-muted">同车型案例不代表适配保证；需结合年款、Trim、制动系统、当前改装和实际测量。</p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="glass rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="hud-label">数据完整度</span>
                <Completeness pct={comp.pct} />
              </div>
              <ul className="grid grid-cols-2 gap-1.5 text-[11px]">
                {comp.fields.map(([k, ok]) => (
                  <li key={k} className={`flex items-center gap-1.5 ${ok ? "text-muted" : "text-warn"}`}>
                    {ok ? <Check size={11} className="text-ok" /> : <AlertTriangle size={11} />} {k}
                    {!ok && " · 缺失"}
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="flex flex-col gap-2">
              <Btn onClick={createBuild} className="w-full">
                <Wrench size={14} /> 套用到我的方案
              </Btn>
              <Btn href="/shops" variant="ghost" className="w-full">
                <MapPin size={14} /> 查附近能装的门店
              </Btn>
            </div>
          </Reveal>
        </aside>
      </div>

      <AnimatePresence>{video && <VideoModal c={c} onClose={() => setVideo(false)} />}</AnimatePresence>
    </article>
  );
}

function HudRow({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="hud-label !text-[9px]">{k}</dt>
      <dd className="mt-0.5 font-mono text-[11px]">{v}</dd>
    </div>
  );
}

function Info({ k, v, missing }: { k: string; v: string; missing?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${missing ? "border-warn/30 bg-warn/5" : "border-line"}`}>
      <div className="hud-label">{k}</div>
      <div className={`mt-1 text-sm ${missing ? "text-warn" : ""}`}>{v}</div>
    </div>
  );
}

function VideoModal({ c, onClose }: { c: (typeof CASES)[number]; onClose: () => void }) {
  const [playing, setPlaying] = useState(true);
  const [cc, setCc] = useState(true);
  const lines = ["开场：原厂轮毂对比", c.story.slice(0, 26) + "…", `安装：${c.install.note}`, "最终效果：街拍"];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[130] flex items-center justify-center bg-black/90 p-4 backdrop-blur" onClick={onClose} role="dialog" aria-label="案例视频">
      <motion.div initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-line">
        <div className="relative aspect-video overflow-hidden bg-black">
          {c.gallery.map((g, i) => (
            <motion.img
              key={g}
              src={img(g, 1800)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ opacity: 0, scale: 1.2 }}
              animate={playing ? { opacity: [0, 1, 1, 0], scale: [1.2, 1.05] } : {}}
              transition={{ duration: 4, delay: i * 3.5, repeat: Infinity, repeatDelay: c.gallery.length * 3.5 - 4 }}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          {cc && (
            <motion.div key={String(playing)} className="absolute inset-x-0 bottom-16 text-center">
              <span className="rounded bg-black/70 px-3 py-1 text-sm">{lines[0]} · {lines[1]}</span>
            </motion.div>
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4">
            <button onClick={() => setPlaying((p) => !p)} className="rounded-full bg-white p-2.5 text-black" aria-label={playing ? "暂停" : "播放"}>
              {playing ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <div className="h-1 flex-1 overflow-hidden rounded bg-white/20">
              <motion.div className="h-full bg-accent" initial={{ width: 0 }} animate={playing ? { width: "100%" } : {}} transition={{ duration: 14, ease: "linear", repeat: Infinity }} />
            </div>
            <button onClick={() => setCc((x) => !x)} className={`rounded-full p-2 ${cc ? "bg-white/20" : ""}`} aria-label="字幕">
              <Captions size={16} />
            </button>
            <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="关闭">
              <X size={16} />
            </button>
          </div>
          <div className="absolute left-4 top-4">
            <DemoNote>视频示意：接入视频存储服务后播放车主上传的真实视频（含字幕）。</DemoNote>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
