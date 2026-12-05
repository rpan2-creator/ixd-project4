import { aiBudget, BUDGET_MSG } from "@/lib/ai";
import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { AERO_PRODUCTS, CALIPERS, EXHAUSTS, EXHAUST_TIPS, HEIGHTS, TAILS, TINTS, WHEELS } from "@/lib/catalog";
import { extractJSON } from "@/lib/ai";

export const maxDuration = 60;

// POST { case: {title, summary, parts[], url}, car: {make, model, year} }
// → { delta: Partial<BuildConfig>, matched: [{part, as}], unmatched: [string] }
export async function POST(req: Request) {
  if (!(await aiBudget())) return NextResponse.json({ error: BUDGET_MSG }, { status: 429 });
  { const g = await guard(req, "ai/apply", 60); if (g) return g; }
  const { case: c, car } = await req.json();
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ needsKey: true });
  const catalog = {
    wheels: WHEELS.map((w) => `${w.id}: ${w.brand} ${w.model} (${w.design}, ${w.sizes.join("/")}in, finishes ${w.finishes.map((f) => f.id).join("|")})`),
    aero: AERO_PRODUCTS.map((p) => `${p.id}: ${p.brand} ${p.name} [slot ${p.slot}${p.wing ? `, wing ${p.wing}` : ""}]`),
    height: HEIGHTS.map((h) => `${h.id}: ${h.name}`),
    tint: TINTS.map((t) => `${t.id}: ${t.name}`),
    exhaust: EXHAUSTS.map((e) => `${e.id}: ${e.name}`),
    tips: EXHAUST_TIPS.map((e) => `${e.id}: ${e.name}`),
    calipers: CALIPERS.map((e) => `${e.id}: ${e.name}`),
    tails: TAILS.map((e) => `${e.id}: ${e.name}`),
  };
  const system = `You map a real car build onto a 3D configurator catalog. Use ONLY ids from the catalog. If the build's exact wheel isn't in the catalog, pick the closest design from the same brand or the closest look, and say so in "as". Never invent parts that the build doesn't mention.
Return ONLY JSON:
{"wheel":{"id":string,"dia":number,"finish":string}|null,
 "paint":{"hex":"#rrggbb","name":string,"finish":"gloss"|"metallic"|"satin"|"matte"}|null,
 "aero":{"lip":string|null,"skirts":string|null,"diffuser":string|null,"wing":string|null},
 "height":string|null,"tint":string|null,"exhaust":string|null,"tips":string|null,"caliper":string|null,"tails":string|null,
 "matched":[{"part":string,"as":string}],"unmatched":[string]}
Use null for anything the build doesn't change.`;
  const prompt = `Target car: ${car?.year ?? ""} ${car?.make ?? ""} ${car?.model ?? ""}
Build: ${c?.title}
Summary: ${c?.summary ?? ""}
Parts listed: ${(c?.parts ?? []).join("; ")}
Catalog:
${Object.entries(catalog).map(([k, v]) => `## ${k}\n${v.join("\n")}`).join("\n")}`;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_FAST_MODEL || "claude-haiku-5-5", max_tokens: 4000, system, messages: [{ role: "user", content: prompt }] }),
  });
  const j = await r.json();
  if (!r.ok) return NextResponse.json({ error: j?.error?.message ?? "AI error" }, { status: 502 });
  const text = (j.content as { type: string; text?: string }[]).filter((b) => b.type === "text").map((b) => b.text).join("");
  const out = extractJSON<Record<string, unknown>>(text);
  if (!out) return NextResponse.json({ error: "Could not read the build" }, { status: 502 });
  return NextResponse.json(out);
}
