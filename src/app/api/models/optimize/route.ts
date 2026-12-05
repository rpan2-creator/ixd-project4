import { adminOnly, guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { optimizeGlb } from "@/lib/optimize";

export const maxDuration = 300;

// POST { id, kind?: "car" | "wheel" } → re-encode an existing library model for the web.
export async function POST(req: Request) {
  const { id, kind } = await req.json();
  const db = serverSupabase();
  if (!db || !id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const table = kind === "wheel" ? "wheel_models" : "car_models";
  const { data: row } = await db.from(table).select("*").eq("id", id).maybeSingle();
  if (!row?.glb_url) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (String(row.glb_url).includes(".opt.glb")) return NextResponse.json({ model: row, skipped: true });
  // Anyone may ask for a too-heavy model to be slimmed (idempotent, rate-limited); everything else is admin-only.
  if (Number(row.size_mb ?? 0) > 18) { const g = await guard(req, "optimize", 6); if (g) return g; }
  else { const g = adminOnly(req); if (g) return g; }
  const raw = new Uint8Array((await fetch(row.glb_url as string).then((r) => r.arrayBuffer())) as ArrayBuffer);
  const o = await optimizeGlb(raw);
  if (o.byteLength >= raw.byteLength) return NextResponse.json({ model: row, skipped: true });
  const path = `sketchfab/${kind === "wheel" ? "wheel-" : ""}${row.source_uid}.opt.glb`;
  const up = await db.storage.from("car-models").upload(path, o, { contentType: "model/gltf-binary", upsert: false });
  if (up.error && !/exists/i.test(up.error.message)) return NextResponse.json({ error: up.error.message }, { status: 502 });
  const glb_url = db.storage.from("car-models").getPublicUrl(path).data.publicUrl;
  const { data, error } = await db.from(table).update({ glb_url, size_mb: Math.round((o.byteLength / 1e6) * 10) / 10 }).eq("id", id).select("*").single();
  return NextResponse.json(error ? { error: error.message } : { model: data, from: raw.byteLength, to: o.byteLength });
}
