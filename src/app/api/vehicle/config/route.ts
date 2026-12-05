import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { searchJSON } from "@/lib/ai";
import { guard } from "@/lib/guard";
import CURATED from "@/data/vehicleConfigs.json";

export const maxDuration = 120;
export type Trim = { name: string; years?: number[]; body?: string; distinct_body?: boolean; engine?: { disp_cc?: number; cyl?: number; layout?: string; aspiration?: string; hp?: number; tq_lbft?: number }; drive?: string; trans?: string; weight_kg?: number; zero60_s?: number; wheels?: { front?: string; rear?: string }; tires?: { front?: string; rear?: string }; brakes?: string; price_usd?: number };
export type Colour = { name: string; hex: string; finish: "solid" | "metallic" | "pearl" | "matte" | "tricoat"; years?: number[]; extra_cost_usd?: number };
export type VehicleConfig = { make: string; model: string; gen: string; chassis?: string; year_from: number; year_to: number; body?: string; trims: Trim[]; colors: Colour[] };

const SYS = `You build an accurate configurator record for one car model generation, US market. Use web search: the manufacturer's site and press releases, Car and Driver / MotorTrend / Edmunds spec pages, and paint-code sites (paintref.com, automotivetouchup.com) for colour names. Only report what sources state.
Return JSON only:
{"gen":"generation name e.g. C8 / G82 / 992","chassis":"code","year_from":YYYY,"year_to":YYYY (last model year, or current year if still on sale),"body":"coupe|sedan|hatch|wagon|suv|truck|convertible",
"trims":[{"name":"exact trim / package name, e.g. Stingray 1LT, Stingray Z51, Z06, E-Ray, ZR1","body":"…","distinct_body":true if this trim looks visibly different (own bumpers / wide body / wing), "engine":{"disp_cc":5500,"cyl":8,"layout":"V|inline|flat|electric","aspiration":"NA|turbo|twin-turbo|supercharged|hybrid|electric","hp":670,"tq_lbft":460},"drive":"RWD|AWD|FWD","trans":"8-speed DCT","weight_kg":1680,"zero60_s":2.6,"wheels":{"front":"20x10","rear":"21x13"},"tires":{"front":"275/30ZR20","rear":"345/25ZR21"},"brakes":"…","price_usd":base MSRP}],
"colors":[{"name":"official paint name","hex":"#rrggbb best visual match","finish":"solid|metallic|pearl|matte|tricoat","years":[model years offered, omit if all],"extra_cost_usd":0}]}
List EVERY trim / performance variant sold in the generation (not just three) and EVERY factory exterior colour offered across the generation (typically 10–25).
OUTPUT RULES: after searching, reply with the JSON object ONLY — no prose before or after, no notes about sources, no explanations of conflicts (pick the most common figure). Omit fields you can't find instead of explaining. Keep strings short.`;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// GET /api/vehicle/config?make&model&year → configurator record for the generation that covers that year
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make") ?? "";
  const model = u.searchParams.get("model") ?? "";
  const year = Number(u.searchParams.get("year")) || new Date().getFullYear();
  const db = serverSupabase();
  if (!make || !model || !db) return NextResponse.json({ error: "make and model required" }, { status: 400 });
  // Curated dataset bundled with the app: always available, also written to the DB so it shows up in batch tools.
  const ALIAS: Record<string, string> = { gti: "golfgti", mx5: "mx5miata", miata: "mx5miata", "86": "gr86", grsupra: "supra", wrxsti: "wrxsti", evo: "lancerevolution", gtr: "gtr", skyline: "skylinegtr", cayman: "718cayman", huracan: "huracan", c63: "amgc63", c63amg: "amgc63", amggt: "amggt", rs6: "rs6avant", rsq: "rsq", ct5vblackwing: "ct5v", ioniq5n: "ioniq5n" };
  const want = ALIAS[norm(model)] ?? norm(model);
  const pool = (CURATED as unknown as (VehicleConfig & { chassis: string; body: string })[]).filter((g) => norm(g.make) === norm(make) && year >= g.year_from && year <= g.year_to);
  const cur = pool.find((g) => norm(g.model) === want);
  if (cur) {
    const row = { ...cur, sources: ["OFFSET curated — manufacturer spec sheets"] };
    await db.from("vehicle_configs").upsert(row, { onConflict: "make,model,year_from", ignoreDuplicates: true });
    return NextResponse.json({ config: row, cached: true });
  }
  const { data } = await db.from("vehicle_configs").select("*").ilike("make", make);
  const rows = (data ?? []).filter((r) => norm(r.model) === norm(model));
  const hit = rows.find((r) => year >= r.year_from && year <= r.year_to);
  if (hit) return NextResponse.json({ config: hit, cached: true });
  if (u.searchParams.get("cacheOnly") === "1") return NextResponse.json({ config: null });
  const gate = await guard(req, "vehicle", 40);
  if (gate) return gate;
  const r = await searchJSON<VehicleConfig>({ system: SYS, prompt: `config: ${year} ${make} ${model}. Car: ${year} ${make} ${model}. Give the generation that includes the ${year} model year.`, maxUses: 5, maxTokens: 20000 });
  if (!r.ok && r.missing) return NextResponse.json({ config: null, missing: true });
  if (!r.ok || !r.data || !Array.isArray((r.data as VehicleConfig).trims)) return NextResponse.json({ error: r.ok ? "No data" : r.error }, { status: 502 });
  const c = clean(r.data as VehicleConfig);
  const row = { make, model, gen: c.gen, chassis: c.chassis ?? null, year_from: Math.min(c.year_from || year, year), year_to: Math.max(c.year_to || year, year), body: c.body ?? null, trims: c.trims, colors: (c.colors ?? []).filter((x) => /^#[0-9a-f]{6}$/i.test(x.hex)), sources: r.sources ?? [] };
  const up = await db.from("vehicle_configs").upsert(row, { onConflict: "make,model,year_from" }).select("*").single();
  return NextResponse.json({ config: up.data ?? row, cached: false });
}

function clean<T>(v: T): T {
  if (typeof v === "string") return v.replace(/<\/?cite[^>]*>/g, "").trim() as T;
  if (Array.isArray(v)) return v.map(clean) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) as T;
  return v;
}
