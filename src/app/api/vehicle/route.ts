import { NextResponse } from "next/server";

// Vehicle data — NHTSA vPIC (free, public, every US make/model). Cached for a day.
const V = "https://vpic.nhtsa.dot.gov/api/vehicles";
const opts = { next: { revalidate: 86400 } } as const;

export async function GET(req: Request) {
  const u = new URL(req.url);
  const make = u.searchParams.get("make");
  const year = u.searchParams.get("year");
  const vin = u.searchParams.get("vin");
  try {
    if (vin) {
      const j = await (await fetch(`${V}/DecodeVinValues/${encodeURIComponent(vin)}?format=json`, opts)).json();
      const x = j?.Results?.[0] ?? {};
      if (!x.Make) return NextResponse.json({ source: "NHTSA vPIC", error: x.ErrorText || "VIN not recognised" }, { status: 404 });
      return NextResponse.json({ source: "NHTSA vPIC", year: Number(x.ModelYear), make: x.Make, model: x.Model, trim: x.Trim || x.Series || "", body: x.BodyClass });
    }
    if (make && year) {
      const types = ["car", "mpv", "truck"];
      const all = await Promise.all(types.map((t) => fetch(`${V}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}/vehicletype/${t}?format=json`, opts).then((r) => r.json()).catch(() => ({ Results: [] }))));
      const models = Array.from(new Set<string>(all.flatMap((j) => (j?.Results ?? []).map((m: { Model_Name: string }) => m.Model_Name.trim())))).sort((a, b) => a.localeCompare(b));
      return NextResponse.json({ source: "NHTSA vPIC", models });
    }
  } catch (e) {
    return NextResponse.json({ source: "NHTSA vPIC", error: String(e) }, { status: 502 });
  }
  return NextResponse.json({ error: "Pass make & year, or vin" }, { status: 400 });
}
