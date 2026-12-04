"use client";
import { useMemo, useState, useEffect } from "react";
import type { SceneCar } from "@/components/three/CarScene";
import type { CarAnalysis } from "@/components/three/analyze";
import type { ModelAnalysis } from "./models";
import type { MyCar } from "./store";
import { useCarModel } from "./useCarModel";
import { matchSpec } from "./vehicles";

/** The 3D scene for a given car (the user's own by default): model resolution, import,
 *  analysis and loading state — so no page ever falls back to the demo body for a real car. */
export function useSceneFor(car: MyCar | null | undefined, opts: { auto?: boolean } = {}) {
  const { state, importUid, choose } = useCarModel(car ?? null, { auto: opts.auto });
  const [analysis, setAnalysis] = useState<CarAnalysis | null>(null);
  const [error, setError] = useState(false);
  const [hintsOverride, setHintsOverride] = useState<Record<string, ModelAnalysis>>({});
  const ready = state.status === "ready" && !error ? state.model : null;
  const tire = car?.apiSpec?.oe?.tire ?? (car ? matchSpec(car.make, car.model, car.year)?.oe.tire : undefined);
  useEffect(() => {
    setError(false);
    setAnalysis(null);
  }, [ready?.id]);
  const sceneCar = useMemo<SceneCar | null>(
    () =>
      ready?.glb_url
        ? { url: ready.glb_url, hints: hintsOverride[ready.id] ?? ready.analysis, tire, baseColor: car?.color?.hex, baseFinish: car?.color?.finish, onReady: setAnalysis, onError: () => setError(true) }
        : null,
    [ready, hintsOverride, tire, car?.color?.hex, car?.color?.finish],
  );
  const loading = !!car && (state.status === "idle" || state.status === "loading" || state.status === "importing" || (!!ready && !analysis));
  const noDemo = !!car && !(state.status === "missing" || error);
  return { sceneCar, loading, noDemo, state, analysis, error, importUid, choose, hintsOverride, setHintsOverride };
}
