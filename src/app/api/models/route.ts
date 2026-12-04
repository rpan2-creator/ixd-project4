import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { extractJSON } from "@/lib/ai";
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
    const { data } = await db.from("car_models").select("*").ilike("make", make).eq("status", "ready").eq("is_modded", modded);
    const cm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
    library = (data ?? []).filter((r) => cm(r.model) === cm(model)).sort((a, b) => yearDist(a, year) - yearDist(b, year));
  }
  const hits = await searchSketchfabModels(`${make} ${model}${year ? ` ${year}` : ""}${modded ? " kit" : ""}`, 24);
  const more = year ? await searchSketchfabModels(`${make} ${model}`, 24) : [];
  const seen = new Set<string>();
  let ranked = rankModels([...hits, ...more].filter((h) => (seen.has(h.uid) ? false : (seen.add(h.uid), true))), { make, model, year, gen: year ? matchSpec(make, model, year)?.gen : undefined }, { modded }).slice(0, 14);
  // let the model pick: stock body, right generation, most detailed
  if (process.env.ANTHROPIC_API_KEY && ranked.length > 1) {
    const order = await cached(`models-ai|${make}|${model}|${year ?? ""}|${modded ? 1 : 0}`.toLowerCase(), "models", `${year ?? ""} ${make} ${model}`, async () => {
      const list = ranked.map(({ hit }, i) => `${i}: ${hit.name} (${hit.faceCount} faces)`).join("\n");
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5",
          max_tokens: 2000,
          system: `You choose 3D car models for a configurator. Target: ${modded ? "a MODIFIED / kitted" : "a STOCK road-going"} ${year ?? ""} ${make} ${model}. Rank candidate indices best-first. Strongly prefer: the same generation as the target year, the standard body style, ${modded ? "real aftermarket kits" : "factory appearance (no race cars, no body kits, no liveries, no concept/one-off, no different model like a Type R when the target is the base car)"}, higher detail. Drop candidates that are a different model or clearly wrong generation. Return ONLY JSON: {"order":[indices]}`,
          messages: [{ role: "user", content: list }],
        }),
      }).then((x) => x.json());
      const text = (r?.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
      const o = extractJSON<{ order: number[] }>(text)?.order;
      return o ? { payload: o } : null;
    }).catch(() => null);
    if (order?.payload?.length) ranked = order.payload.filter((i) => ranked[i]).map((i) => ranked[i]);
  }
  ranked = ranked.slice(0, 8);
  // only reuse a library model if it's the same generation (±4 model years); otherwise import the right one
  const best = (library[0] as { year_from: number | null; year_to: number | null } | undefined) ?? null;
  const close = best && (!year || yearDist(best, year) <= 4);
  return NextResponse.json({
    model: close ? best : null,
    nearest: best,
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
