"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { Clock, Crosshair, ExternalLink, List, Map as MapIcon, Navigation, Phone, Star } from "lucide-react";
import { SHOPS } from "@/lib/data";
import { Chip, DemoNote, PageHero } from "@/components/ui";

const CATS = ["全部", "轮毂安装", "轮胎", "四轮定位", "TPMS", "赛道定位"];

export default function Shops() {
  const [cat, setCat] = useState("全部");
  const [openOnly, setOpenOnly] = useState(false);
  const [sel, setSel] = useState<string | null>(SHOPS[0].id);
  const [view, setView] = useState<"map" | "list">("map");
  const [geo, setGeo] = useState<"idle" | "asking" | "ok" | "denied">("idle");
  const list = useMemo(() => SHOPS.filter((s) => (cat === "全部" || s.services.some((x) => x.includes(cat))) && (!openOnly || s.openNow)).sort((a, b) => a.dist - b.dist), [cat, openOnly]);
  const shop = SHOPS.find((s) => s.id === sel);

  return (
    <>
      <PageHero kicker="Local shops · Step 9" title="INSTALL NEARBY" desc="按改装品类和地点查附近门店：距离、服务类型、营业信息、评价来源与导航。">
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {CATS.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-3 py-1.5 text-xs transition ${cat === c ? "border-accent bg-accent text-black" : "border-line text-muted hover:text-ink"}`}>
              {c}
            </button>
          ))}
          <label className="ml-2 flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> 仅显示营业中
          </label>
          <div className="ml-auto flex rounded-full p-1 hairline md:hidden">
            <button onClick={() => setView("map")} className={`rounded-full p-2 ${view === "map" ? "bg-white/10" : ""}`} aria-label="地图">
              <MapIcon size={14} />
            </button>
            <button onClick={() => setView("list")} className={`rounded-full p-2 ${view === "list" ? "bg-white/10" : ""}`} aria-label="列表">
              <List size={14} />
            </button>
          </div>
        </div>
      </PageHero>
      <div className="mx-auto grid max-w-[1400px] gap-6 px-5 md:px-10 lg:grid-cols-[1.5fr_1fr]">
        <div className={`${view === "list" ? "hidden md:block" : ""}`}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-line bg-[#08090b] md:aspect-[16/11]">
            <svg viewBox="0 0 100 80" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-label="附近门店地图（示意）">
              <defs>
                <pattern id="grid" width="4" height="4" patternUnits="userSpaceOnUse">
                  <path d="M4 0 L0 0 0 4" fill="none" stroke="rgba(255,255,255,.04)" strokeWidth="0.2" />
                </pattern>
                <radialGradient id="radar">
                  <stop offset="0" stopColor="rgba(255,90,31,.35)" />
                  <stop offset="1" stopColor="rgba(255,90,31,0)" />
                </radialGradient>
              </defs>
              <rect width="100" height="80" fill="url(#grid)" />
              {/* water */}
              <path d="M30 0 C34 18 30 30 36 44 C40 54 34 66 38 80 L46 80 C42 66 47 54 44 44 C40 30 42 16 38 0 Z" fill="#0d1720" />
              <path d="M38 80 C44 70 56 68 70 72 C82 75 92 70 100 66 L100 80 Z" fill="#0d1720" />
              <path d="M44 44 C54 46 60 40 70 42 C78 44 86 40 100 38" stroke="#0d1720" strokeWidth="2.5" fill="none" />
              {/* roads */}
              {["M0 20 L100 28", "M0 52 L100 48", "M20 0 L26 80", "M60 0 L56 80", "M76 0 L82 80", "M0 66 L30 60 L60 64"].map((d) => (
                <path key={d} d={d} stroke="rgba(255,255,255,.07)" strokeWidth="0.5" fill="none" />
              ))}
              <text x="8" y="40" fill="rgba(255,255,255,.18)" fontSize="2.2" fontFamily="monospace">NEW JERSEY</text>
              <text x="60" y="58" fill="rgba(255,255,255,.18)" fontSize="2.2" fontFamily="monospace">BROOKLYN</text>
              <text x="62" y="30" fill="rgba(255,255,255,.18)" fontSize="2.2" fontFamily="monospace">QUEENS</text>
              {/* me + radar */}
              <g transform="translate(52,60)">
                <circle r="22" fill="url(#radar)" opacity=".5" />
                <motion.g animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: "linear" }}>
                  <path d="M0 0 L22 0 A22 22 0 0 0 15.5 -15.5 Z" fill="rgba(255,90,31,.25)" />
                </motion.g>
                {[8, 15, 22].map((r) => (
                  <circle key={r} r={r} fill="none" stroke="rgba(255,90,31,.15)" strokeWidth=".2" />
                ))}
                <circle r="1.2" fill="var(--accent)" />
                <circle r="2.4" fill="none" stroke="var(--accent)" strokeWidth=".3">
                  <animate attributeName="r" from="1.2" to="4" dur="1.6s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="1" to="0" dur="1.6s" repeatCount="indefinite" />
                </circle>
              </g>
            </svg>
            {/* pins */}
            {SHOPS.map((s, i) => {
              const on = list.some((x) => x.id === s.id);
              const active = sel === s.id;
              return (
                <motion.button
                  key={s.id}
                  onClick={() => setSel(s.id)}
                  initial={{ y: -40, opacity: 0 }}
                  animate={{ y: 0, opacity: on ? 1 : 0.15, scale: active ? 1.25 : 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.3 + i * 0.1 }}
                  className="absolute -translate-x-1/2 -translate-y-full"
                  style={{ left: `${s.x}%`, top: `${s.y + 8}%` }}
                  aria-label={s.name}
                  disabled={!on}
                >
                  <div className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-medium shadow-lg ${active ? "bg-accent text-black" : "bg-ink text-black"}`}>
                    <Star size={9} className="fill-current" /> {s.rating}
                    {active && <span className="hidden sm:inline">· {s.name}</span>}
                  </div>
                  <div className={`mx-auto h-2 w-px ${active ? "bg-accent" : "bg-ink"}`} />
                </motion.button>
              );
            })}
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => {
                  if (!navigator.geolocation) return setGeo("denied");
                  setGeo("asking");
                  navigator.geolocation.getCurrentPosition(
                    () => setGeo("ok"),
                    () => setGeo("denied"),
                    { timeout: 8000 }
                  );
                }}
                className="glass flex items-center gap-2 rounded-full px-3 py-2 text-xs"
              >
                <Crosshair size={13} className="text-accent" />
                {geo === "idle" && "使用我的位置"}
                {geo === "asking" && "请求定位授权…"}
                {geo === "ok" && "已获取位置（原型仍显示演示门店）"}
                {geo === "denied" && "未授权，使用车库所在地"}
              </button>
              <span className="text-[10px] text-white/40">示意地图 · 接入 Maps / Places API 后替换</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-muted">位置仅用于计算距离，不会保存；可在车库中改为手动填写地点。</p>
        </div>

        <div className={`space-y-3 ${view === "map" ? "hidden md:block" : ""}`}>
          <AnimatePresence>
            {shop && (
              <motion.div key={shop.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-display text-lg leading-tight">{shop.name}</div>
                    <div className="text-xs text-muted">{shop.addr}</div>
                  </div>
                  <Chip tone={shop.openNow ? "ok" : "default"}>{shop.openNow ? "营业中" : "已打烊"}</Chip>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {shop.services.map((x) => (
                    <Chip key={x}>{x}</Chip>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-xl bg-black/30 p-2">
                    <div className="font-mono text-lg">{shop.dist}</div>
                    <div className="text-muted">mi</div>
                  </div>
                  <div className="rounded-xl bg-black/30 p-2">
                    <div className="font-mono text-lg">{shop.rating}</div>
                    <div className="text-muted">{shop.reviews} 评价</div>
                  </div>
                  <div className="rounded-xl bg-black/30 p-2">
                    <Clock size={14} className="mx-auto mb-1" />
                    <div className="text-[10px] text-muted">{shop.open}</div>
                  </div>
                </div>
                <div className="mt-2 text-[10px] text-dim">评分来源：{shop.ratingSource}</div>
                <div className="mt-4 flex gap-2">
                  <a href={`tel:${shop.phone}`} className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-xs hairline hover:bg-white/5">
                    <Phone size={13} /> 联系
                  </a>
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shop.addr)}`} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-xs font-medium text-black">
                    <Navigation size={13} /> 导航 <ExternalLink size={11} />
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {list.map((s, i) => (
            <motion.button key={s.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} onClick={() => setSel(s.id)} className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${sel === s.id ? "border-accent/60 bg-accent/5" : "border-line hover:border-line2"}`}>
              <div>
                <div className="text-sm">{s.name}</div>
                <div className="text-[11px] text-muted">{s.services.slice(0, 3).join(" · ")}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm">{s.dist} mi</div>
                <div className={`text-[10px] ${s.openNow ? "text-ok" : "text-muted"}`}>{s.openNow ? "营业中" : "已打烊"}</div>
              </div>
            </motion.button>
          ))}
          {list.length === 0 && <div className="rounded-2xl border border-line p-6 text-center text-sm text-muted">没有符合条件的门店</div>}
          <DemoNote>门店、评分与营业时间为演示数据。接入 Google Places API（GOOGLE_PLACES_API_KEY）后显示真实结果。</DemoNote>
        </div>
      </div>
    </>
  );
}
