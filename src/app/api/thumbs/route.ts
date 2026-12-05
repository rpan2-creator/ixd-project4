import { adminOnly } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { WHEELS } from "@/lib/catalog";

// POST { id, png } → stores a rendered wheel thumbnail once (first write wins; never overwrites).
export async function POST(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { id, png } = await req.json();
  const db = serverSupabase();
  if (!db || !WHEELS.some((w) => w.id === id) || typeof png !== "string" || !png.startsWith("data:image/png;base64,")) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const bin = Buffer.from(png.slice(22), "base64");
  if (bin.byteLength > 600_000) return NextResponse.json({ error: "too large" }, { status: 413 });
  const up = await db.storage.from("car-models").upload(`thumbs/wheel-v3-${id}.png`, bin, { contentType: "image/png", upsert: false, cacheControl: "31536000" });
  return NextResponse.json(up.error ? { error: up.error.message } : { ok: true });
}
