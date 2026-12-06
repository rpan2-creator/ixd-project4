/* What a specific exhaust looks like at the bumper, from its brand, name and specs. */
export type TipFinish = "polished" | "black" | "titanium" | "carbon" | "chrome";
export type ExhaustLook = { finish: TipFinish; shape: "round" | "akra" | "slash" | "oval" | "rolled"; count?: 2 | 4; dia?: number; protrude: number; inner?: TipFinish };

export function exhaustLook(name: string, brand = "", fallbackFinish?: string): ExhaustLook {
  const l = lookOf(name, brand, fallbackFinish);
  const n = `${brand} ${name}`.toLowerCase();
  return /slash|angle[- ]?cut/.test(n) ? { ...l, shape: "slash" } : l;
}

function lookOf(name: string, brand = "", fallbackFinish?: string): ExhaustLook {
  const n = `${brand} ${name}`.toLowerCase();
  const finish: TipFinish | undefined =
    /carbon/.test(n) && !/carbon[- ]?steel/.test(n) ? "carbon"
    : /burnt|blue|blued|titanium tip|ti tip/.test(n) ? "titanium"
    : /black|diamond|ceramic|matte|gloss black|satin black/.test(n) ? "black"
    : /chrome|wicrom|polish|silver|npp|mirror/.test(n) ? "chrome"
    : undefined;
  const mm = Number(n.match(/(\d{2,3})\s?mm/)?.[1] ?? 0);
  const inch = Number(n.match(/(\d(?:\.\d+)?)\s?(?:"|″|in(?:ch)?)\s?tips?/)?.[1] ?? 0);
  const dia = mm >= 70 && mm <= 140 ? mm / 1000 : inch >= 3 && inch <= 5.5 ? inch * 0.0254 : undefined;
  const count = /quad|4[- ]?tip|four[- ]tip/.test(n) ? 4 : /dual[- ]tip|twin[- ]tip|2[- ]tip/.test(n) ? 2 : undefined;
  // brand signatures
  if (/akrapovi/.test(n)) return { finish: finish === "black" ? "black" : finish ?? "carbon", inner: "titanium", shape: "akra", count, dia, protrude: 0.05 };
  if (/capristo/.test(n)) return { finish: finish ?? "carbon", inner: "chrome", shape: "akra", count, dia, protrude: 0.045 };
  if (/armytrix/.test(n)) return { finish: finish ?? (/titan/.test(n) ? "titanium" : "chrome"), shape: "rolled", count, dia, protrude: 0.045 };
  if (/\bfi exhaust|\bfi\b/.test(n)) return { finish: finish ?? "titanium", shape: "rolled", count, dia, protrude: 0.045 };
  if (/eisenmann/.test(n)) return { finish: finish ?? "chrome", shape: "oval", count, dia, protrude: 0.04 };
  if (/borla/.test(n)) return { finish: finish ?? "chrome", shape: "slash", count, dia, protrude: 0.045 };
  if (/corsa/.test(n)) return { finish: finish ?? (/black/.test(n) ? "black" : "chrome"), shape: "rolled", count, dia, protrude: 0.04 };
  if (/awe/.test(n)) return { finish: finish ?? "black", shape: "rolled", count, dia, protrude: 0.04 };
  if (/magnaflow/.test(n)) return { finish: finish ?? "chrome", shape: "round", count, dia, protrude: 0.04 };
  if (/milltek/.test(n)) return { finish: finish ?? "chrome", shape: "round", count, dia: dia ?? 0.115, protrude: 0.04 };
  if (/valvetronic/.test(n)) return { finish: finish ?? (/titan/.test(n) ? "titanium" : "chrome"), shape: "rolled", count, dia, protrude: 0.045 };
  if (/remus|supersprint|stone|ipe|meisterschaft|active autowerke|kooks|mbrp|top speed/.test(n)) return { finish: finish ?? (/titan/.test(n) ? "titanium" : "chrome"), shape: /slash|angle/.test(n) ? "slash" : "round", count, dia, protrude: 0.04 };
  const fb = (fallbackFinish === "stock" ? undefined : fallbackFinish) as TipFinish | undefined;
  return { finish: finish ?? fb ?? (/titan/.test(n) ? "titanium" : "chrome"), shape: /slash|angle/.test(n) ? "slash" : "round", count, dia, protrude: 0.04 };
}
