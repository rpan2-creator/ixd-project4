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
  if (vehicle) q = q.or(`vehicle.is.null,vehicle.ilike.%${vehicle}%`);
  const { data, error } = await q.limit(Math.min(200, Number(u.searchParams.get("limit")) || 100));
  const { count } = await db.from("parts").select("id", { count: "exact", head: true });
  return NextResponse.json({ items: data ?? [], total: count ?? 0, error: error?.message });
}
