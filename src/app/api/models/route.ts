import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { matchSpec } from "@/lib/vehicles";
import { lastSearchError, licenseSlug, rankModels, searchSketchfabModels, thumb } from "@/lib/models";

// GET /api/models?make=BMW&model=M4&year=2023[&modded=1]
// → the model already in our library (if any) + ranked Sketchfab candidates that can be imported.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make") ?? "";
  const model = u.searchParams.get("model") ?? "";
  const year = Number(u.searchParams.get("year")) || undefined;
  const modded = u.searchParams.get("modded") === "1";
  const id = u.searchParams.get("id");
  const db = serverSupabase();
  if (id && db) {
    const { data } = await db.from("car_models").select("*").eq("id", id).maybeSingle();
    return NextResponse.json({ model: data ?? null });
  }
  if (!make || !model) return NextResponse.json({ error: "make and model required" }, { status: 400 });

  let library: unknown[] = [];
  if (db) {
    const { data } = await db.from("car_models").select("*").ilike("make", make).ilike("model", model).eq("status", "ready").eq("is_modded", modded);
    library = (data ?? []).sort((a, b) => yearDist(a, year) - yearDist(b, year));
  }
  const hits = await searchSketchfabModels(`${make} ${model}${year ? ` ${year}` : ""}${modded ? " kit" : ""}`, 24);
  const more = year ? await searchSketchfabModels(`${make} ${model}`, 24) : [];
  const seen = new Set<string>();
  const ranked = rankModels([...hits, ...more].filter((h) => (seen.has(h.uid) ? false : (seen.add(h.uid), true))), { make, model, year, gen: year ? matchSpec(make, model, year)?.gen : undefined }, { modded }).slice(0, 8);
  return NextResponse.json({
    model: library[0] ?? null,
    library,
    canImport: !!process.env.SKETCHFAB_API_TOKEN && !!db,
    searched: hits.length + more.length,
    searchError: lastSearchError,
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
