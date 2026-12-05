import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

/** Per-IP daily cap for routes that spend paid API calls. Returns a 429 response when over the cap. */
export async function guard(req: Request, bucket: string, perDay = 30): Promise<NextResponse | null> {
  if (process.env.ADMIN_TOKEN && (req.headers.get("x-admin-token") === process.env.ADMIN_TOKEN || (req.headers.get("cookie") ?? "").includes(`offset_admin=${process.env.ADMIN_TOKEN}`))) return null;
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon";
  const db = serverSupabase();
  if (!db) return null;
  const key = `${bucket}|${ip}`;
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await db.from("rate_limits").select("n,day").eq("key", key).maybeSingle();
  const n = data && data.day === today ? data.n : 0;
  if (n >= perDay) return NextResponse.json({ error: "Daily limit reached for live searches — results already in the database are still available. Try again tomorrow." }, { status: 429 });
  await db.from("rate_limits").upsert({ key, n: n + 1, day: today });
  return null;
}

/** Admin-only routes (seeding, audits, internal tools). */
export function adminOnly(req: Request): NextResponse | null {
  const t = process.env.ADMIN_TOKEN;
  if (!t) return NextResponse.json({ error: "disabled" }, { status: 403 });
  const cookie = (req.headers.get("cookie") ?? "").match(/offset_admin=([^;]+)/)?.[1];
  const got = req.headers.get("x-admin-token") ?? new URL(req.url).searchParams.get("admin") ?? cookie;
  return got === t ? null : NextResponse.json({ error: "forbidden" }, { status: 403 });
}
