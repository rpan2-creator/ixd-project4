"use client";
import { useEffect, useState } from "react";

type State<T> = { items: T[]; loading: boolean; error?: string; needsKey?: boolean; cached?: boolean };

const mem = new Map<string, unknown>();

/** POST to one of the /api/ai/* routes, with a per-session client cache. */
export function useAi<T>(endpoint: string, body: Record<string, unknown> | null, deps: unknown[]): State<T> & { reload: () => void } {
  const [st, setSt] = useState<State<T>>({ items: [], loading: false });
  const [nonce, setNonce] = useState(0);
  const key = body ? endpoint + JSON.stringify(body) : "";
  useEffect(() => {
    if (!body) return;
    let off = false;
    const hit = mem.get(key) ?? (typeof sessionStorage !== "undefined" ? JSON.parse(sessionStorage.getItem("ai:" + key) ?? "null") : null);
    if (hit && nonce === 0) {
      setSt({ ...(hit as State<T>), loading: false });
      return;
    }
    setSt((s) => ({ ...s, loading: true, error: undefined }));
    fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, refresh: nonce > 0 }) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({ error: "Bad response" }));
        if (off) return;
        const s: State<T> = { items: j.items ?? [], loading: false, error: j.error, needsKey: j.needsKey, cached: j.cached };
        setSt(s);
        if (!j.error && (j.items?.length ?? 0) > 0) {
          mem.set(key, s);
          try {
            sessionStorage.setItem("ai:" + key, JSON.stringify(s));
          } catch {}
        }
      })
      .catch((e) => !off && setSt({ items: [], loading: false, error: String(e) }));
    return () => {
      off = true;
    };
  }, [key, nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  void deps;
  return { ...st, reload: () => setNonce((n) => n + 1) };
}

export const googleImages = (q: string) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}`;
export const youtubeSearch = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
export const redditSearch = (q: string) => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`;
