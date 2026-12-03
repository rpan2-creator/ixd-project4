"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Loader2, ScanLine } from "lucide-react";
import { POPULAR_MAKES, matchSpec } from "@/lib/vehicles";
import { MyCar, useStore } from "@/lib/store";

const YEARS = Array.from({ length: 22 }, (_, i) => 2026 - i);

export function VehiclePicker({ onDone, cta = "Continue", compact = false }: { onDone?: (c: MyCar) => void; cta?: string; compact?: boolean }) {
  const existing = useStore((s) => s.car);
  const setCar = useStore((s) => s.setCar);
  const notify = useStore((s) => s.notify);
  const [mode, setMode] = useState<"ymm" | "vin">("ymm");
  const [year, setYear] = useState(existing?.year ?? 2024);
  const [make, setMake] = useState(existing?.make ?? "");
  const [model, setModel] = useState(existing?.model ?? "");
  const [trim, setTrim] = useState(existing?.trim ?? "");
  const [models, setModels] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [vin, setVin] = useState("");
  const [vinErr, setVinErr] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!make) return setModels(null);
    let off = false;
    setLoading(true);
    fetch(`/api/vehicle?make=${encodeURIComponent(make)}&year=${year}`)
      .then((r) => r.json())
      .then((j) => !off && setModels(j.models ?? []))
      .catch(() => !off && setModels([]))
      .finally(() => !off && setLoading(false));
    return () => {
      off = true;
    };
  }, [make, year]);

  const spec = useMemo(() => (make && model ? matchSpec(make, model, year) : undefined), [make, model, year]);
  const steps = [!!year, !!make, !!model, !!trim];

  async function save(y = year, mk = make, md = model, tr = trim, v?: string) {
    setSaving(true);
    const curated = matchSpec(mk, md, y);
    let apiSpec;
    let source: MyCar["specSource"] = curated ? "curated" : "none";
    if (!curated) {
      try {
        const j = await (await fetch(`/api/specs?make=${encodeURIComponent(mk)}&model=${encodeURIComponent(md)}&year=${y}`)).json();
        if (j.spec) {
          apiSpec = j.spec;
          source = "api";
        } else {
          const w = await (await fetch("/api/ai/specs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ car: { year: y, make: mk, model: md, trim: tr } }) })).json();
          if (w.spec) {
            apiSpec = w.spec;
            source = "web";
          }
        }
      } catch {}
    }
    const car: MyCar = { year: y, make: mk, model: md, trim: tr, specId: curated?.id, specSource: source, location: existing?.location ?? "Brooklyn, NY", vin: v, apiSpec, mods: existing?.mods ?? [], photo: existing?.photo };
    setCar(car);
    notify(`${y} ${mk} ${md} added`);
    setSaving(false);
    onDone?.(car);
  }

  async function decode() {
    setVinErr("");
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin)) return setVinErr("A VIN is 17 characters (no I, O or Q).");
    setLoading(true);
    try {
      const r = await fetch(`/api/vehicle?vin=${vin}`);
      const j = await r.json();
      if (!r.ok || !j.make) throw new Error(j.error);
      const mk = POPULAR_MAKES.find((m) => m.toLowerCase() === String(j.make).toLowerCase()) ?? String(j.make).toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase());
      setYear(j.year);
      setMake(mk);
      setModel(j.model);
      setTrim(j.trim);
      await save(j.year, mk, j.model, j.trim, vin);
    } catch {
      setVinErr("We couldn't decode that VIN. Check it or use year / make / model.");
    } finally {
      setLoading(false);
    }
  }

  const sel = "w-full appearance-none rounded-xl border border-line bg-black/40 px-3 py-3 text-sm outline-none transition focus:border-accent disabled:opacity-40";
  return (
    <div className={compact ? "" : "glass rounded-3xl p-5 md:p-6"}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full p-1 hairline">
          {(["ymm", "vin"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className="relative rounded-full px-3 py-1.5 text-xs">
              {mode === m && <motion.span layoutId={`vp-${compact}`} className="absolute inset-0 rounded-full bg-white" />}
              <span className={`relative ${mode === m ? "text-black" : "text-muted"}`}>{m === "ymm" ? "Year · Make · Model" : "VIN"}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {steps.map((d, i) => (
            <motion.span key={i} animate={{ width: d ? 18 : 8, background: d ? "var(--accent)" : "rgba(255,255,255,.15)" }} className="h-1.5 rounded-full" />
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait">
        {mode === "ymm" ? (
          <motion.div key="ymm" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="hud-label mb-1 block">Year</span>
              <select className={sel} value={year} onChange={(e) => { setYear(+e.target.value); setModel(""); setTrim(""); }}>
                {YEARS.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="hud-label mb-1 block">Make</span>
              <select className={sel} value={make} onChange={(e) => { setMake(e.target.value); setModel(""); setTrim(""); }}>
                <option value="">Select make</option>
                {POPULAR_MAKES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="relative block">
              <span className="hud-label mb-1 flex justify-between">Model {loading && <Loader2 size={11} className="animate-spin" />}</span>
              <select className={sel} value={model} onChange={(e) => { setModel(e.target.value); setTrim(""); }} disabled={!make || loading}>
                <option value="">{!make ? "Select make first" : loading ? "Loading…" : models?.length ? `Select model (${models.length})` : "No models found"}</option>
                {models?.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="hud-label mb-1 block">Trim</span>
              {spec ? (
                <select className={sel} value={trim} onChange={(e) => setTrim(e.target.value)} disabled={!model}>
                  <option value="">Select trim</option>
                  {spec.trims.map((t) => (
                    <option key={t.name}>{t.name}</option>
                  ))}
                </select>
              ) : (
                <input className={sel} value={trim} onChange={(e) => setTrim(e.target.value)} placeholder="e.g. Sport" disabled={!model} />
              )}
            </label>
          </motion.div>
        ) : (
          <motion.div key="vin" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <ScanLine size={15} className="absolute left-3 top-3.5 text-muted" />
                <input value={vin} onChange={(e) => setVin(e.target.value.toUpperCase())} maxLength={17} placeholder="17-character VIN" className={`${sel} pl-9 font-mono tracking-widest`} aria-label="VIN" />
              </div>
              <button onClick={decode} disabled={loading} className="rounded-xl bg-accent px-4 text-sm font-medium text-black">
                {loading ? <Loader2 size={14} className="animate-spin" /> : "Decode"}
              </button>
            </div>
            {vinErr && <p className="mt-2 text-xs text-bad">{vinErr}</p>}
            <p className="mt-2 text-[11px] text-muted">Decoded by NHTSA vPIC. Your VIN stays on this device.</p>
          </motion.div>
        )}
      </AnimatePresence>
      {mode === "ymm" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            {model && (spec ? <><Check size={12} className="text-ok" /> Fitment specs available ({spec.gen})</> : <>Fitment specs will be looked up on the web</>)}
            {!model && "Every US make & model via NHTSA."}
          </span>
          <button onClick={() => save()} disabled={!make || !model || saving} className="group flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black disabled:opacity-40" data-cursor="hover">
            {saving ? <Loader2 size={14} className="animate-spin" /> : null}
            {cta} <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </div>
  );
}
