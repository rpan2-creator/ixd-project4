import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { extractJSON } from "@/lib/ai";
import { matchSpec } from "@/lib/vehicles";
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
    library = (data ?? []).filter((r) => cm(r.model) === cm(model)).sort((a, b) => yearDist(a, year) - yearDist(b, year));
  }
  const gen = year ? matchSpec(make, model, year)?.gen : undefined;
  const hits = await searchSketchfabModels(`${make} ${model}${year ? ` ${year}` : ""}${modded ? " kit" : ""}`, 24);
  const more = year ? await searchSketchfabModels(`${make} ${model}`, 24) : [];
  const seen = new Set<string>();
  let ranked = rankModels([...hits, ...more].filter((h) => (seen.has(h.uid) ? false : (seen.add(h.uid), true))), { make, model, year, gen }, { modded }).slice(0, 14);
  // Vision check: look at each candidate's picture and keep only the right generation for this model year,
  // stock, complete and detailed. Names alone let the wrong generation through.
  let visionRan = false;
  if (process.env.ANTHROPIC_API_KEY && ranked.length > 0) {
    const pool = ranked.slice(0, 10);
    const verdict = await cached(`models-vis2|${make}|${model}|${year ?? ""}|${modded ? 1 : 0}`.toLowerCase(), "models", `${year ?? ""} ${make} ${model}`, async () => {
      const content: unknown[] = [];
      pool.forEach(({ hit }, i) => {
        const url = thumb(hit, 640);
        content.push({ type: "text", text: `#${i}: "${hit.name}" — ${hit.faceCount} faces` });
        if (url) content.push({ type: "image", source: { type: "url", url } });
      });
      content.push({ type: "text", text: `Target: ${modded ? "a MODIFIED / kitted" : "a STOCK road-going"} ${year ?? ""} ${make} ${model}${gen ? ` (generation ${gen})` : ""}. Reply with JSON only.` });
      const r = await vision(`You verify 3D car models for a configurator by LOOKING at their pictures. For each candidate decide whether the picture shows the target car in the generation that was on sale in the target model year (judge by headlights, grille, body shape — not by the title). Reject: a different generation or facelift era that looks clearly different, a different model, race / police / rally / drift / heavily modified cars${modded ? " (modified is wanted here)" : ""}, toys, low-poly or cartoon models, broken / partial / interior-only models, wireframes. Then rank the accepted ones best-first by realism and detail (complete exterior, real wheels, lights, interior). Return {"accept":[indices best-first],"notes":{"<index>":"generation or years shown, and why rejected if rejected"}}. If none is acceptable return {"accept":[]}.`, content);
      const o = extractJSON<{ accept: number[]; notes?: Record<string, string> }>(r);
      return o && Array.isArray(o.accept) ? { payload: o } : null;
    }).catch(() => null);
    if (verdict?.payload) {
      visionRan = true;
      ranked = verdict.payload.accept.filter((i) => pool[i]).map((i) => pool[i]);
    }
  }
  // Library rows are checked the same way against this exact model year (fixes rows imported for the wrong generation).
  if (process.env.ANTHROPIC_API_KEY && db && year && library.length) {
    const rows = library as LibRow[];
    const keep: LibRow[] = [];
    for (const row of rows.slice(0, 3)) {
      const v = await checkRow(row, make, model, year, gen);
      if (!v || v.match) keep.push(row);
      else if (v.years && v.years[0] > 1950 && (row.year_from !== v.years[0] || row.year_to !== v.years[1])) await db.from("car_models").update({ year_from: v.years[0], year_to: v.years[1] }).eq("id", row.id);
    }
    library = [...keep, ...rows.slice(3)];
  }
  ranked = ranked.slice(0, 8);
  // only reuse a library model if it's the same generation (±4 model years); otherwise import the right one
  const best = (library[0] as { year_from: number | null; year_to: number | null } | undefined) ?? null;
  const close = best && (!year || yearDist(best, year) <= 3);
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


type LibRow = { id: string; source_uid: string | null; title: string | null; year_from: number | null; year_to: number | null; faces: number | null };

async function vision(system: string, content: unknown[]): Promise<string> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_VISION_MODEL || process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 3000, system, messages: [{ role: "user", content }] }),
  }).then((x) => x.json());
  return (r?.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
}

/** Does the stored model really show this model year's generation, at usable quality? Cached per model + year. */
async function checkRow(row: LibRow, make: string, model: string, year: number, gen?: string) {
  if (!row.source_uid) return null;
  const v = await cached(`model-ok2|${row.source_uid}|${year}`, "models", `${year} ${make} ${model}`, async () => {
    const meta = await fetch(`https://api.sketchfab.com/v3/models/${row.source_uid}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    const imgs: { url: string; width: number }[] = meta?.thumbnails?.images ?? [];
    const url = [...imgs].sort((a, b) => Math.abs(a.width - 720) - Math.abs(b.width - 720))[0]?.url;
    if (!url) return null;
    const text = await vision(
      `You verify a 3D car model by LOOKING at its picture. Target: a stock ${year} ${make} ${model}${gen ? ` (generation ${gen})` : ""}. Return JSON only: {"match":true|false,"years":[firstModelYear,lastModelYear] of the generation actually shown,"quality":1-5,"why":"short"}. "match" is true only if the picture shows the same model in the generation sold in ${year} AND it is a complete, realistic, reasonably detailed stock car (quality >= 3). Police / race / toy / low-poly / broken models are not a match.`,
      [{ type: "text", text: `"${row.title ?? ""}" — ${row.faces ?? "?"} faces` }, { type: "image", source: { type: "url", url } }],
    );
    const o = extractJSON<{ match: boolean; years?: [number, number]; quality?: number; why?: string }>(text);
    return o && typeof o.match === "boolean" ? { payload: o } : null;
  }).catch(() => null);
  return v?.payload ?? null;
}
