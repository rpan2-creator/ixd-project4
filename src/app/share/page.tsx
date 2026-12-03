"use client";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { Box } from "lucide-react";
import { decodeConfig, lineItems, totals, usd } from "@/lib/build";
import { matchSpec } from "@/lib/vehicles";
import { useStore } from "@/lib/store";
import { FitBadge, PageHero } from "@/components/ui";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full bg-[#060608]" /> });

function Inner() {
  const sp = useSearchParams();
  const router = useRouter();
  const load = useStore((s) => s.load);
  const config = decodeConfig(sp.get("c"));
  const [year, make, model, trim] = (sp.get("car") ?? "").split("|");
  const spec = useMemo(() => (make ? matchSpec(make, model, Number(year)) : undefined), [make, model, year]);
  if (!config) return <PageHero kicker="Shared build" title="LINK NOT VALID" desc="This share link is incomplete or expired." />;
  const L = lineItems(config, spec, trim);
  const t = totals(L);
  return (
    <>
      <PageHero kicker="Shared build · read-only" title={make ? `${model?.toUpperCase()} BUILD` : "SHARED BUILD"} desc={make ? `${year} ${make} ${model} ${trim}` : "No car attached to this link"} />
      <div className="mx-auto grid max-w-[1400px] gap-6 px-5 md:px-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="h-[460px] overflow-hidden rounded-3xl border border-line">
          <CarScene config={config} className="h-full w-full" initial="hero" />
        </div>
        <div className="glass space-y-3 rounded-3xl p-5">
          {L.map((l) => (
            <div key={l.name} className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0">
                <div className="truncate">{l.name}</div>
                <div className="truncate font-mono text-[11px] text-muted">{l.detail}</div>
              </div>
              <FitBadge status={l.fit} size="sm" />
            </div>
          ))}
          <div className="border-t border-line pt-3 font-mono">
            {usd(t.low)}–{usd(t.high)} <span className="text-[11px] text-muted">est. all-in</span>
          </div>
          <button onClick={() => { load(config); router.push("/preview?tab=configure"); }} className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-medium text-black">
            <Box size={14} /> Open on my car
          </button>
          <p className="text-[11px] text-muted">Shared from OFFSET. Fitment is re-checked against your own car when you open it.</p>
        </div>
      </div>
    </>
  );
}

export default function Share() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
