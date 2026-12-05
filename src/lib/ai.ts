// Server-only helpers: Claude API with the web_search server tool.
// Everything returned to the UI is checked against the URLs the search actually returned,
// so the model can summarise sources but cannot invent links.

export type SearchHit = { url: string; title: string; page_age?: string };
export type AiResult<T> = { ok: true; data: T; sources: SearchHit[]; model: string } | { ok: false; error: string; needsKey?: boolean; paused?: boolean; missing?: boolean };

import { serverSupabase } from "@/lib/cache";
import { requestResource } from "@/lib/library";

const MODEL = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export function hasKey() {
  return !!process.env.ANTHROPIC_API_KEY;
}

type Block = { type: string; text?: string; content?: unknown };

/** Site-wide daily cap on paid Claude calls (agent features only). */
export async function aiBudget(): Promise<boolean> {
  const db = serverSupabase();
  if (!db) return true;
  const cap = Number(process.env.AI_DAILY_CAP) || 200;
  const today = new Date().toISOString().slice(0, 10);
  const key = "global|ai";
  const { data } = await db.from("rate_limits").select("n,day").eq("key", key).maybeSingle();
  const n = data && data.day === today ? data.n : 0;
  if (n >= cap) return false;
  await db.from("rate_limits").upsert({ key, n: n + 1, day: today });
  return true;
}
export const BUDGET_MSG = "Our assistant has answered a lot of questions today — please try again tomorrow. Everything in the library is still available.";
export const LIBRARY_MSG = "Not in our library yet — we've noted it and will add it.";

export async function searchJSON<T>(opts: { system: string; prompt: string; maxUses?: number; city?: string; region?: string; allowed?: string[]; maxTokens?: number; agent?: boolean }): Promise<AiResult<T>> {
  // Resources (cars, configs, parts, cases, shops) come from the library only; the API is for the agent.
  if (!opts.agent) {
    await requestResource("search", opts.prompt.slice(0, 160));
    return { ok: false, error: LIBRARY_MSG, missing: true };
  }
  if (!(await aiBudget())) return { ok: false, error: BUDGET_MSG, paused: true };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, error: "ANTHROPIC_API_KEY is not set", needsKey: true };
  const tool: Record<string, unknown> = { type: "web_search_20250305", name: "web_search", max_uses: opts.maxUses ?? 4 };
  if (opts.city || opts.region) tool.user_location = { type: "approximate", city: opts.city, region: opts.region, country: "US", timezone: "America/New_York" };
  if (opts.allowed?.length) tool.allowed_domains = opts.allowed;
  let messages: { role: string; content: unknown }[] = [{ role: "user", content: opts.prompt }];
  const blocks: Block[] = [];
  let lastStop = "";
  try {
    // follow pause_turn up to 3 times
    for (let i = 0; i < 3; i++) {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL(), max_tokens: opts.maxTokens ?? 8000, system: opts.system, messages, tools: [tool] }),
      });
      const j = await r.json();
      if (!r.ok) {
        const msg: string = j?.error?.message ?? `Claude API error ${r.status}`;
        // Never show raw billing / quota text to visitors.
        if (/usage limit|credit balance|rate limit|overloaded/i.test(msg) || r.status === 429 || r.status === 529) return { ok: false, error: "Live research is paused right now — showing saved results. Try again later.", paused: true };
        return { ok: false, error: msg };
      }
      blocks.push(...(j.content ?? []));
      lastStop = j.stop_reason;
      if (j.stop_reason !== "pause_turn") break;
      messages = [...messages, { role: "assistant", content: j.content }];
    }
  } catch (e) {
    return { ok: false, error: String(e) };
  }
  const sources: SearchHit[] = [];
  for (const b of blocks) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const c of b.content as { type: string; url: string; title: string; page_age?: string }[]) if (c.type === "web_search_result") sources.push({ url: c.url, title: c.title, page_age: c.page_age });
    }
  }
  // Prefer text written after the last search (the final answer), then fall back to all text.
  const lastTool = blocks.map((b) => b.type).lastIndexOf("web_search_tool_result");
  const tail = blocks.slice(lastTool + 1).filter((b) => b.type === "text").map((b) => b.text).join("");
  const all = blocks.filter((b) => b.type === "text").map((b) => b.text).join("");
  const data = extractJSON<T>(tail) ?? extractJSON<T>(all);
  if (data === null) return { ok: false, error: `The model did not return structured data (${lastStop}; ${all.length} chars: ${all.slice(-300).replace(/\s+/g, " ")})` };
  return { ok: true, data, sources, model: MODEL() };
}

