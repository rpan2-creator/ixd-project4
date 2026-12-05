import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";

// Free shop finder: OpenStreetMap (Nominatim geocoding + Overpass). No paid API, real businesses.
export const maxDuration = 30;
const UA = "OFFSET car-mod planner (ixd-project4.vercel.app)";

export type NearShop = { id: string; name: string; lat: number; lon: number; dist: number; address: string | null; phone: string | null; website: string | null; hours: string | null; kind: string; does: string[]; score: number };

const SERVICE_RX: Record<string, RegExp> = {
  wheels: /tire|tyre|wheel|rim|align/i,
  tires: /tire|tyre|align/i,
  height: /suspension|align|performance|motorsport|tuning|racing|speed/i,
  aero: /body|collision|motorsport|performance|tuning|custom|kit/i,
  paint: /wrap|ppf|paint|body|collision|detail|film|protect/i,
  tint: /tint|film|wrap|glass|ppf/i,
  exhaust: /exhaust|muffler|performance|motorsport|tuning|speed/i,
  brakes: /brake|performance|motorsport|euro|auto|repair|service/i,
  engine: /tun(e|ing)|dyno|performance|motorsport|racing|speed/i,
  lighting: /light|tint|custom|audio|electric/i,
  interior: /upholster|interior|trim|leather|custom/i,
};
const LABEL: Record<string, string> = { wheels: "Wheels & tires", tires: "Tires & alignment", height: "Suspension", aero: "Body / aero", paint: "Wrap / PPF / paint", tint: "Window tint", exhaust: "Exhaust", brakes: "Brakes", engine: "Tuning", lighting: "Lighting", interior: "Upholstery" };
const CHAIN = /jiffy|valvoline|walmart|costco|sam'?s club|autozone|o'?reilly|advance auto|napa|pep boys|firestone|goodyear|meineke|midas|monro|take 5|grease monkey|sears|safelite|caliber|maaco|discount tire|big o|les schwab|ntb|mavis|tire kingdom|car-?x|express oil|precision tune/i;

function km(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

async function geocode(q: string): Promise<[number, number, string] | null> {
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us,ca&q=${encodeURIComponent(q)}`, { headers: { "user-agent": UA, "accept-language": "en" } });
  const j = (await r.json()) as { lat: string; lon: string; display_name: string }[];
  return j[0] ? [Number(j[0].lat), Number(j[0].lon), j[0].display_name] : null;
}

async function overpass(lat: number, lon: number, radius: number) {
  const q = `[out:json][timeout:25];(nwr["shop"~"^(car_repair|tyres|car_parts|auto_body|car_tuning)$"](around:${radius},${lat},${lon});nwr["craft"~"^(car_repair|upholsterer|car_painter)$"](around:${radius},${lat},${lon}););out center tags 400;`;
  for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"]) {
    try {
      const r = await fetch(host, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": UA }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return ((await r.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] }).elements;
    } catch { /* next mirror */ }
  }
  throw new Error("Map data is busy right now — try again in a minute.");
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const near = (u.searchParams.get("near") ?? "").trim();
  const cats = (u.searchParams.get("cats") ?? "").split(",").filter((c) => c in SERVICE_RX);
  const make = (u.searchParams.get("make") ?? "").toLowerCase();
  if (!near) return NextResponse.json({ error: "Add a city or ZIP" }, { status: 400 });
  try {
    const out = await cached(`osm-shops|${near.toLowerCase()}`, "shops", null, async () => {
      const g = await geocode(near);
      if (!g) throw new Error(`Couldn't find “${near}” — try “City, State” or a ZIP code.`);
      let els = await overpass(g[0], g[1], 25000);
      if (els.length < 6) els = await overpass(g[0], g[1], 60000);
      return { payload: { center: [g[0], g[1]] as [number, number], place: g[2], els } };
    });
    if (!out) throw new Error("No data");
    const { center, place, els } = out.payload;
    const seen = new Set<string>();
    const shops: NearShop[] = [];
    for (const e of els) {
      const t = e.tags ?? {};
      const name = t.name || t.brand;
      if (!name) continue;
      const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
      if (lat == null || lon == null) continue;
      const k = name.toLowerCase().replace(/\W/g, "");
      if (seen.has(k)) continue;
      seen.add(k);
      const hay = `${name} ${t.shop ?? ""} ${t.craft ?? ""} ${t.description ?? ""} ${t["service:vehicle:tyres"] ? "tire" : ""} ${t["service:vehicle:body_repair"] ? "body" : ""} ${t["service:vehicle:exhaust"] ? "exhaust" : ""} ${t["service:vehicle:suspension"] ? "suspension" : ""} ${t["service:vehicle:glass"] ? "glass" : ""} ${t.shop === "tyres" ? "tire wheel" : ""} ${t.craft === "upholsterer" ? "upholster interior" : ""} ${t.craft === "car_painter" || t.shop === "auto_body" ? "paint body" : ""} ${t.shop === "car_tuning" ? "tuning performance" : ""}`;
      const does = (cats.length ? cats : Object.keys(SERVICE_RX)).filter((c) => SERVICE_RX[c].test(hay));
      const website = t.website || t["contact:website"] || null;
      const dist = km(center, [lat, lon]) * 0.621;
      const chain = CHAIN.test(name);
      const brandHit = make && hay.toLowerCase().includes(make) ? 3 : 0;
      const euro = /euro|german|bmw|porsche|audi|mercedes|vw/i.test(name) && /bmw|porsche|audi|mercedes|volkswagen/.test(make) ? 2 : 0;
      const score = does.length * 3 + brandHit + euro + (website ? 2 : 0) + (t.opening_hours ? 1 : 0) + (t.phone || t["contact:phone"] ? 1 : 0) - (chain ? 4 : 0) - dist / 6 - (t.shop === "car_parts" ? 3 : 0);
      const addr = [t["addr:housenumber"] && t["addr:street"] ? `${t["addr:housenumber"]} ${t["addr:street"]}` : t["addr:street"], t["addr:city"], t["addr:state"]].filter(Boolean).join(", ") || null;
      const kind = t.shop === "tyres" ? "Tire & wheel shop" : t.shop === "car_parts" ? "Parts store" : t.shop === "auto_body" || t.craft === "car_painter" ? "Body & paint" : t.craft === "upholsterer" ? "Upholstery" : t.shop === "car_tuning" ? "Tuning shop" : chain ? "Chain service center" : "Independent repair shop";
      shops.push({ id: `${e.type}${e.id}`, name, lat, lon, dist: Math.round(dist * 10) / 10, address: addr, phone: t.phone || t["contact:phone"] || null, website, hours: t.opening_hours || null, kind, does: does.map((d) => LABEL[d]), score });
    }
    shops.sort((a, b) => b.score - a.score);
    return NextResponse.json({ center, place, shops: shops.slice(0, 14), total: shops.length, source: "OpenStreetMap contributors" });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
