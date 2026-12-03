import { NextResponse } from "next/server";
import { VEHICLES } from "@/lib/data";

// Vehicle data API slot (PRD §5.3). Uses NHTSA vPIC (free, no key) for make/model completion,
// falls back to the curated dataset. Swap for a commercial Trim-level API via VEHICLE_API_URL later.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make");
  const year = u.searchParams.get("year");
  const vin = u.searchParams.get("vin");
  try {
    if (vin) {
      const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?format=json`, { next: { revalidate: 86400 } });
      const j = await r.json();
      const x = j?.Results?.[0] ?? {};
      return NextResponse.json({ source: "NHTSA vPIC", year: x.ModelYear, make: x.Make, model: x.Model, trim: x.Trim });
    }
    if (make && year) {
      const r = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}/vehicletype/car?format=json`, { next: { revalidate: 86400 } });
      const j = await r.json();
      const models: string[] = Array.from(new Set<string>((j?.Results ?? []).map((m: { Model_Name: string }) => m.Model_Name))).sort();
      return NextResponse.json({ source: "NHTSA vPIC", models });
    }
  } catch {
    /* fall through */
  }
  return NextResponse.json({ source: "curated-demo", vehicles: VEHICLES.map(({ id, make, model, gen, years, trims }) => ({ id, make, model, gen, years, trims })) });
}
