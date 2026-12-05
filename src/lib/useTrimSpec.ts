"use client";
import { useEffect, useState } from "react";
import type { MyCar } from "./store";
import type { VehicleConfig, Trim } from "@/app/api/vehicle/config/route";

type TS = NonNullable<MyCar["trimSpec"]>;
const n = (s?: string) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const toSpec = (t: Trim): TS => ({ hp: t.engine?.hp, tq_lbft: t.engine?.tq_lbft, disp_cc: t.engine?.disp_cc, cyl: t.engine?.cyl, layout: t.engine?.layout, aspiration: t.engine?.aspiration, drive: t.drive, trans: t.trans, weight_kg: t.weight_kg, zero60_s: t.zero60_s, wheels: t.wheels?.front, tires: t.tires?.front, price_usd: t.price_usd });

/** Factory spec for the car's trim: stored on the car when picked in the configurator,
 *  otherwise looked up (cache only — never triggers paid research) from the configurator data. */
export function useTrimSpec(car: MyCar | null | undefined): TS | undefined {
  const [found, setFound] = useState<TS | undefined>();
  const key = car ? `${car.make}|${car.model}|${car.year}|${car.trim ?? ""}` : "";
  useEffect(() => {
    setFound(undefined);
    if (!car || car.trimSpec) return;
    let off = false;
    fetch(`/api/vehicle/config?make=${encodeURIComponent(car.make)}&model=${encodeURIComponent(car.model)}&year=${car.year}&cacheOnly=1`)
      .then((r) => r.json())
      .then((j: { config?: VehicleConfig | null }) => {
        const trims = j.config?.trims ?? [];
        if (off || !trims.length) return;
        const want = n(car.trim);
        const t = (want && (trims.find((x) => n(x.name) === want) ?? trims.find((x) => n(x.name).includes(want) || want.includes(n(x.name))))) || trims[0];
        setFound(toSpec(t));
      })
      .catch(() => {});
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, !!car?.trimSpec]);
  return car?.trimSpec ?? found;
}
