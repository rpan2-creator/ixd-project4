import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import CURATED from "@/lib/curated-cases.json";

type Row = { id?: string; url: string; title: string; image?: string | null; images?: string[] | null; video_id?: string | null; make?: string | null; model?: string | null; categories?: string[] | null; styles?: string[] | null; summary?: string | null; vehicle?: string | null; kind?: string | null; parts?: unknown[] | null; likes?: number | null; source?: string | null };

/* Library quality bar: a build must show the car (a photo or a video), and fitment guides,
   wheel-only product shots and photo-less forum threads are not "builds". */
const WEAK = /fitment guide|wheel fitment|aftermarket wheels gallery|wheel gallery|custom wheels:/i;
const HIDE = new Set([
  "https://www.threepiece.us/blog/c8-corvette-stingray-wheel-fitment-guide/",
  "https://www.forgelitewheels.com/chevrolet-c8-corvette-aftermarket-wheel-fitment-guide",
  "https://www.spluxwheels.com/blogs/wheel-gallery/sa-08-2023-corvette-stingray",
  "https://rvrnwheel.com/blogs/corvette-custom-wheel-project/2023-corvette-c8-stingray-z51-gloss-black-polished-forged-wheels-rv-mc23-20x9-21x12",
  "https://wheelfront.com/chevrolet-c8-corvette-aftermarket-wheels-gallery/",
  "https://www.aerolarri.com/fitment.html",
]);
// fixes for library rows whose scraped photo set mixed in other cars
const IMG_FIX: Record<string, string[]> = {
  "https://boostdistrict.com/blogs/our-builds/the-ultimate-boosted-c8-corvette-build": ["https://boostdistrict.com/cdn/shop/files/BoostedC8-Blog-Header-Image.jpg?v=1731394839&width=2000", "http://boostdistrict.com/cdn/shop/articles/Boosted-C8-Twinturbo-Build-By-Boost-District.png?v=1732606143&width=1024"],
};
const good = (r: Row) => !HIDE.has(r.url) && !!(r.image || r.video_id) && !WEAK.test(r.title ?? "");
const fix = (r: Row): Row => (IMG_FIX[r.url] ? { ...r, images: IMG_FIX[r.url], image: IMG_FIX[r.url][0] } : r);

// GET /api/cases?make=&model=&cat=&style=&q=&limit=&id=&all=1
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("id");
  const cur = CURATED as unknown as Row[];
  if (id?.startsWith("cur-")) return NextResponse.json({ item: cur.find((c) => c.id === id) ?? null });
  const db = serverSupabase();
  if (id) {
    const { data } = db ? await db.from("cases").select("*").eq("id", id).maybeSingle() : { data: null };
    return NextResponse.json({ item: data });
  }
  const make = u.searchParams.get("make")?.toLowerCase();
  const model = u.searchParams.get("model")?.toLowerCase();
  const cat = u.searchParams.get("cat");
  const style = u.searchParams.get("style");
  const text = u.searchParams.get("q")?.replace(/[%,()]/g, "").trim();
  const lim = Math.min(60, Number(u.searchParams.get("limit")) || 24);
  const tl = text?.toLowerCase();
  const match = (r: Row) =>
    (!make || r.make?.toLowerCase() === make) && (!model || r.model?.toLowerCase() === model) && (!cat || r.categories?.includes(cat)) && (!style || r.styles?.includes(style)) &&
    (!tl || [r.title, r.summary, r.vehicle, r.make, r.model, ...(r.parts ?? []).map(String)].join(" ").toLowerCase().includes(tl));
  const curated = cur.filter(match);
  let rows: Row[] = [];
  if (db) {
    let q = db.from("cases").select("*").order("image", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
    if (make) q = q.ilike("make", make);
    if (model) q = q.ilike("model", model);
    if (cat) q = q.contains("categories", [cat]);
    if (style) q = q.contains("styles", [style]);
    if (text) q = q.or(`title.ilike.%${text}%,summary.ilike.%${text}%,vehicle.ilike.%${text}%,make.ilike.%${text}%,model.ilike.%${text}%`);
    const { data } = await q.limit(120);
    rows = ((data ?? []) as Row[]).filter(good).map(fix);
  }
  const seen = new Set<string>();
  const items = [...curated, ...rows].filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true)));
  // curated, fully documented builds first; then by photos and parts listed
  const score = (r: Row) => (r.source === "curated" ? 100 : 0) + Math.min(6, r.images?.length ?? (r.image ? 1 : 0)) * 3 + Math.min(8, r.parts?.length ?? 0) + (r.likes ?? 0) / 20;
  items.sort((a, b) => score(b) - score(a));
  return NextResponse.json({ items: items.slice(0, lim) });
}
