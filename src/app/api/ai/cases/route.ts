import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached, serverSupabase } from "@/lib/cache";
import { enrichImages, grounded, searchJSON, vehicleLabel, youtubeId } from "@/lib/ai";
import { CATEGORY_QUERY, SYS_CASES, caseSources } from "@/lib/ai-prompts";
import { checkCaseImages } from "@/lib/caseCheck";

export const maxDuration = 60;
type Case = { images?: string[]; title: string; url: string; site: string; kind: string; summary: string; parts: string[]; cost_text: string | null; image?: string | null; video_id?: string | null; categories?: string[]; styles?: string[]; year?: number | null };

export async function POST(req: Request) {
  { const g = await guard(req, "ai/cases", 60); if (g) return g; }
  const { car, category } = await req.json();
  if (!car?.make) return NextResponse.json({ error: "car required" }, { status: 400 });
  const label = `${car.make} ${car.model}${car.gen ? ` ${car.gen}` : ""}`;
  const cat = category && category !== "all" ? category : "";
  const key = `cases4|${label}|${cat}`.toLowerCase();
  try {
    const out = await cached(key, "cases", vehicleLabel(car), async () => {
      const prompt = `Vehicle: ${car.year} ${label} (similar model years are fine). Find real modified examples${cat ? ` focused on ${CATEGORY_QUERY[cat] ?? cat}` : " (wheels, aero, exhaust, wraps, stance)"}.`;
      // curated sources first (maker galleries, tuner shops, owner forums); open web only as a fallback
      let r = await searchJSON<Case[]>({ system: SYS_CASES, prompt, maxUses: 6, allowed: caseSources(car.make) });
      if (!r.ok || !Array.isArray(r.data) || r.data.length < 3) {
        const open = await searchJSON<Case[]>({ system: SYS_CASES, prompt, maxUses: 5 });
        if (open.ok && (!r.ok || (Array.isArray(open.data) && open.data.length > ((r.data as Case[] | undefined)?.length ?? 0)))) r = open;
      }
      if (!r.ok) throw r;
      const items = grounded(Array.isArray(r.data) ? r.data : [], r.sources).map((c) => ({ ...c, video_id: youtubeId(c.url) }));
      const enriched = await enrichImages(items, 10, 6);
      // the cover must actually be this car (no logos, part shots or other generations)
      const covers = await checkCaseImages(enriched, `${label}${car.year ? ` (${car.year}-era)` : ""}`);
      const payload = enriched.map((c, i) => ({ ...c, image: covers[i], images: covers[i] ? [covers[i]!, ...(c.images ?? []).filter((u) => u !== covers[i])] : [] })).sort((a, b) => Number(!!b.image) - Number(!!a.image));
      // grow the case library
      const db = serverSupabase();
      if (db && payload.length) {
        const rows = payload.map((c) => ({
          url: c.url, title: c.title, site: c.site, kind: c.kind, summary: c.summary, parts: c.parts ?? [], cost_text: c.cost_text,
          image: c.image ?? null, images: c.images ?? (c.image ? [c.image] : []), video_id: c.video_id ?? null,
          categories: (c.categories?.length ? c.categories : cat ? [cat] : []).slice(0, 6), styles: (c.styles ?? []).slice(0, 4),
          make: car.make, model: car.model, year: c.year ?? car.year ?? null, vehicle: vehicleLabel(car), source: "web",
        }));
        await db.from("cases").upsert(rows, { onConflict: "url", ignoreDuplicates: false });
      }
      return { payload, sources: r.sources, model: r.model };
    });
    return NextResponse.json({ items: out?.payload ?? [], cached: out?.cached ?? false });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ items: [], error: err.error ?? String(e), needsKey: err.needsKey }, { status: err.needsKey ? 200 : 502 });
  }
}
