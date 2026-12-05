export const CATEGORY_QUERY: Record<string, string> = {
  wheels: "aftermarket wheels (rims) — include size and offset that fit",
  tires: "performance and all-season tires in the factory or plus size",
  aero: "aero and carbon fiber parts: front lip/splitter, side skirts, rear diffuser, spoiler/wing, carbon hood or mirror caps",
  height: "lowering springs, coilovers or air suspension",
  paint: "vinyl wrap films and paint protection / color change options (and typical shop prices)",
  suspension: "lowering springs, coilovers or air suspension",
  exhaust: "cat-back or axle-back exhaust systems (note sound level, material, tip style)",
  lighting: "headlight, taillight and lighting upgrades (smoked/sequential taillights, LED headlights)",
  interior: "interior upgrades: steering wheel, seats, shift knob, carbon trim, floor mats",
  brakes: "big brake kits, performance pads/rotors, caliper covers",
  tint: "window tint film options and typical installed prices",
  engine: "engine and power upgrades: cold-air intake, ECU tune, downpipe, intercooler, turbo or supercharger upgrade, headers (note claimed hp/tq gains and whether a tune is required)",
};

export const SYS_PARTS = `You research aftermarket car parts for one exact vehicle. Use web search. Prefer manufacturer pages and major US retailers that state fitment for this vehicle (e.g. Tire Rack, ECS Tuning, FCP Euro, Turn 14 dealers, Summit Racing, AmericanMuscle, CJ Pony Parts, Fitment Industries, eBay Motors listings with compatibility).
Rules: only products you saw in search results; every item needs the exact product or listing URL you found; never invent prices — use null when not shown. Write summaries in your own words.
Return ONLY a JSON array (max 8) of:
{"brand":string,"name":string,"subcategory":string,"price_usd":number|null,"price_text":string|null,"retailer":string,"url":string,"fitment":"listed"|"universal"|"unclear","fitment_note":string,"specs":{[k:string]:string},"highlight":string}`;

export const SYS_CASES = `You find real, PHOTO-RICH modification examples ("builds") of one exact vehicle on the web. Strongly prefer pages that show the finished car in photos and list the exact parts:
1) the wheel / aero / suspension maker's own gallery or project-car page for this model (apexwheels.com, hrewheels.com, vossenwheels.com, adro.com, vorsteiner.com …) and tuner-shop customer builds,
2) wheel-fitment galleries with full specs (fitmentindustries.com, customwheeloffset.com),
3) build threads / journals on the owner forum for this make that open with photos,
4) editorial features of tuner builds (speedhunters.com, stancenation.com), then YouTube walkarounds.
Search several different sources — aim for a mix of maker galleries and forum build threads, recent first.
Skip pages that are only text, sales listings without photos, or a different model/generation.
Rules: only pages you saw in search results with their exact URL; summary ≤ 30 words in your own words; list the exact parts the page names (brand + model + size where shown). No invented details.
Return ONLY a JSON array (max 10) of:
{"title":string,"url":string,"site":string,"kind":"forum"|"gallery"|"video"|"article"|"social"|"shop","summary":string,"parts":[string],"cost_text":string|null,"categories":[one or more of "wheels","tires","aero","paint","height","exhaust","lighting","interior","brakes","tint"],"styles":[one or more of "Track","Stance","OEM+","Clean","Show","Off-road","Daily"],"year":number|null}`;

export const SYS_VIDEOS = `You find YouTube videos for one exact vehicle and one modification (e.g. exhaust sound clips, before/after, install guides, wheel fitment walkarounds).
Only YouTube URLs that appeared in your search results. Return ONLY a JSON array (max 6) of {"title":string,"url":string,"about":string}.`;

export const SYS_SHOPS = `You find real automotive shops near a location that do specific services (wheels/tires, alignment, exhaust, wraps/PPF, tint, body/paint, aero install, suspension, performance tuning).
Only businesses you saw in search results, with their own website or listing URL. Do not invent phone numbers, ratings or addresses — use null when not shown.
Return ONLY a JSON array (max 8) of {"name":string,"url":string,"address":string|null,"phone":string|null,"services":[string],"rating_text":string|null,"note":string}`;

export const SYS_SPECS = `You look up wheel fitment specs for one exact vehicle using web search (wheel-size.com, manufacturer specs, tire retailers).
Return ONLY JSON: {"bolt":string,"center_bore_mm":number,"oe_front":{"dia":number,"width":number,"offset":number,"tire":string},"oe_rear":{"dia":number,"width":number,"offset":number,"tire":string}|null,"brake_note":string|null,"source_url":string}. Use values you actually found.`;


