import { gameMarker } from "@/lib/license";
import { adminOnly, guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";
import { optimizeGlb } from "@/lib/optimize";
import { MOD_WORDS, OK_LICENSES, licenseSlug, licenseUrl } from "@/lib/models";

export const maxDuration = 300;

// POST { uid, make, model, year?, gen? } → downloads the GLB from Sketchfab into Supabase Storage
// and registers it in car_models. Idempotent on source_uid.
export async function POST(req: Request) {
  { const g = await guard(req, "import", 25); if (g) return g; }
  const { uid, make, model, year, gen, kind, wheel_id, trim } = await req.json();
  const isWheel = kind === "wheel";
  if (!uid || !/^[a-f0-9]{32}$/.test(uid) || (isWheel ? !wheel_id : !make || !model)) return NextResponse.json({ error: "uid + make/model (or wheel_id) required" }, { status: 400 });
  const db = serverSupabase();
  const token = process.env.SKETCHFAB_API_TOKEN;
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  const table = isWheel ? "wheel_models" : "car_models";
  const { data: existing } = await db.from(table).select("*").eq("source_uid", uid).maybeSingle();
  if (existing?.glb_url) return NextResponse.json({ model: existing, existed: true });
  if (!token) return NextResponse.json({ error: "SKETCHFAB_API_TOKEN is not set in Vercel", needsToken: true }, { status: 200 });

  // 1. metadata + license check
  const meta = await fetch(`https://api.sketchfab.com/v3/models/${uid}`).then((r) => r.json());
  const slug = licenseSlug(meta?.license) ?? undefined;
  if (!slug || OK_LICENSES[slug] === undefined) return NextResponse.json({ error: `License not usable: ${meta?.license?.label ?? "unknown"}` }, { status: 422 });

  // 2. signed download URL
  const dl = await fetch(`https://api.sketchfab.com/v3/models/${uid}/download`, { headers: { Authorization: `Token ${token}` } });
  const dj = await dl.json().catch(() => ({}));
  if (!dl.ok || !dj?.glb?.url) return NextResponse.json({ error: dj?.detail ?? `Sketchfab download failed (${dl.status})` }, { status: 502 });
  if (dj.glb.size > 150e6) return NextResponse.json({ error: "Model is larger than 150 MB" }, { status: 422 });

  // 3. copy into our storage
  const raw = await fetch(dj.glb.url).then((r) => r.arrayBuffer());
  // web-optimise (textures → 1024 WebP, meshopt geometry); fall back to the original on any error
  let bin: ArrayBuffer | Uint8Array = raw;
  const marker = gameMarker(new Uint8Array(raw));
  try {
    const o = await optimizeGlb(new Uint8Array(raw));
    if (o.byteLength < raw.byteLength) bin = o;
  } catch {}
  const path = isWheel ? `sketchfab/wheel-${uid}.glb` : `sketchfab/${uid}.glb`;
  const up = await db.storage.from("car-models").upload(path, bin, { contentType: "model/gltf-binary", upsert: false });
  if (up.error && !/exists/i.test(up.error.message)) return NextResponse.json({ error: `Storage: ${up.error.message}` }, { status: 502 });
  const glb_url = db.storage.from("car-models").getPublicUrl(path).data.publicUrl;

  if (isWheel) {
    const { data, error } = await db
      .from("wheel_models")
      .upsert({ wheel_id, title: meta.name, source: "sketchfab", source_uid: uid, author: meta.user?.displayName ?? null, author_url: meta.user?.profileUrl ?? null, license: meta.license?.label ?? slug, license_url: licenseUrl(slug), glb_url, size_mb: Math.round((bin.byteLength / 1e6) * 10) / 10, faces: meta.faceCount ?? null }, { onConflict: "source_uid" })
      .select("*")
      .single();
    return NextResponse.json(error ? { error: error.message } : { model: data });
  }
  const y = String(meta.name).match(/\b(19[5-9]\d|20[0-3]\d)\b/);
  const row = {
    make,
    model,
    gen: gen ?? null,
    trim: trim ?? null,
    license_risk: marker ? `game-extracted (${marker})` : null,
    year_from: y ? +y[1] : year ?? null,
    year_to: y ? +y[1] : year ?? null,
    title: meta.name,
    source: "sketchfab",
    source_uid: uid,
    author: meta.user?.displayName ?? null,
    author_url: meta.user?.profileUrl ?? null,
    license: meta.license?.label ?? slug,
    license_url: licenseUrl(slug),
    glb_path: path,
    glb_url,
    size_mb: Math.round((bin.byteLength / 1e6) * 10) / 10,
    faces: meta.faceCount ?? null,
    is_modded: MOD_WORDS.test(meta.name),
    status: "ready",
  };
  const { data, error } = await db.from("car_models").upsert(row, { onConflict: "source_uid" }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ model: data });
}

// PATCH { id, analysis } → save calibration (orientation, paint materials…)
export async function PATCH(req: Request) {
  { const g = adminOnly(req); if (g) return g; }
  const { id, analysis, kind } = await req.json();
  const db = serverSupabase();
  if (!db || !id) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { data, error } = await db.from(kind === "wheel" ? "wheel_models" : "car_models").update({ analysis }).eq("id", id).select("*").single();
  return NextResponse.json(error ? { error: error.message } : { model: data });
}
