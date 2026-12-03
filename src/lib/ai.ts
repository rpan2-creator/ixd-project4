// Server-only helpers: Claude API with the web_search server tool.
// Everything returned to the UI is checked against the URLs the search actually returned,
// so the model can summarise sources but cannot invent links.

export type SearchHit = { url: string; title: string; page_age?: string };
export type AiResult<T> = { ok: true; data: T; sources: SearchHit[]; model: string } | { ok: false; error: string; needsKey?: boolean };

const MODEL = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export function hasKey() {
  return !!process.env.ANTHROPIC_API_KEY;
}

type Block = { type: string; text?: string; content?: unknown };

export async function searchJSON<T>(opts: { system: string; prompt: string; maxUses?: number; city?: string; region?: string; allowed?: string[] }): Promise<AiResult<T>> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, error: "ANTHROPIC_API_KEY is not set", needsKey: true };
  const tool: Record<string, unknown> = { type: "web_search_20250305", name: "web_search", max_uses: opts.maxUses ?? 4 };
  if (opts.city || opts.region) tool.user_location = { type: "approximate", city: opts.city, region: opts.region, country: "US", timezone: "America/New_York" };
  if (opts.allowed?.length) tool.allowed_domains = opts.allowed;
  let messages: { role: string; content: unknown }[] = [{ role: "user", content: opts.prompt }];
  const blocks: Block[] = [];
  try {
    // follow pause_turn up to 3 times
    for (let i = 0; i < 3; i++) {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL(), max_tokens: 8000, system: opts.system, messages, tools: [tool] }),
      });
      const j = await r.json();
      if (!r.ok) return { ok: false, error: j?.error?.message ?? `Claude API error ${r.status}` };
      blocks.push(...(j.content ?? []));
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
  if (data === null) return { ok: false, error: "The model did not return structured data" };
  return { ok: true, data, sources, model: MODEL() };
}

export function extractJSON<T>(text: string): T | null {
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
export async function ogImage(url: string, ms = 4500): Promise<string | null> {
  const yt = youtubeId(url);
  if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(url, { signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", accept: "text/html,application/xhtml+xml", "accept-language": "en-US,en;q=0.9" }, redirect: "follow" });
    clearTimeout(t);
    if (!r.ok) return null;
    const html = (await r.text()).slice(0, 200_000);
    const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::src)?["'][^>]*content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    if (m && !/logo|default|placeholder|favicon/i.test(m[1])) return new URL(m[1].replace(/&amp;/g, "&"), url).toString();
    // Fall back to the first content photo (forum attachments, article images).
    for (const im of html.matchAll(/<img[^>]+(?:data-src|data-url|src)=["']([^"']+\.(?:jpe?g|png|webp)(?:\?[^"']*)?)["'][^>]*>/gi)) {
      const src = im[1].replace(/&amp;/g, "&");
      if (/avatar|logo|icon|emoji|smilie|sprite|badge|banner|\/ads?\//i.test(src)) continue;
      return new URL(src, url).toString();
    }
    return m ? new URL(m[1].replace(/&amp;/g, "&"), url).toString() : null;
  } catch {
    return null;
  }
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export async function enrichImages<T extends { url?: string; image?: string | null }>(items: T[], limit = 10): Promise<T[]> {
  return Promise.all(items.map(async (it, i) => (i < limit && !it.image && it.url ? { ...it, image: await ogImage(it.url) } : it)));
}

export const vehicleLabel = (v: { year: number; make: string; model: string; trim?: string }) => `${v.year} ${v.make} ${v.model}${v.trim ? ` ${v.trim}` : ""}`;
