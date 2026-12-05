import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import CURATED from "@/lib/curated-cases.json";

// GET /api/cases/cars → every make/model that has builds in the library, with counts (for the car picker)
export async function GET() {
  const counts = new Map<string, { make: string; model: string; n: number }>();
  const add = (make?: string | null, model?: string | null) => {
    if (!make || !model) return;
    const k = `${make}|${model}`.toLowerCase();
    const c = counts.get(k) ?? { make, model, n: 0 };
    c.n++;
    counts.set(k, c);
  };
  for (const c of CURATED as { make: string; model: string }[]) add(c.make, c.model);
  const db = serverSupabase();
  if (db) {
    const { data } = await db.from("cases").select("make,model,image,video_id").limit(2000);
    for (const r of data ?? []) if (r.image || r.video_id) add(r.make, r.model);
  }
  const cars = [...counts.values()].sort((a, b) => b.n - a.n);
  return NextResponse.json({ cars }, { headers: { "cache-control": "s-maxage=600, stale-while-revalidate=3600" } });
}
