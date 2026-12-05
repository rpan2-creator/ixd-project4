"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CarModelRow } from "./models";

export type Candidate = { uid: string; name: string; author: string; license: string; licenseSlug: string; faces: number; sizeMb: number; thumb?: string; viewerUrl: string; score: number };
export type ModelState =
  | { status: "idle" | "loading" }
  | { status: "ready"; model: CarModelRow; library: CarModelRow[]; candidates: Candidate[] }
  | { status: "importing"; candidate: Candidate; candidates: Candidate[] }
  | { status: "missing"; candidates: Candidate[]; reason: "needsToken" | "noMatch" | "error"; error?: string };

const mem = new Map<string, { model: CarModelRow | null; nearest?: CarModelRow | null; library: CarModelRow[]; candidates: Candidate[]; canImport: boolean }>();

/** Resolve (and if needed import) the 3D model for a car. */
export function useCarModel(car: { make: string; model: string; year: number; modelId?: string; trim?: string; distinctTrim?: boolean } | null | undefined, opts: { modded?: boolean; auto?: boolean } = {}) {
  const [state, setState] = useState<ModelState>({ status: "idle" });
  const key = car ? `${car.make}|${car.model}|${car.year}|${opts.modded ? 1 : 0}|${car.trim ?? ""}` : "";
  const busy = useRef("");
  const carRef = useRef(car);
  carRef.current = car;

  const importUid = useCallback(
    async (c: Candidate, candidates: Candidate[]) => {
      const car = carRef.current;
      if (!car) return;
      setState({ status: "importing", candidate: c, candidates });
      try {
        const r = await fetch("/api/models/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ uid: c.uid, make: car.make, model: car.model, year: car.year, trim: car.distinctTrim ? car.trim : undefined }) });
        const j = await r.json();
        if (j.model) {
          const prev = mem.get(key);
          mem.set(key, { model: j.model, library: [j.model, ...(prev?.library ?? []).filter((m) => m.id !== j.model.id)], candidates, canImport: true });
          setState({ status: "ready", model: j.model, library: mem.get(key)!.library, candidates });
          return j.model as CarModelRow;
        }
        const near = mem.get(key)?.nearest;
        if (near) return setState({ status: "ready", model: near, library: mem.get(key)?.library ?? [near], candidates });
        setState({ status: "missing", candidates, reason: j.needsToken ? "needsToken" : "error", error: j.error });
      } catch (e) {
        setState({ status: "missing", candidates, reason: "error", error: String(e) });
      }
    },
    [key],
  );

  useEffect(() => {
    const car = carRef.current;
    if (!car || busy.current === key) return;
    busy.current = key;
    let off = false;
    (async () => {
      setState({ status: "loading" });
      let d = mem.get(key);
      if (!d) {
        const q = new URLSearchParams({ make: car.make, model: car.model, year: String(car.year), ...(opts.modded ? { modded: "1" } : {}), ...(car.trim ? { trim: car.trim } : {}), ...(car.distinctTrim && car.trim ? { distinct: "1" } : {}) });
        d = await fetch(`/api/models?${q}`).then((r) => r.json()).catch(() => null);
        if (!d) return !off && setState({ status: "missing", candidates: [], reason: "error" });
        mem.set(key, d);
      }
      if (off) return;
      // a pinned model only counts while it is the same generation as the car (a 2022 C8 never keeps a C7 body)
      const pinned = car.modelId ? d.library.find((m) => m.id === car.modelId) : undefined;
      const sameGen = (m: { year_from: number | null; year_to: number | null }) => !m.year_from || !d!.model?.year_from || ((m.year_from ?? 0) <= (d!.model.year_to ?? d!.model.year_from ?? 0) && (m.year_to ?? m.year_from ?? 0) >= (d!.model.year_from ?? 0));
      const chosen = (pinned && sameGen(pinned) ? pinned : null) || d.model;
      if (chosen) return setState({ status: "ready", model: chosen, library: d.library, candidates: d.candidates });
      if (!d.candidates.length || !d.canImport) {
        if (d.nearest) return setState({ status: "ready", model: d.nearest, library: d.library, candidates: d.candidates });
        return setState({ status: "missing", candidates: d.candidates, reason: d.candidates.length ? "needsToken" : "noMatch" });
      }
      if (opts.auto !== false) importUid(d.candidates[0], d.candidates);
      else setState({ status: "missing", candidates: d.candidates, reason: "noMatch" });
    })();
    return () => {
      off = true;
      busy.current = "";
    };
  }, [key, car?.modelId, opts.auto, opts.modded, importUid]);

  const choose = useCallback(
    (m: CarModelRow) => {
      const d = mem.get(key);
      if (d) setState({ status: "ready", model: m, library: d.library, candidates: d.candidates });
    },
    [key],
  );
  return { state, importUid, choose };
}
