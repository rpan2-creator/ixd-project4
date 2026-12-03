// Cache for web-search results. Uses Supabase when configured, otherwise process memory.
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let sb: SupabaseClient | null | undefined;
export function serverSupabase() {
  if (sb !== undefined) return sb;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  sb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return sb;
}

const mem = new Map<string, { at: number; value: unknown }>();
const TTL = 1000 * 60 * 60 * 24 * 3; // 3 days

export async function cached<T>(key: string, kind: string, vehicle: string | null, fn: () => Promise<{ payload: T; sources?: unknown; model?: string } | null>): Promise<{ payload: T; sources?: unknown; cached: boolean } | null> {
  const db = serverSupabase();
  if (db) {
    const { data } = await db.from("search_cache").select("payload,sources,created_at").eq("key", key).maybeSingle();
    if (data && Date.now() - new Date(data.created_at).getTime() < TTL) return { payload: data.payload as T, sources: data.sources, cached: true };
  } else {
    const m = mem.get(key);
    if (m && Date.now() - m.at < TTL) return { ...(m.value as { payload: T; sources?: unknown }), cached: true };
  }
  const fresh = await fn();
  if (!fresh) return null;
  if (db) await db.from("search_cache").upsert({ key, kind, vehicle, payload: fresh.payload, sources: fresh.sources ?? [], model: fresh.model ?? null, created_at: new Date().toISOString() });
  else mem.set(key, { at: Date.now(), value: fresh });
  return { ...fresh, cached: false };
}

export const dbStatus = () => ({ supabase: !!serverSupabase() });
