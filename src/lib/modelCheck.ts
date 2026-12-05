import { cached } from "@/lib/cache";
import { extractJSON } from "@/lib/ai";

export type LibRow = { id: string; source_uid: string | null; title: string | null; year_from: number | null; year_to: number | null; faces: number | null };

export async function vision(system: string, content: unknown[]): Promise<string> {
  void system; void content;
  return ""; // no paid vision checks at runtime — library rows are curated by the team
}
export async function visionUnused(system: string, content: unknown[]): Promise<string> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_VISION_MODEL || process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5", max_tokens: 3000, system, messages: [{ role: "user", content }] }),
  }).then((x) => x.json());
  return (r?.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
}

/** Does the stored model really show this model year's generation, at usable quality? Cached per model + year. */
export async function checkRow(row: LibRow, make: string, model: string, year: number, gen?: string) {
  if (!row.source_uid) return null;
  const v = await cached(`model-ok2|${row.source_uid}|${year}`, "models", `${year} ${make} ${model}`, async () => {
    const meta = await fetch(`https://api.sketchfab.com/v3/models/${row.source_uid}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
    const imgs: { url: string; width: number }[] = meta?.thumbnails?.images ?? [];
    const url = [...imgs].sort((a, b) => Math.abs(a.width - 720) - Math.abs(b.width - 720))[0]?.url;
    if (!url) return null;
    const text = await vision(
      `You verify a 3D car model by LOOKING at its picture. Target: a stock ${year} ${make} ${model}${gen ? ` (generation ${gen})` : ""}. Return JSON only: {"match":true|false,"years":[firstModelYear,lastModelYear] of the generation actually shown,"quality":1-5,"why":"short"}. "match" is true only if the picture shows the same model in the generation sold in ${year} AND it is a complete, realistic, reasonably detailed stock car (quality >= 3). Police / race / toy / low-poly / broken models are not a match.`,
      [{ type: "text", text: `"${row.title ?? ""}" — ${row.faces ?? "?"} faces` }, { type: "image", source: { type: "url", url } }],
    );
    const o = extractJSON<{ match: boolean; years?: [number, number]; quality?: number; why?: string }>(text);
    return o && typeof o.match === "boolean" ? { payload: o } : null;
  }).catch(() => null);
  return v?.payload ?? null;
}
