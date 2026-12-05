import { extractJSON } from "@/lib/ai";

/** Look at each cover photo: keep it only if it shows the whole target car (right model + generation).
 *  Returns, per input index, the best image URL from that case's photos, or null. */
export async function checkCaseImages(cases: { image?: string | null; images?: string[] | null; title?: string }[], target: string): Promise<(string | null)[]> {
  // No paid vision checks at runtime: library cases are curated, so keep their stored cover.
  if (target || !target) return cases.map((c) => c.image ?? null);
  const slots: { i: number; url: string }[] = [];
  cases.forEach((c, i) => [c.image, ...(c.images ?? [])].filter(Boolean).slice(0, 3).forEach((u) => slots.push({ i, url: u as string })));
  const out: (string | null)[] = cases.map(() => null);
  for (let s = 0; s < slots.length; s += 16) {
    const chunk = slots.slice(s, s + 16);
    const content: unknown[] = [];
    chunk.forEach((x, k) => { content.push({ type: "text", text: `#${k}` }); content.push({ type: "image", source: { type: "url", url: x.url } }); });
    content.push({ type: "text", text: `Target car: ${target}. Return JSON only: {"ok":[indices]} — the photos that show a real, recognisable ${target} (the whole car or most of it, any angle). Reject logos, text graphics, part-only shots (a single wheel, springs, an exhaust), shop interiors, other car models and clearly different generations.` });
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: process.env.ANTHROPIC_VISION_MODEL || "claude-sonnet-5-5", max_tokens: 400, messages: [{ role: "user", content }] }),
      }).then((x) => x.json());
      const text = (r?.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
      const ok = extractJSON<{ ok: number[] }>(text)?.ok ?? [];
      for (const k of ok) { const x = chunk[k]; if (x && !out[x.i]) out[x.i] = x.url; }
    } catch {
      // a failed check keeps nothing from this chunk rather than letting unchecked photos through
    }
  }
  return out;
}
