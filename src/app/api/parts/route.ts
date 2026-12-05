import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

// GET /api/parts?cat=wheels&brand=&q=&vehicle=&limit=
export async function GET(req: Request) {
  const u = new URL(req.url);
  const db = serverSupabase();
  if (!db) return NextResponse.json({ items: [] });
  let q = db.from("parts").select("*").order("source", { ascending: true }).order("brand");
  const cat = u.searchParams.get("cat");
  const brand = u.searchParams.get("brand");
  const text = u.searchParams.get("q")?.replace(/[%,()]/g, "");
  const vehicle = u.searchParams.get("vehicle")?.replace(/[%,()]/g, "");
  if (cat) q = q.eq("category", cat);
  if (brand) q = q.ilike("brand", brand);
  if (text) q = q.or(`name.ilike.%${text}%,brand.ilike.%${text}%`);
  const lim = Math.min(400, Number(u.searchParams.get("limit")) || 100);
  const { data: raw, error } = await q.limit(vehicle ? 1000 : lim);
  const vk = vehicle?.toLowerCase();
  // fitment: bolt pattern + diameter range of the user's car (wheels), make / model (everything else)
  const bolt = u.searchParams.get("bolt")?.toLowerCase().replace(/\s/g, "").replace("×", "x");
  const [dmin, dmax] = (u.searchParams.get("dia") ?? "").split("-").map(Number);
  const make = vk?.split(" ")[0];
  type Row = { vehicle?: string | null; category: string; specs?: { sheet?: { specs?: { k: string; v: string }[]; fitment?: { note?: string } } } | null; name: string };
  const fit = (r: Row): "fits" | "check" | "no" => {
    if (r.vehicle) {
      const v = String(r.vehicle).toLowerCase().replace(/^(19|20)\d\d\s+/, "").trim();
      if (!vk) return "check";
      if (vk === v || vk.includes(v) || (make && v === make)) return "fits";
      // a more specific variant of the user's model (e.g. "Civic Type R" for a "Civic"): show, but ask to check
      if (v.startsWith(vk + " ")) return "check";
      return "no";
    }
    if (r.category !== "wheels" || !bolt) return "check";
    const text = [...(r.specs?.sheet?.specs ?? []).map((x) => `${x.k} ${x.v}`), r.specs?.sheet?.fitment?.note ?? "", r.name].join(" ").toLowerCase().replace(/×/g, "x").replace(/\s*x\s*/g, "x");
    const patterns = [...text.matchAll(/\b([4-8]x\d{2,3}(?:\.\d)?)\b/g)].map((m) => m[1]).filter((p) => !/^[4-8]x(1[0-2]|[5-9])$/.test(p));
    const sizes = [...text.matchAll(/\b(1[3-9]|2[0-4])(?=x\d{1,2}(?:\.\d)?\b|["″]|\s?in\b)/g)].map((m) => +m[1]);
    if (patterns.length && !patterns.some((p) => p === bolt || p.replace(".0", "") === bolt)) return "no";
    if (dmin && sizes.length && !sizes.some((d) => d >= dmin && d <= dmax)) return "no";
    return patterns.length ? "fits" : "check";
  };
  const showAll = u.searchParams.get("all") === "1";
  const data = (raw ?? []).map((r) => ({ ...r, fit: fit(r as Row) })).filter((r) => showAll || !vk || r.fit !== "no").sort((a, b) => (a.fit === "fits" ? 0 : 1) - (b.fit === "fits" ? 0 : 1)).slice(0, lim);
  const hidden = (raw ?? []).length - data.length;
  const { count } = await db.from("parts").select("id", { count: "exact", head: true });
  return NextResponse.json({ items: data ?? [], total: count ?? 0, hidden: Math.max(0, hidden), error: error?.message });
}
