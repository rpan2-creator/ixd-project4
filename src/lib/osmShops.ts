
// Free shop finder: OpenStreetMap (Nominatim geocoding + Overpass). No paid API, real businesses.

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
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us,ca&q=${encodeURIComponent(q)}`);
    const j = (await r.json()) as { lat: string; lon: string; display_name: string }[];
    if (j[0]) return [Number(j[0].lat), Number(j[0].lon), j[0].display_name];
  } catch { /* fall back to Photon */ }
  try {
    const r = await fetch(`https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(q)}`);
    const j = (await r.json()) as { features: { geometry: { coordinates: [number, number] }; properties: { name?: string; state?: string } }[] };
    const f = j.features?.[0];
    if (f) return [f.geometry.coordinates[1], f.geometry.coordinates[0], [f.properties.name, f.properties.state].filter(Boolean).join(", ")];
  } catch { /* none */ }
  return null;
}

async function overpass(lat: number, lon: number, radius: number) {
  const q = `[out:json][timeout:25];(nwr["shop"~"^(car_repair|tyres|car_parts|auto_body|car_tuning)$"](around:${radius},${lat},${lon});nwr["craft"~"^(car_repair|upholsterer|car_painter)$"](around:${radius},${lat},${lon}););out center tags 220;`;
  for (const host of ["https://overpass.kumi.systems/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]) {
    try {
      const r = await fetch(host, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "content-type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return ((await r.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] }).elements;
    } catch { /* next mirror */ }
  }
  throw new Error("Map data is busy right now — try again in a minute.");
}

const memo = new Map<string, { center: [number, number]; place: string; els: Awaited<ReturnType<typeof overpass>> }>();

/** Runs in the browser: OSM's public endpoints allow CORS and rate-limit per visitor, not per server. */
export async function findShops(near: string, cats: string[], make: string): Promise<{ center: [number, number]; place: string; shops: NearShop[]; total: number }> {
  cats = cats.filter((c) => c in SERVICE_RX);
  make = make.toLowerCase();
  const key = near.toLowerCase().trim();
  let hit = memo.get(key);
  if (!hit && typeof localStorage !== "undefined") {
    try { const c = JSON.parse(localStorage.getItem("osm-shops|" + key) ?? "null"); if (c && Date.now() - c.at < 7 * 864e5) hit = c.v; } catch { /* ignore */ }
  }
  if (!hit) {
    const g = await geocode(near);
    if (!g) throw new Error(`Couldn't find “${near}” — try “City, State” or a ZIP code.`);
    let els = await overpass(g[0], g[1], 16000);
    if (els.length < 8) els = await overpass(g[0], g[1], 50000);
    hit = { center: [g[0], g[1]], place: g[2], els };
    memo.set(key, hit);
    try { localStorage.setItem("osm-shops|" + key, JSON.stringify({ at: Date.now(), v: hit })); } catch { /* quota */ }
  }
  const { center, place, els } = hit;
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
    return { center, place, shops: shops.slice(0, 14), total: shops.length };
}
