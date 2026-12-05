import { adminOnly } from "@/lib/guard";
import { requestResource } from "@/lib/library";
import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { LibRow, checkRow, vision } from "@/lib/modelCheck";
import { extractJSON } from "@/lib/ai";
import { matchSpec } from "@/lib/vehicles";
import CURATED from "@/data/vehicleConfigs.json";
import { lastSearchError, licenseSlug, rankModels, searchSketchfabModels, thumb } from "@/lib/models";

export const maxDuration = 60;

// GET /api/models?make=BMW&model=M4&year=2023[&modded=1]
// → the model already in our library (if any) + ranked Sketchfab candidates that can be imported.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make") ?? "";
  const model = u.searchParams.get("model") ?? "";
  const year = Number(u.searchParams.get("year")) || undefined;
  const modded = u.searchParams.get("modded") === "1";
  const trim = (u.searchParams.get("trim") ?? "").trim();
  const distinct = u.searchParams.get("distinct") === "1" && !!trim;
  const tk = trim.toLowerCase().replace(/[^a-z0-9]/g, "");
  const trimHit = (r: { trim?: string | null; title?: string | null }) => !!tk && (((r.trim ?? "").toLowerCase().replace(/[^a-z0-9]/g, "") === tk) || (r.title ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").includes(tk));
  const id = u.searchParams.get("id");
  const db = serverSupabase();
  if (id && db) {
    const { data } = await db.from("car_models").select("*").eq("id", id).maybeSingle();
    return NextResponse.json({ model: data ?? null });
  }
  if (!make || !model) return NextResponse.json({ error: "make and model required" }, { status: 400 });

  let library: unknown[] = [];
  if (db) {
    const { data } = await db.from("car_models").select("*").ilike("make", make).eq("status", "ready").eq("is_modded", modded);
    const cm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
    // Same generation = same body, so within the generation prefer: right trim → clean licence → a file light enough to open fast → closest year.
    const heavy = (r: { size_mb?: number | string | null }) => Number(Number(r.size_mb ?? 0) > 18);
    // the generation's real year span (C7 2014–19 vs C8 2020+) — a model from another generation is a different body
    const g = year ? (CURATED as { make: string; model: string; year_from: number; year_to: number }[]).find((x) => cm(x.make) === cm(make) && cm(x.model) === cm(model) && year >= x.year_from && year <= x.year_to) : undefined;
    const sameGen = (r: { year_from: number | null; year_to: number | null }) => g ? Number((r.year_from ?? 0) <= g.year_to && (r.year_to ?? r.year_from ?? 0) >= g.year_from) : Number(yearDist(r, year) <= 3);
    library = (data ?? []).filter((r) => cm(r.model) === cm(model)).sort((a, b) => sameGen(b) - sameGen(a) || Number(trimHit(b)) - Number(trimHit(a)) || Number(!!a.license_risk) - Number(!!b.license_risk) || heavy(a) - heavy(b) || yearDist(a, year) - yearDist(b, year));
  }
  // The public site only ever reads the library. Finding / importing new models is an internal (admin) job,
  // and nothing here spends the Claude API.
  {
    const best = (library[0] as { year_from: number | null; year_to: number | null } | undefined) ?? null;
    const close = best && (!year || yearDist(best, year) <= 6) && (!distinct || trimHit(best as { trim?: string | null; title?: string | null }));
    if (adminOnly(req)) {
      if (!close) await requestResource("car-model", `${year ?? ""} ${make} ${model}${distinct ? ` ${trim}` : ""}`.trim());
      return NextResponse.json({ model: close ? best : null, nearest: best, library, canImport: false, searched: 0, candidates: [] });
    }
  }
  const gen = year ? matchSpec(make, model, year)?.gen : undefined;
  const hits = await searchSketchfabModels(`${make} ${model}${distinct ? ` ${trim}` : ""}${year ? ` ${year}` : ""}${modded ? " kit" : ""}`, 24);
  const more = year ? await searchSketchfabModels(`${make} ${model}`, 24) : [];
  const seen = new Set<string>();
  let ranked = rankModels([...hits, ...more].filter((h) => (seen.has(h.uid) ? false : (seen.add(h.uid), true))), { make, model, year, gen }, { modded }).slice(0, 14);
  const visionRan = false;
  ranked = ranked.slice(0, 8);
  // only reuse a library model if it's the same generation (±4 model years); otherwise import the right one
  const best = (library[0] as { year_from: number | null; year_to: number | null } | undefined) ?? null;
  const close = best && (!year || yearDist(best, year) <= 6) && (!distinct || trimHit(best as { trim?: string | null; title?: string | null }));
  return NextResponse.json({
    model: close ? best : null,
    nearest: best,
    library,
    canImport: !!process.env.SKETCHFAB_API_TOKEN && !!db,
    searched: hits.length + more.length,
    searchError: lastSearchError,
    verified: visionRan,
    candidates: ranked.map(({ hit, score }) => ({
      uid: hit.uid,
      name: hit.name,
      author: hit.user?.displayName,
      license: hit.license?.label,
      licenseSlug: licenseSlug(hit.license),
      faces: hit.faceCount,
      sizeMb: Math.round(((hit.archives?.glb?.size ?? 0) / 1e6) * 10) / 10,
      thumb: thumb(hit),
      viewerUrl: hit.viewerUrl,
      score: Math.round(score * 10) / 10,
    })),
  });
}

function yearDist(r: { year_from: number | null; year_to: number | null }, y?: number) {
  if (!y || !r.year_from) return 0;
  if (y >= r.year_from && y <= (r.year_to ?? r.year_from)) return 0;
  return Math.min(Math.abs(y - r.year_from), Math.abs(y - (r.year_to ?? r.year_from)));
}