export function extractJSON<T>(text: string): T | null {
  // web-search answers wrap quoted facts in <cite index="…"> tags, whose quotes break JSON strings
  text = text.replace(/<cite\b[^>]*>/g, "").replace(/<\/cite>/g, "");
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/);
  const raw = fence ? fence[1] : text;
  const start = raw.search(/[\[{]/);
  if (start < 0) return null;
  const open = raw[start];
  const close = open === "[" ? "]" : "}";
  const end = raw.lastIndexOf(close);
  try {
    if (end > start) return JSON.parse(raw.slice(start, end + 1));
  } catch {}
  if (open !== "[") return null;
  // Salvage: keep every complete top-level object of a truncated or slightly malformed array.
  const items: unknown[] = [];
  let depth = 0, objStart = -1, inStr = false, esc = false;
  for (let k = start + 1; k < raw.length; k++) {
    const ch = raw[k];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") { if (depth === 0) objStart = k; depth++; }
    else if (ch === "}") { depth--; if (depth === 0 && objStart >= 0) { try { items.push(JSON.parse(raw.slice(objStart, k + 1))); } catch {} objStart = -1; } }
    else if (ch === "]" && depth === 0) break;
  }
  return items.length ? (items as T) : null;
}

const norm = (u: string) => {
  try {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, "")).toLowerCase();
  } catch {
    return u;
  }
};

/** Keep only items whose url (or a source url) appeared in the search results. */
export function grounded<T extends { url?: string }>(items: T[], sources: SearchHit[]): T[] {
  const set = new Set(sources.map((s) => norm(s.url)));
  const hosts = new Set(sources.map((s) => { try { return new URL(s.url).hostname.replace(/^www\./, ""); } catch { return ""; } }));
  return items.filter((it) => {
    if (!it.url) return false;
    if (set.has(norm(it.url))) return true;
    // allow deeper product pages on a host the search actually returned
    try {
      return hosts.has(new URL(it.url).hostname.replace(/^www\./, ""));
    } catch {
      return false;
    }
  });
}

/** og:image / twitter:image of a page — used for case photos and product images. */
const UA = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en;q=0.9" };
const BAD_IMG = /avatar|logo|icon|emoji|smilie|sprite|badge|banner|\/ads?\/|placeholder|default|favicon|pixel|spacer|gravatar|\/flags?\/|rating|button|thumb_?\d{2}\b|\b1x1\b/i;

/** Up to `max` photos from a page: og/twitter image, Reddit post media, then large content images. */
export async function pageImages(url: string, max = 6, ms = 5000): Promise<string[]> {
  const yt = youtubeId(url);
  if (yt) return [`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`];
  const out: string[] = [];
  const push = (u?: string | null) => {
    if (!u) return;
    try {
      const abs = new URL(u.replace(/&amp;/g, "&"), url).toString();
      if (!BAD_IMG.test(abs) && !out.includes(abs)) out.push(abs);
    } catch {}
  };
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    if (/reddit\.com\/r\//.test(url)) {
      const j = await fetch(url.replace(/\/?(\?.*)?$/, ".json"), { signal: ctl.signal, headers: UA }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const post = j?.[0]?.data?.children?.[0]?.data;
      if (post) {
        if (/\.(jpe?g|png|webp)$/i.test(post.url ?? "")) push(post.url);
        for (const it of Object.values(post.media_metadata ?? {}) as { s?: { u?: string } }[]) push(it.s?.u);
        push(post.preview?.images?.[0]?.source?.url);
      }
    }
    if (out.length < max) {
      const r = await fetch(url, { signal: ctl.signal, headers: UA, redirect: "follow" });
      if (r.ok) {
        const html = (await r.text()).slice(0, 400_000);
        const og = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i);
        push(og?.[1]);
        for (const im of html.matchAll(/<img[^>]+?(?:data-src|data-url|data-lazy-src|src)=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["'][^>]*>/gi)) {
          const tag = im[0];
          const w = Number(tag.match(/width=["']?(\d+)/i)?.[1] ?? 0);
          if (w && w < 300) continue;
          push(im[1]);
          if (out.length >= max) break;
        }
      }
    }
  } catch {}
  clearTimeout(t);
  return out.slice(0, max);
}

export async function ogImage(url: string, ms = 4500): Promise<string | null> {
  return (await pageImages(url, 1, ms))[0] ?? null;
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export async function enrichImages<T extends { url?: string; image?: string | null; images?: string[] }>(items: T[], limit = 10, perItem = 1): Promise<T[]> {
  return Promise.all(
    items.map(async (it, i) => {
      if (i >= limit || !it.url) return it;
      const imgs = await pageImages(it.url, perItem);
      const all = [...(it.image ? [it.image] : []), ...imgs.filter((x) => x !== it.image)];
      return { ...it, image: all[0] ?? null, images: all.slice(0, perItem) };
    }),
  );
}

export const vehicleLabel = (v: { year: number; make: string; model: string; trim?: string }) => `${v.year} ${v.make} ${v.model}${v.trim ? ` ${v.trim}` : ""}`;

