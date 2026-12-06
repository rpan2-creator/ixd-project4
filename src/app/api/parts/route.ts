import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/cache";

// GET /api/parts?cat=wheels&brand=&q=&vehicle=&limit=
export async function GET(req: Request) {
  const u = new URL(req.url);
  const db = serverSupabase();
  if (!db) return NextResponse.json({ items: [] });
  let q = db.from("parts").select("*").order("source", { ascending: true }).order("brand");
  const cat = u.searchParams.get("cat");
  const brand = u.searchParams.get("brand");
  const text = u.searchParams.get("q")?.replace(/[%,()]/g, "");
  const vehicle = u.searchParams.get("vehicle")?.replace(/[%,()]/g, "");
  if (cat) q = q.eq("category", cat);
  if (brand) q = q.ilike("brand", brand);
  if (text) q = q.or(`name.ilike.%${text}%,brand.ilike.%${text}%`);
  const lim = Math.min(400, Number(u.searchParams.get("limit")) || 100);
  const { data: raw, error } = await q.limit(vehicle ? 1000 : lim);
  const vk = vehicle?.toLowerCase();
  // fitment: bolt pattern + diameter range of the user's car (wheels), make / model (everything else)
  const bolt = u.searchParams.get("bolt")?.toLowerCase().replace(/\s/g, "").replace("×", "x");
  const [dmin, dmax] = (u.searchParams.get("dia") ?? "").split("-").map(Number);
  const make = vk?.split(" ")[0];
  type Row = { vehicle?: string | null; category: string; specs?: { sheet?: { specs?: { k: string; v: string }[]; fitment?: { note?: string } } } | null; name: string };
  const CAR_WORDS: [RegExp, string[]][] = [
    [/\bbmw\b|\bm[2-8]\b|\bf8[0-7]\b|\bg8[0-7]\b/i, ["bmw"]], [/\btesla\b|model [3sxy]\b/i, ["tesla"]], [/\bsubaru\b|\bwrx\b|\bsti\b(?! )|\bbrz\b/i, ["subaru"]],
    [/\btoyota\b|\bsupra\b|\bgr86\b|\btacoma\b|\btundra\b|\b4runner\b/i, ["toyota"]], [/\bhonda\b|\bcivic\b|\btype r\b/i, ["honda"]], [/\bnissan\b|\b[34]70z\b|\b350z\b|\bgt-?r\b/i, ["nissan"]],
    [/\bford\b|\bmustang\b|\bf-?150\b|\bbronco\b/i, ["ford"]], [/\bporsche\b|\b911\b|\bcayman\b/i, ["porsche"]], [/\baudi\b|\brs ?[3-7]\b/i, ["audi"]], [/\b(vw|volkswagen|golf|gti)\b/i, ["volkswagen"]],
    [/\bmercedes\b|\bamg\b/i, ["mercedes-benz", "mercedes"]], [/\bmazda\b|\bmiata\b|\bmx-?5\b/i, ["mazda"]], [/\bjeep\b|\bwrangler\b/i, ["jeep"]], [/\bcamaro\b|\bsilverado\b/i, ["chevrolet"]], [/\blexus\b/i, ["lexus"]], [/\bhyundai\b|\bkia\b/i, ["hyundai", "kia"]], [/\bmini\b(?! led)/i, ["mini"]],
  ];
  const carMake = (u.searchParams.get("make") ?? make ?? "").toLowerCase();
  const carModel = (u.searchParams.get("model") ?? "").toLowerCase();
  const offRoad = /light ?bar|\bpods?\b|fog pods|\btrucks?\b|off-?road/i;
  const otherCar = (text: string) => {
    const t = text.toLowerCase();
    if (carModel && t.includes(carModel)) return false;
    for (const [re, makes] of CAR_WORDS) if (re.test(t) && !makes.includes(carMake)) return true;
    return offRoad.test(t) && !/truck|jeep|wrangler|bronco|tacoma|f-?150|ram|silverado|4runner|tundra/.test(`${carMake} ${carModel}`);
  };
  const fit = (r: Row): "fits" | "check" | "no" => {
    if (r.vehicle) {
      const v = String(r.vehicle).toLowerCase().replace(/^(19|20)\d\d\s+/, "").trim();
      if (!vk) return "check";
      if (vk === v || (v.includes(" ") && vk.includes(v))) return "fits";
      // a make-only listing ("BMW") isn't proof it fits this exact model
      if (make && v === make) return "check";
      // a more specific variant of the user's model (e.g. "Civic Type R" for a "Civic"): show, but ask to check
      if (v.startsWith(vk + " ")) return "check";
      return "no";
    }
    // a generic listing that names another make / platform ("(BMW)", "(Subaru / Toyota)", "trucks") isn't for this car
    if (vk && otherCar(`${r.name} ${(r as { brand?: string }).brand ?? ""}`)) return "no";
    if (r.category !== "wheels" || !bolt) return "check";
    const text = [...(r.specs?.sheet?.specs ?? []).map((x) => `${x.k} ${x.v}`), r.specs?.sheet?.fitment?.note ?? "", r.name].join(" ").toLowerCase().replace(/×/g, "x").replace(/\s*x\s*/g, "x");
    const patterns = [...text.matchAll(/\b([4-8]x\d{2,3}(?:\.\d)?)\b/g)].map((m) => m[1]).filter((p) => !/^[4-8]x(1[0-2]|[5-9])$/.test(p));
    const sizes = [...text.matchAll(/\b(1[3-9]|2[0-4])(?=x\d{1,2}(?:\.\d)?\b|["″]|\s?in\b)/g)].map((m) => +m[1]);
    if (patterns.length && !patterns.some((p) => p === bolt || p.replace(".0", "") === bolt)) return "no";
    if (dmin && sizes.length && !sizes.some((d) => d >= dmin && d <= dmax)) return "no";
    return patterns.length ? "fits" : "check";
  };
  // exact fitment table: make + model + generation years (+ trims) — the source of truth when a part has rows there
  const cMake = u.searchParams.get("make")?.toLowerCase(), cModel = u.searchParams.get("model")?.toLowerCase();
  const cYear = Number(u.searchParams.get("year")) || 0, cTrim = (u.searchParams.get("trim") ?? "").toLowerCase();
  type Fm = { part_id: string; make: string; model: string; gen: string | null; year_from: number | null; year_to: number | null; trims: string[] | null; note: string | null };
  const ids = (raw ?? []).map((r) => r.id);
  const fm = new Map<string, Fm[]>();
  for (let i = 0; i < ids.length; i += 300) {
    const { data: rows } = await db.from("part_fitments").select("part_id,make,model,gen,year_from,year_to,trims,note").in("part_id", ids.slice(i, i + 300));
    for (const r of (rows ?? []) as Fm[]) fm.set(r.part_id, [...(fm.get(r.part_id) ?? []), r]);
  }
  const exact = (id: string): { fit: "fits" | "check" | "no"; note?: string | null; gen?: string | null } | null => {
    const rows = fm.get(id);
    if (!rows?.length || !cMake || !cModel) return null;
    const car = rows.filter((r) => r.make.toLowerCase() === cMake && r.model.toLowerCase() === cModel && (!cYear || ((r.year_from ?? 0) <= cYear && (r.year_to ?? 9999) >= cYear)));
    if (!car.length) return { fit: "no", gen: rows[0].gen };
    const t = car.find((r) => !r.trims?.length || !cTrim || r.trims.some((x) => cTrim.includes(x.toLowerCase()) || x.toLowerCase().includes(cTrim)));
    if (!t) return { fit: "no", note: `For ${car[0].trims!.join(", ")} only`, gen: car[0].gen };
    return { fit: "fits", note: t.note, gen: t.gen }; // notes are conditions shown with the part (e.g. coupe only), not doubts
  };
  const showAll = u.searchParams.get("all") === "1";
  const data = (raw ?? []).map((r) => { const e = exact(r.id); return e ? { ...r, fit: e.fit, fit_note: e.note ?? null, fit_gen: e.gen ?? null, universal: false } : { ...r, fit: fit(r as Row), universal: !r.vehicle }; }).filter((r) => showAll || !vk || r.fit !== "no").sort((a, b) => (a.fit === "fits" ? 0 : 1) - (b.fit === "fits" ? 0 : 1)).slice(0, lim);
  const hidden = (raw ?? []).length - data.length;
  const { count } = await db.from("parts").select("id", { count: "exact", head: true });
  return NextResponse.json({ items: data ?? [], total: count ?? 0, hidden: Math.max(0, hidden), error: error?.message });
}