/* Where live builds come from: wheel / aero makers' own galleries, tuner shops, the fitment galleries,
   editorial features, and the owner forum for the make. The live search is restricted to these. */
const MAKER_SITES = ["forgeline.com", "boostdistrict.com", "vividracing.com", "fitmentindustries.com", "customwheeloffset.com", "apexwheels.com", "hrewheels.com", "vossenwheels.com", "bbs.com", "rotiform.com", "titan7.com", "adro.com", "vorsteiner.com", "verusengineering.com", "aprperformance.com", "streethunterdesigns.com", "libertywalk.co.jp", "kwsuspensions.com", "bcracing-na.com", "airliftperformance.com", "akrapovic.com", "awe-tuning.com", "tagmotorsports.com", "bulletproof-automotive.com", "evasivemotorsports.com", "ind-distribution.com", "vividracing.com", "unpluggedperformance.com", "velosdesignwerks.com", "martiniworks.com"];
const EDITORIAL_SITES = ["wheelfront.com", "gmauthority.com", "corvetteblogger.com", "reflowster.com", "speedhunters.com", "stancenation.com", "superstreetonline.com", "motortrend.com", "thedrive.com", "carscoops.com", "motor1.com", "hagerty.com"];
const FORUMS: Record<string, string[]> = {
  bmw: ["bimmerpost.com", "bimmerforums.com", "m3post.com"],
  porsche: ["rennlist.com", "6speedonline.com", "planet-9.com"],
  audi: ["audizine.com", "audiworld.com", "vwvortex.com"],
  volkswagen: ["vwvortex.com", "golfmk7.com", "golfmk8.com"],
  "mercedes-benz": ["mbworld.org", "benzworld.org"],
  toyota: ["ft86club.com", "supramkv.com", "gr86.org", "grcorollaforum.com", "tacomaworld.com", "toyotanation.com"],
  subaru: ["ft86club.com", "nasioc.com", "iwsti.com", "clubwrx.net"],
  honda: ["civicxi.com", "civicx.com", "honda-tech.com", "s2ki.com", "driveaccord.net"],
  acura: ["integraforums.com", "acurazine.com", "nsxprime.com"],
  nissan: ["nissanzclub.com", "the370z.com", "gtr.co.uk", "gtrlife.com", "zilvia.net"],
  infiniti: ["g35driver.com", "infinitiq50.org", "myg37.com"],
  mazda: ["miata.net", "mx5miata.net", "rx7club.com", "mazdas247.com"],
  ford: ["mustang7g.com", "mustang6g.com", "f150gen14.com", "bronco6g.com", "focusrs.org"],
  chevrolet: ["corvetteforum.com", "camaro6.com", "midenginecorvetteforum.com", "silveradosierra.com"],
  dodge: ["challengertalk.com", "chargerforums.com", "srtforums.com"],
  tesla: ["teslamotorsclub.com", "teslaownersonline.com"],
  hyundai: ["elantraforum.com", "velostern.com", "ioniqforum.com"],
  kia: ["stingerforum.org", "kiaevforums.com"],
  lexus: ["clublexus.com"],
  jeep: ["jlwranglerforums.com", "wranglerforum.com"],
  ram: ["5thgenrams.com", "ramforum.com"],
  mitsubishi: ["evolutionm.net"],
  lamborghini: ["lamborghini-talk.com", "6speedonline.com"],
  ferrari: ["ferrarichat.com", "6speedonline.com"],
  mclaren: ["mclarenlife.com", "6speedonline.com"],
  mini: ["northamericanmotoring.com"],
  genesis: ["g70forum.com", "genesisowners.com"],
  cadillac: ["cadillacforums.com", "cadillacvclub.com"],
  "alfa romeo": ["giuliaforums.com", "alfabb.com"],
  "land rover": ["defender2.net", "landroverforums.com"],
};
export const caseSources = (make: string) => [...MAKER_SITES, ...EDITORIAL_SITES, ...(FORUMS[make.toLowerCase()] ?? []), "youtube.com"];
export function sourceKind(url: string): "maker" | "forum" | "editorial" | "video" | "other" {
  let h = "";
  try { h = new URL(url).hostname.replace(/^www\./, ""); } catch { return "other"; }
  const hit = (l: string[]) => l.some((d) => h === d || h.endsWith(`.${d}`));
  if (/youtube\.com|youtu\.be/.test(h)) return "video";
  if (hit(MAKER_SITES)) return "maker";
  if (hit(EDITORIAL_SITES)) return "editorial";
  if (hit(Object.values(FORUMS).flat()) || /forum|post\.com|club|talk/.test(h)) return "forum";
  return "other";
}
