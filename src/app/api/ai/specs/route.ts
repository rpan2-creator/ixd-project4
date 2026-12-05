import { guard } from "@/lib/guard";
import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { searchJSON, vehicleLabel } from "@/lib/ai";
import { SYS_SPECS } from "@/lib/ai-prompts";
import type { VehicleSpec } from "@/lib/vehicles";

export const maxDuration = 60;
type R = { bolt: string; center_bore_mm: number; oe_front: { dia: number; width: number; offset: number; tire: string }; oe_rear: { dia: number; width: number; offset: number; tire: string } | null; brake_note: string | null; source_url: string };

export async function POST(req: Request) {
  { const g = await guard(req, "ai/specs", 60); if (g) return g; }
  const { car } = await req.json();
  if (!car?.make) return NextResponse.json({ error: "car required" }, { status: 400 });
  const label = vehicleLabel({ ...car, trim: "" });
  try {
    const out = await cached(`specs|${label}`.toLowerCase(), "specs", label, async () => {
      const r = await searchJSON<R>({ system: SYS_SPECS, prompt: `Vehicle: ${label}${car.trim ? ` (${car.trim})` : ""}.`, maxUses: 3 });
      if (!r.ok) throw r;
      const d = r.data;
      if (!d?.bolt || !d.oe_front?.dia) return null;
      const f = d.oe_front;
      const spec: VehicleSpec = {
        id: `web-${label}`.toLowerCase().replace(/\s+/g, "-"), make: car.make, model: car.model, gen: String(car.year), years: [car.year, car.year], body: "sedan",
        bolt: d.bolt.replace(/\s/g, "").replace("X", "x"), centerBore: Number(d.center_bore_mm),
        oe: f, oeRear: d.oe_rear ?? undefined,
        diaRange: [f.dia - 1, f.dia + 2], widthRange: [f.width - 0.5, f.width + 1.5], offsetRange: [f.offset - 12, f.offset + 5],
        trims: [{ name: car.trim || "Base", minWheelDia: f.dia - 1, brake: d.brake_note ?? "Standard" }], match: [String(car.model).toLowerCase()],
      };
      return { payload: { spec, source: d.source_url }, sources: r.sources, model: r.model };
    });
    return NextResponse.json(out?.payload ?? { spec: null });
  } catch (e) {
    const err = e as { error?: string; needsKey?: boolean };
    return NextResponse.json({ spec: null, error: err.error ?? String(e), needsKey: err.needsKey });
  }
}
