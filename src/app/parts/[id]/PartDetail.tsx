"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Box, Check, X, AlertTriangle } from "lucide-react";
import { DATA_DATE, TIRES, WHEELS, ebayUrl, searchUrl } from "@/lib/catalog";
import { recommendTire, usd, wheelFit } from "@/lib/build";
import { useSpec, useStore } from "@/lib/store";
import { RimIcon } from "@/components/RimIcon";
import { Chip, FitBadge, SplitText, Term, useHydrated } from "@/components/ui";

export function PartDetail({ id }: { id: string }) {
  const w = WHEELS.find((x) => x.id === id);
  const t = TIRES.find((x) => x.id === id);
  const h = useHydrated();
  const spec = useSpec();
  const car = useStore((s) => s.car);
  const set = useStore((s) => s.set);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const [dia, setDia] = useState(w ? (spec ? w.sizes.reduce((a, b) => (Math.abs(b - spec.oe.dia) < Math.abs(a - spec.oe.dia) ? b : a)) : w.sizes[0]) : 18);
  const [finish, setFinish] = useState(w?.finishes[0]);
  if (t) {
    const rec = spec ? recommendTire(spec, spec.oe.dia, spec.oe.width) : null;
    return (
      <div className="mx-auto max-w-5xl px-5 pt-32 md:px-10">
        <div className="hud-label">Tire · {t.type}</div>
        <div className="text-sm text-muted">{t.brand}</div>
        <h1 className="font-display text-4xl md:text-6xl">
          <SplitText text={t.model.toUpperCase()} />
        </h1>
        <p className="mt-4 max-w-xl text-muted">{t.blurb}</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[17, 18, 19, 20, 21].map((d) => (
            <div key={d} className="rounded-2xl border border-line p-4">
              <div className="font-mono text-lg">{d} in</div>
              <div className="text-sm">{usd((t.base + t.pricePerInch * d) * 4)} / set</div>
              <div className="text-[11px] text-muted">est. · {DATA_DATE}</div>
            </div>
          ))}
        </div>
        {rec && h && (
          <p className="mt-6 text-sm">
            For your {car?.model}: <span className="font-mono">{spec?.oe.tire}</span> (factory). <Term k="tiresize">How sizes work</Term>
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-2">
          <a href={searchUrl(`${t.brand} ${t.model}`)} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-medium text-black">
            Shop <ArrowUpRight size={13} />
          </a>
          <a href={t.url} target="_blank" rel="noopener noreferrer" className="rounded-full px-4 py-2 text-sm hairline">
            {t.brand} site
          </a>
        </div>
      </div>
    );
  }
  const wheel = w!;
  const fit = wheelFit(wheel, dia, h ? spec : undefined, car?.trim);
  const price = wheel.priceByDia[dia];
  return (
    <div className="mx-auto grid max-w-[1400px] gap-10 px-5 pt-28 md:px-10 lg:grid-cols-[1fr_1.1fr]">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[32px] border border-line bg-[radial-gradient(circle_at_50%_40%,#22232a,#060608_70%)]">
          <div className="ring-spin absolute h-[80%] w-[80%] rounded-full border border-dashed border-white/10" />
          <div className="absolute h-[62%] w-[62%] rounded-full shadow-[0_0_120px_rgba(255,90,31,.25)]" />
          <motion.div key={(finish?.id ?? "") + dia} initial={{ rotate: -200, scale: 0.7, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} whileHover={{ rotate: 36 }}>
            <RimIcon design={wheel.design} color={finish?.hex === "#0e0e10" || finish?.hex === "#141416" ? "#4a4c52" : finish?.hex} lip={finish?.lip} size={340} />
          </motion.div>
          <div className="absolute bottom-5 right-5">
            <Chip>Illustration</Chip>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {wheel.finishes.map((f) => (
            <button key={f.id} onClick={() => setFinish(f)} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${finish?.id === f.id ? "border-accent" : "border-line text-muted"}`}>
              <span className="h-4 w-4 rounded-full" style={{ background: f.hex }} /> {f.name}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-8">
        <div>
          <div className="hud-label">Wheel · {wheel.construction}</div>
          <div className="text-sm text-muted">{wheel.brand}</div>
          <h1 className="font-display text-4xl leading-none md:text-6xl">
            <SplitText text={wheel.model.toUpperCase()} stagger={0.025} />
          </h1>
          <p className="mt-4 text-muted">{wheel.blurb}</p>
          <div className="mt-4 flex flex-wrap items-baseline gap-2">
            <span className="font-display text-3xl">{usd(price)}</span>
            <span className="text-sm text-muted">/ wheel · {usd(price * 4)} set</span>
            <Chip>Est. retail · {DATA_DATE}</Chip>
          </div>
        </div>
        <div>
          <div className="hud-label mb-2">
            <Term k="diameter">Diameter</Term>
          </div>
          <div className="flex flex-wrap gap-2">
            {wheel.sizes.map((d) => {
              const fr = wheelFit(wheel, d, h ? spec : undefined, car?.trim);
              return (
                <button key={d} onClick={() => setDia(d)} className={`flex items-center gap-2 rounded-xl border px-4 py-2 font-mono text-sm ${dia === d ? "border-accent bg-accent/10" : "border-line"}`}>
                  {d}&quot; <FitBadge status={fr.status} size="sm" />
                </button>
              );
            })}
          </div>
        </div>
        <div className="glass rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="hud-label">On your car</div>
              <div className="text-sm">{h && car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "No car selected"}</div>
            </div>
            <FitBadge status={fit.status} />
          </div>
          {fit.variant && (
            <div className="mb-3 font-mono text-sm text-accent2">
              Best size for you: {fit.variant.dia}x{fit.variant.width} ET{fit.variant.offset} · {fit.variant.bolt}
            </div>
          )}
          <div className="space-y-1.5">
            {fit.checks.map((c) => (
              <div key={c.label} className="flex items-center gap-3 rounded-lg bg-black/20 px-3 py-2 text-xs">
                {c.ok === true ? <Check size={14} className="text-ok" /> : c.ok === false ? <X size={14} className="text-bad" /> : <AlertTriangle size={14} className="text-warn" />}
                <span className="w-28 text-muted">{c.term ? <Term k={c.term}>{c.label}</Term> : c.label}</span>
                <span className="font-mono">{c.part}</span>
                <span className="ml-auto font-mono text-dim">yours: {c.mine}</span>
              </div>
            ))}
          </div>
          {fit.questions.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-muted">
              {fit.questions.map((q) => (
                <li key={q}>· {q}</li>
              ))}
            </ul>
          )}
          {!car && h && (
            <Link href="/garage" className="mt-3 inline-block text-xs text-accent">
              Add your car →
            </Link>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          {[
            ["Widths", wheel.widths.map((x) => `${x}`).join(" / ") + " in"],
            ["Offsets", wheel.offsets.map((x) => `ET${x}`).join(" ")],
            ["Bolt patterns", wheel.bolts.join(", ")],
            ["Weight", `≈ ${wheel.weightLb18} lb (18 in)`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-line p-3">
              <div className="text-[11px] text-muted">{k}</div>
              <div className="mt-1 font-mono text-xs">{v}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { set((c) => ({ ...c, wheel: { id: wheel.id, dia, finish: finish?.id ?? wheel.finishes[0].id }, tire: c.tire ?? "michelin-psas4" })); notify("Added to your build"); router.push("/preview?tab=configure&cat=wheels"); }} className="flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-medium text-black">
            <Box size={14} /> Try on my car in 3D
          </button>
          <a href={searchUrl(`${wheel.brand} ${wheel.model} ${dia}`)} target="_blank" rel="noopener noreferrer sponsored" className="flex items-center gap-1 rounded-full px-4 py-3 text-sm hairline">
            Shop new <ArrowUpRight size={13} />
          </a>
          <a href={ebayUrl(`${wheel.brand} ${wheel.model} ${dia}`)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full px-4 py-3 text-sm hairline">
            Used <ArrowUpRight size={13} />
          </a>
          <a href={wheel.url} target="_blank" rel="noopener noreferrer" className="rounded-full px-4 py-3 text-sm text-muted">
            {wheel.brand} site
          </a>
        </div>
        <p className="text-[11px] text-dim">Sizes and offsets are representative; live availability comes from retailer feeds. Retail links may be affiliate.</p>
      </div>
    </div>
  );
}
