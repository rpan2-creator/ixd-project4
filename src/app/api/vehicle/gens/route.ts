import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import CURATED from "@/data/vehicleConfigs.json";
import type { VehicleConfig } from "../config/route";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
type Gen = { gen: string; chassis?: string | null; year_from: number; year_to: number; body?: string | null; trims: string[]; colours: number; hasModel?: boolean };

// GET /api/vehicle/gens?make=Chevrolet            → models we hold configurator data for
// GET /api/vehicle/gens?make=Chevrolet&model=Corvette → every generation we hold, newest first (library only, no paid API)
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make") ?? "";
  const model = u.searchParams.get("model") ?? "";
  if (!make) return NextResponse.json({ error: "make required" }, { status: 400 });
  const db = serverSupabase();
  const cur = (CURATED as unknown as VehicleConfig[]).filter((g) => norm(g.make) === norm(make));
  const { data: rows } = db ? await db.from("vehicle_configs").select("make,model,gen,chassis,year_from,year_to,body,trims,colors").ilike("make", make) : { data: [] as VehicleConfig[] };
  const all = [...cur, ...((rows ?? []) as VehicleConfig[])];
  if (!model) {
    const models = [...new Set(all.map((g) => g.model))].sort();
    return NextResponse.json({ models });
  }
  const { data: lib } = db ? await db.from("car_models").select("model,year_from,year_to,license_risk").ilike("make", make).eq("status", "ready").eq("is_modded", false) : { data: [] };
  const libFor = (lib ?? []).filter((r: { model: string }) => norm(r.model) === norm(model));
  const seen = new Map<string, Gen>();
  for (const g of all.filter((g) => norm(g.model) === norm(model))) {
    const key = `${g.year_from}`;
    if (seen.has(key)) continue; // curated first, then researched
    const hasModel = libFor.some((r: { year_from: number | null; year_to: number | null }) => r.year_from && (r.year_to ?? r.year_from) >= g.year_from - 1 && r.year_from <= g.year_to + 1);
    seen.set(key, { gen: g.gen, chassis: (g as { chassis?: string }).chassis ?? null, year_from: g.year_from, year_to: g.year_to, body: (g as { body?: string }).body ?? null, trims: (g.trims ?? []).map((t) => t.name), colours: (g.colors ?? []).length, hasModel });
  }
  const gens = [...seen.values()].sort((a, b) => b.year_from - a.year_from);
  return NextResponse.json({ gens });
}
