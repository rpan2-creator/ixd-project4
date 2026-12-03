import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

// GET /api/cases?make=&model=&cat=&style=&q=&limit=&id=
export async function GET(req: Request) {
  const u = new URL(req.url);
  const db = serverSupabase();
  if (!db) return NextResponse.json({ items: [] });
  const id = u.searchParams.get("id");
  if (id) {
    const { data } = await db.from("cases").select("*").eq("id", id).maybeSingle();
    return NextResponse.json({ item: data });
  }
  let q = db.from("cases").select("*").order("image", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
  const make = u.searchParams.get("make");
  const model = u.searchParams.get("model");
  const cat = u.searchParams.get("cat");
  const style = u.searchParams.get("style");
  const text = u.searchParams.get("q");
  if (make) q = q.ilike("make", make);
  if (model) q = q.ilike("model", model);
  if (cat) q = q.contains("categories", [cat]);
  if (style) q = q.contains("styles", [style]);
  if (text) q = q.or(`title.ilike.%${text.replace(/[%,()]/g, "")}%,summary.ilike.%${text.replace(/[%,()]/g, "")}%,vehicle.ilike.%${text.replace(/[%,()]/g, "")}%`);
  const { data, error } = await q.limit(Math.min(60, Number(u.searchParams.get("limit")) || 24));
  return NextResponse.json({ items: data ?? [], error: error?.message });
}
