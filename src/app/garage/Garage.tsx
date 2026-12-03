"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Camera, Car, Check, Gauge, Loader2, MapPin, Plus, Search, ShieldCheck, Store, Trash2, Wrench, X } from "lucide-react";
import { CASES, VEHICLES, img, vehicleById } from "@/lib/data";
import { MyVehicle, uid, useActiveVehicle, useStore } from "@/lib/store";
import { Btn, Chip, DemoNote, PageHero, Reveal, Term, useHydrated } from "@/components/ui";

const MAKES = Array.from(new Set(VEHICLES.map((v) => v.make)));
const OTHER_MAKES = ["Honda", "Toyota", "Subaru", "Hyundai", "Volkswagen", "Chevrolet", "Nissan", "Mazda", "Lexus", "Kia"];
const MOD_SUGGEST = ["降低弹簧", "绞牙避震", "排气", "进气", "隐形车衣", "改色膜", "刹车升级", "原厂 M 套件"];

export function Garage() {
  const h = useHydrated();
  const vehicles = useStore((s) => s.vehicles);
  const activeId = useStore((s) => s.activeVehicleId);
  const setActive = useStore((s) => s.setActiveVehicle);
  const remove = useStore((s) => s.removeVehicle);
  const active = useActiveVehicle();
  const [adding, setAdding] = useState(false);
  const sp = useSearchParams();

  useEffect(() => {
    if (h && vehicles.length === 0) setAdding(true);
  }, [h, vehicles.length]);

  return (
    <>
      <PageHero kicker="P2 · Vehicle setup · My Garage" title="MY GARAGE" desc="添加年份、品牌、车型与 Trim，系统补齐可查到的基础信息。车辆档案用于个性化推荐与适配比较 —— 不是强制注册门槛。" />
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {h &&
            vehicles.map((v) => (
              <motion.button
                layout
                key={v.id}
                onClick={() => {
                  setActive(v.id);
                  setAdding(false);
                }}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${activeId === v.id && !adding ? "border-accent bg-accent/10 text-ink" : "border-line text-muted hover:text-ink"}`}
              >
                <Car size={14} /> {v.year} {v.make} {v.model}
              </motion.button>
            ))}
          <button onClick={() => setAdding(true)} className={`flex items-center gap-2 rounded-full border border-dashed px-4 py-2 text-sm ${adding ? "border-accent text-accent" : "border-line2 text-muted hover:text-ink"}`}>
            <Plus size={14} /> 添加车辆
          </button>
        </div>
        <AnimatePresence mode="wait">
          {adding || !active ? (
            <motion.div key="form" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <VehicleForm onDone={() => setAdding(false)} next={sp.get("next")} />
            </motion.div>
          ) : (
            <motion.div key={active.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <GarageHud v={active} onRemove={() => remove(active.id)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

function VehicleForm({ onDone, next }: { onDone: () => void; next: string | null }) {
  const add = useStore((s) => s.addVehicle);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const [year, setYear] = useState(2024);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [trim, setTrim] = useState("");
  const [location, setLocation] = useState("Brooklyn, NY");
  const [mods, setMods] = useState<string[]>([]);
  const [modInput, setModInput] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [apiModels, setApiModels] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);

  const catalog = useMemo(() => VEHICLES.filter((v) => v.make === make && year >= v.years[0] && year <= v.years[1]), [make, year]);
  const catalogV = VEHICLES.find((v) => v.make === make && `${v.model} ${v.gen}` === model);
  const inCatalog = MAKES.includes(make);

  useEffect(() => {
    setModel("");
    setTrim("");
    setApiModels(null);
    if (!make || inCatalog) return;
    setLoading(true);
    fetch(`/api/vehicle?make=${encodeURIComponent(make)}&year=${year}`)
      .then((r) => r.json())
      .then((j) => setApiModels(j.models ?? []))
      .catch(() => setApiModels([]))
      .finally(() => setLoading(false));
  }, [make, year, inCatalog]);

  const steps = [!!year, !!make, !!model, !!trim];
  const canSave = !!make && !!model;

  function save() {
    const v: MyVehicle = { id: uid(), vehicleId: catalogV?.id ?? "", year, make, model: catalogV ? catalogV.model : model, trim, location, photo, mods };
    add(v);
    notify("车辆已加入车库");
    onDone();
    if (next === "feed") router.push(catalogV ? `/?vehicle=${catalogV.id}#feed` : "/#feed");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <div className="glass rounded-3xl p-6 md:p-8">
        <div className="mb-6 flex items-center gap-2">
          {["年份", "品牌", "车型", "Trim"].map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <motion.span animate={{ background: steps[i] ? "var(--accent)" : "rgba(255,255,255,.08)", color: steps[i] ? "#000" : "var(--muted)" }} className="flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px]">
                {steps[i] ? <Check size={12} /> : i + 1}
              </motion.span>
              <span className="hidden text-xs text-muted sm:inline">{s}</span>
              {i < 3 && <span className="h-px flex-1 bg-line" />}
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="年份 Year">
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="inp">
              {Array.from({ length: 12 }).map((_, i) => (
                <option key={i}>{2026 - i}</option>
              ))}
            </select>
          </Field>
          <Field label="品牌 Make">
            <select value={make} onChange={(e) => setMake(e.target.value)} className="inp">
              <option value="">选择品牌</option>
              <optgroup label="原型数据覆盖（含 fitment）">
                {MAKES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </optgroup>
              <optgroup label="其他（NHTSA 车型补全，无 fitment 数据）">
                {OTHER_MAKES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </optgroup>
            </select>
          </Field>
          <Field label="车型 Model" hint={!inCatalog && make ? "来源：NHTSA vPIC API" : undefined}>
            {inCatalog ? (
              <select value={model} onChange={(e) => setModel(e.target.value)} className="inp" disabled={!make}>
                <option value="">{catalog.length ? "选择车型" : "该年份暂无覆盖车型"}</option>
                {catalog.map((v) => (
                  <option key={v.id} value={`${v.model} ${v.gen}`}>
                    {v.model} ({v.gen})
                  </option>
                ))}
              </select>
            ) : (
              <div className="relative">
                <select value={model} onChange={(e) => setModel(e.target.value)} className="inp" disabled={!make || loading}>
                  <option value="">{loading ? "正在查询…" : apiModels?.length ? "选择车型" : make ? "未查到，可手动输入" : "先选品牌"}</option>
                  {apiModels?.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                {loading && <Loader2 size={14} className="absolute right-3 top-3 animate-spin text-muted" />}
              </div>
            )}
          </Field>
          <Field label="配置 Trim" hint="影响制动卡钳与最小轮毂尺寸">
            {catalogV ? (
              <select value={trim} onChange={(e) => setTrim(e.target.value)} className="inp">
                <option value="">选择 Trim</option>
                {catalogV.trims.map((t) => (
                  <option key={t.name}>{t.name}</option>
                ))}
              </select>
            ) : (
              <input value={trim} onChange={(e) => setTrim(e.target.value)} placeholder="例如 Sport / Touring" className="inp" />
            )}
          </Field>
          <Field label="所在地（用于附近门店与价格地区）">
            <div className="relative">
              <MapPin size={14} className="absolute left-3 top-3 text-muted" />
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="inp !pl-9" />
            </div>
          </Field>
          <Field label="已有改装">
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-black/30 p-2">
              {mods.map((m) => (
                <motion.span layout initial={{ scale: 0.6 }} animate={{ scale: 1 }} key={m} className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs">
                  {m}
                  <button onClick={() => setMods(mods.filter((x) => x !== m))} aria-label={`移除 ${m}`}>
                    <X size={10} />
                  </button>
                </motion.span>
              ))}
              <input
                value={modInput}
                onChange={(e) => setModInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && modInput.trim()) {
                    e.preventDefault();
                    setMods([...mods, modInput.trim()]);
                    setModInput("");
                  }
                }}
                placeholder="输入后回车"
                className="min-w-[90px] flex-1 bg-transparent px-1 text-xs outline-none"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {MOD_SUGGEST.filter((m) => !mods.includes(m)).slice(0, 6).map((m) => (
                <button key={m} onClick={() => setMods([...mods, m])} className="rounded-full border border-line px-2 py-0.5 text-[10px] text-muted hover:text-ink">
                  + {m}
                </button>
              ))}
            </div>
          </Field>
        </div>
        <PhotoUpload photo={photo} setPhoto={setPhoto} />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted">{catalogV ? "✓ 已覆盖 fitment 数据" : make && model ? "此车型暂无 fitment 数据：适配状态将显示「暂无数据」" : ""}</span>
          <Btn onClick={save} disabled={!canSave}>
            保存到车库 {next === "feed" && "并看匹配案例"}
          </Btn>
        </div>
      </div>
      <div className="relative overflow-hidden rounded-3xl border border-line">
        <AnimatePresence mode="wait">
          <motion.img key={catalogV?.cover ?? "none"} src={img(catalogV?.cover ?? "photo-1580273916550-e323be2ae537", 1200)} alt="" initial={{ opacity: 0, scale: 1.1 }} animate={{ opacity: 0.8, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} className="absolute inset-0 h-full w-full object-cover" />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="relative flex h-full min-h-[380px] flex-col justify-end p-6">
          <div className="hud-label">预览</div>
          <div className="font-display text-3xl">{make || "—"}</div>
          <div className="text-lg">{model || "选择车型"}</div>
          <div className="mt-1 text-xs text-muted">
            {year} {trim && `· ${trim}`}
          </div>
          {catalogV && (
            <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
              <Spec k="孔距" v={catalogV.bolt} />
              <Spec k="中心孔" v={`${catalogV.centerBore}mm`} />
              <Spec k="原厂胎" v={catalogV.stockTire.split(" · ")[0]} />
            </div>
          )}
          <div className="mt-3 text-[10px] text-white/40">示意图片 · Unsplash</div>
        </div>
      </div>
      <style>{`.inp{width:100%;border-radius:12px;border:1px solid var(--line);background:rgba(0,0,0,.3);padding:10px 12px;font-size:14px;outline:none;transition:border-color .2s}.inp:focus{border-color:var(--accent)}`}</style>
    </div>
  );
}

function PhotoUpload({ photo, setPhoto }: { photo?: string; setPhoto: (s?: string) => void }) {
  const [consent, setConsent] = useState(false);
  return (
    <div className="mt-6 rounded-2xl border border-line p-4">
      <div className="flex items-start gap-3">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" />
        <div className="text-xs text-muted">
          <div className="text-sm text-ink">上传车辆照片（可选）</div>
          用途：仅用于在 Build Studio 中生成概念预览。原型阶段照片只保存在你的浏览器本地，可随时删除；接入图像 API 后，上传前会再次征得同意。
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        {photo ? (
          <div className="relative">
            <img src={photo} alt="我的车辆照片" className="h-20 w-32 rounded-xl object-cover" />
            <button onClick={() => setPhoto(undefined)} className="absolute -right-2 -top-2 rounded-full bg-bad p-1" aria-label="删除照片">
              <Trash2 size={11} />
            </button>
          </div>
        ) : (
          <>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> 我了解照片用途
            </label>
            <label className={`flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs hairline ${consent ? "hover:bg-white/5" : "pointer-events-none opacity-40"}`}>
              <Camera size={14} /> 选择照片
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={!consent}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => {
                    const im = new Image();
                    im.onload = () => {
                      const cv = document.createElement("canvas");
                      const s = Math.min(1, 1200 / im.width);
                      cv.width = im.width * s;
                      cv.height = im.height * s;
                      cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height);
                      setPhoto(cv.toDataURL("image/jpeg", 0.8));
                    };
                    im.src = r.result as string;
                  };
                  r.readAsDataURL(f);
                }}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="hud-label mb-1.5 flex justify-between">
        {label} {hint && <span className="normal-case tracking-normal text-dim">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Spec({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-lg bg-black/50 p-2 backdrop-blur">
      <div className="hud-label !text-[9px]">{k}</div>
      <div className="font-mono">{v}</div>
    </div>
  );
}

/* GT-style garage HUD (ref: game garage screen) */
function GarageHud({ v, onRemove }: { v: MyVehicle; onRemove: () => void }) {
  const cat = vehicleById(v.vehicleId);
  const trim = cat?.trims.find((t) => t.name === v.trim);
  const update = useStore((s) => s.updateVehicle);
  const notify = useStore((s) => s.notify);
  const sameCases = CASES.filter((c) => c.vehicleId === v.vehicleId);
  const [confirmDel, setConfirmDel] = useState(false);
  const dock = [
    { icon: Search, label: "匹配案例", href: cat ? `/?vehicle=${cat.id}#feed` : "/#feed", badge: sameCases.length || undefined },
    { icon: Wrench, label: "创建方案", href: "/studio" },
    { icon: Camera, label: "照片预览", href: "/studio?tab=photo" },
    { icon: Gauge, label: "预算", href: "/budget" },
    { icon: Store, label: "附近门店", href: "/shops" },
  ];
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-[radial-gradient(ellipse_at_70%_40%,#1b1c21,#060608_70%)]">
      <div className="flex items-center justify-between border-b border-line px-6 py-3 font-mono text-[10px] text-muted">
        <span>GARAGE / {v.id.toUpperCase()}</span>
        <span className="hidden md:inline">
          {v.location} · {cat ? "FITMENT DATA ✓" : "NO FITMENT DATA"}
        </span>
      </div>
      <div className="grid lg:grid-cols-[340px_1fr]">
        <div className="space-y-5 border-line p-6 lg:border-r">
          <div>
            <div className="hud-label">Garaje · 我的车</div>
            <div className="mt-2 flex items-center gap-2 text-xs text-muted">
              <span className="h-3 w-4 rounded-sm bg-gradient-to-b from-[#b22234] via-white to-[#3c3b6e]" /> {v.make.toUpperCase()}
            </div>
            <div className="mt-1 font-display text-2xl leading-tight">
              {v.model} {cat?.gen && <span className="text-accent">{cat.gen}</span>}
            </div>
            <div className="text-xs text-muted">
              {v.year} · {v.trim || "Trim 未填写"}
            </div>
          </div>
          <dl className="space-y-2 text-xs">
            {[
              ["孔距 PCD", cat?.bolt, "bolt"],
              ["中心孔", cat && `${cat.centerBore} mm`, "centerbore"],
              ["轮毂直径范围", cat && `${cat.diaRange[0]}–${cat.diaRange[1]}"`, "diameter"],
              ["偏距范围", cat && `ET${cat.offsetRange[0]}–${cat.offsetRange[1]}`, "offset"],
              ["原厂轮胎", cat?.stockTire, "tiresize"],
              ["制动配置", trim?.brake, ""],
              ["最小轮毂", trim && `${trim.minWheelDia}"`, ""],
            ].map(([k, val, g]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-b border-line/60 pb-2">
                <dt className="text-muted">{g ? <Term k={g as string}>{k}</Term> : k}</dt>
                <dd className={`text-right font-mono ${val ? "" : "text-warn"}`}>{val ?? "缺失"}</dd>
              </div>
            ))}
          </dl>
          <div>
            <div className="hud-label mb-2">已有改装</div>
            <div className="flex flex-wrap gap-1.5">{v.mods.length ? v.mods.map((m) => <Chip key={m}>{m}</Chip>) : <span className="text-xs text-muted">无</span>}</div>
          </div>
          {!cat && <DemoNote>该车型不在原型数据覆盖范围，fitment 状态将显示「暂无数据」。接入车辆 / fitment API 后自动补齐。</DemoNote>}
          {cat && !trim && <DemoNote>未选择 Trim：制动间隙无法判断，适配状态最多为「需专业确认」。</DemoNote>}
          <div className="flex gap-2">
            {cat && (
              <select value={v.trim} onChange={(e) => { update(v.id, { trim: e.target.value }); notify("Trim 已更新"); }} className="flex-1 rounded-full border border-line bg-black/30 px-3 py-2 text-xs" aria-label="修改 Trim">
                <option value="">修改 Trim</option>
                {cat.trims.map((t) => (
                  <option key={t.name}>{t.name}</option>
                ))}
              </select>
            )}
            {confirmDel ? (
              <button onClick={onRemove} className="rounded-full bg-bad px-3 py-2 text-xs text-black">确认删除（含照片）</button>
            ) : (
              <button onClick={() => setConfirmDel(true)} className="rounded-full p-2 text-muted hairline hover:text-bad" aria-label="删除车辆">
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="relative min-h-[460px]">
          <motion.img
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            src={v.photo ?? img(cat?.cover ?? "photo-1580273916550-e323be2ae537", 1800)}
            alt={v.photo ? "我的车辆照片" : "车型示意图片"}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-transparent" />
          {!v.photo && <span className="absolute right-4 top-4 text-[10px] text-white/50">示意图片 · 上传自己的照片可替换</span>}
          {/* dock (ref: bottom icon menu) */}
          <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 p-4 md:gap-3">
            {dock.map((d, i) => (
              <motion.div key={d.label} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.07 }}>
                <Link href={d.href} className="group relative flex w-16 flex-col items-center gap-1.5 rounded-2xl p-2 text-center transition hover:bg-white/10 md:w-24" data-cursor="hover">
                  <motion.span whileHover={{ y: -4, rotate: -6 }} className="relative">
                    <d.icon size={26} strokeWidth={1.4} className="transition group-hover:text-accent" />
                    {d.badge && <span className="absolute -right-3 -top-2 rounded-full bg-accent px-1.5 font-mono text-[9px] text-black">{d.badge}</span>}
                  </motion.span>
                  <span className="text-[10px] text-muted group-hover:text-ink">{d.label}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
