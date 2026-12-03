import { NextResponse } from "next/server";
import { matchSpec, type VehicleSpec } from "@/lib/vehicles";

// Fitment specs. Order: curated reference → Wheel-Size API (WHEEL_SIZE_API_KEY) → ANKUSI free API.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make") ?? "";
  const model = u.searchParams.get("model") ?? "";
  const year = Number(u.searchParams.get("year"));
  const curated = matchSpec(make, model, year);
  if (curated) return NextResponse.json({ source: "curated", spec: curated });

  const key = process.env.WHEEL_SIZE_API_KEY;
  if (key) {
    try {
      const r = await fetch(`https://api.wheel-size.com/v2/search/by_model/?make=${encodeURIComponent(make.toLowerCase())}&model=${encodeURIComponent(model.toLowerCase())}&year=${year}&region=usdm&user_key=${key}`, { next: { revalidate: 86400 } });
      const j = await r.json();
      const d = j?.data?.[0];
      const front = d?.wheels?.find((w: { is_stock?: boolean }) => w.is_stock)?.front ?? d?.wheels?.[0]?.front;
      if (d?.technical?.bolt_pattern && front) {
        const dia = Number(front.rim_diameter), width = Number(front.rim_width), offset = Number(front.rim_offset);
        const spec: VehicleSpec = {
          id: `ws-${make}-${model}-${year}`.toLowerCase().replace(/\s+/g, "-"), make, model, gen: d.generation?.name ?? String(year), years: [year, year], body: "sedan",
          bolt: d.technical.bolt_pattern, centerBore: Number(d.technical.centre_bore),
          oe: { dia, width, offset, tire: front.tire_full ?? front.tire ?? "" },
          diaRange: [dia - 1, dia + 2], widthRange: [width - 0.5, width + 1.5], offsetRange: [offset - 12, offset + 5],
          trims: [{ name: d.trim ?? "Base", minWheelDia: dia - 1, brake: "Standard" }], match: [model.toLowerCase()],
        };
        return NextResponse.json({ source: "Wheel-Size API", spec });
      }
    } catch {}
  }
  try {
    const r = await fetch("https://ankusiwheels.com/wp-json/ankusi/v1/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "lookup_wheel_fitment", arguments: { make, model, year, limit: 1 } } }),
      next: { revalidate: 86400 },
    });
    const text = await r.text();
    const bolt = text.match(/(\d)\s?x\s?(\d{3}(?:\.\d)?)/i);
    const cb = text.match(/(?:center|centre)[ _-]?bore[^0-9]{0,20}(\d{2,3}(?:\.\d)?)/i);
    const size = text.match(/(\d{2})(?:\.\d)?\s?x\s?(\d{1,2}(?:\.\d)?)[^0-9]{0,12}(?:ET|offset)[^0-9-]{0,6}(-?\d{1,3})/i);
    if (bolt && cb) {
      const dia = size ? Number(size[1]) : 18, width = size ? Number(size[2]) : 8, offset = size ? Number(size[3]) : 40;
      const spec: VehicleSpec = {
        id: `ak-${make}-${model}-${year}`.toLowerCase().replace(/\s+/g, "-"), make, model, gen: String(year), years: [year, year], body: "sedan",
        bolt: `${bolt[1]}x${bolt[2]}`, centerBore: Number(cb[1]), oe: { dia, width, offset, tire: "" },
        diaRange: [dia - 1, dia + 2], widthRange: [width - 0.5, width + 1.5], offsetRange: [offset - 12, offset + 5],
        trims: [{ name: "Base", minWheelDia: dia - 1, brake: "Standard" }], match: [model.toLowerCase()],
      };
      return NextResponse.json({ source: "ANKUSI (free)", spec });
    }
  } catch {}
  return NextResponse.json({ source: "none", spec: null });
}
