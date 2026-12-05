"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Bookmark, BookmarkCheck, Box, Check, ExternalLink, Loader2, Search, Sparkles, X } from "lucide-react";
import { applyMapping, type ApplyResult } from "@/lib/applyCase";
import { STOCK, lineItems, totals, usd } from "@/lib/build";
import { useSpec } from "@/lib/store";
import { CATEGORIES } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { proxied } from "@/lib/img";
import { sourceKind } from "@/lib/ai-prompts";

export type CaseItem = {
  id?: string;
  url: string;
  title: string;
  site?: string;
  kind?: string;
  summary?: string;
  parts?: string[];
  cost_text?: string | null;
  image?: string | null;
  images?: string[];
  video_id?: string | null;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  categories?: string[];
  styles?: string[];
  vehicle?: string | null;
  /** precomputed mapping onto our 3D catalog (curated builds) — applies instantly, no AI call */
  config?: ApplyResult | null;
  source?: string | null;
};

export const caseCost = (c: CaseItem) => {
  const m = c.cost_text?.replace(/,/g, "").match(/\$?\s?(\d{3,6})(?:\s?k)?/i);
  if (!m) return null;
  const n = +m[1];
  return /\dk/i.test(c.cost_text ?? "") && n < 1000 ? n * 1000 : n;
};

const hostOf = (u: string) => { try { return new URL(u).hostname; } catch { return ""; } };

export function CaseCard({ c, i = 0, onOpen }: { c: CaseItem; i?: number; onOpen: (c: CaseItem) => void }) {
  const saved = useStore((s) => s.cases.some((x) => x.url === c.url));
  const [bad, setBad] = useState(false);
  const [alt, setAlt] = useState(false); // the page photo failed: fall back to the video thumbnail
  const sk = sourceKind(c.url);
  const SK = { maker: "Maker gallery", forum: "Owner forum", editorial: "Feature", video: "Video", other: c.kind ?? "Web" }[sk];
  const pic = !bad && (c.image || c.video_id);
  return (
    <motion.button
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(i, 10) * 0.04, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => onOpen(c)}
      className="group relative flex w-full flex-col overflow-hidden rounded-[22px] border border-line bg-bg2 text-left transition hover:border-line2"
      data-cursor="hover"
    >
      <div className={`relative overflow-hidden bg-black ${pic ? "aspect-[4/3]" : "aspect-[4/3]"}`}>
        {pic ? (
          <img src={alt || !c.image ? `https://i.ytimg.com/vi/${c.video_id}/hqdefault.jpg` : proxied(c.image)} alt={c.title} loading="lazy" className="h-full w-full object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]" onError={() => (c.video_id && !alt && c.image ? setAlt(true) : setBad(true))} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_35%,rgba(255,90,31,0.14),transparent_65%)]">
            <img src={`https://www.google.com/s2/favicons?domain=${c.site}&sz=64`} alt="" className="h-8 w-8 rounded-md opacity-80" />
            <span className="text-[10px] uppercase tracking-[0.25em] text-dim">{c.site}</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1">
          <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium backdrop-blur ${sk === "maker" ? "bg-accent text-black" : sk === "forum" ? "bg-white text-black" : "bg-black/55"}`}><img src={`https://www.google.com/s2/favicons?domain=${c.site?.includes(".") ? c.site : hostOf(c.url)}&sz=32`} alt="" className="h-3 w-3 rounded-sm" />{SK}</span>
          {(c.styles ?? []).slice(0, 1).map((s) => (
            <span key={s} className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] backdrop-blur">{s}</span>
          ))}
        </div>
        {saved && <span className="absolute right-3 top-3 rounded-full bg-ok p-1 text-black"><BookmarkCheck size={11} /></span>}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/60">{c.vehicle ?? [c.year, c.make, c.model].filter(Boolean).join(" ")}</div>
          <div className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug">{c.title}</div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-white/60">
            <span>{c.parts?.length ? `${c.parts.length} parts` : c.kind}{(c.images?.length ?? 0) > 1 ? ` · ${c.images!.length} photos` : ""}</span>
            {c.cost_text && <span className="tabular-nums text-accent2">{c.cost_text}</span>}
          </div>
        </div>
      </div>
    </motion.button>
  );
}

export function CaseDrawer({ c, onClose }: { c: CaseItem | null; onClose: () => void }) {
  const router = useRouter();
  const car = useStore((s) => s.car);
  const config = useStore((s) => s.config);
  const load = useStore((s) => s.load);
  const toggleCase = useStore((s) => s.toggleCase);
  const notify = useStore((s) => s.notify);
  const addItem = useStore((s) => s.addItem);
  const saved = useStore((s) => (c ? s.cases.some((x) => x.url === c.url) : false));
  const [state, setState] = useState<{ busy: boolean; res?: ApplyResult; err?: string }>({ busy: false });
  const [shot, setShot] = useState(0);
  useEffect(() => setShot(0), [c?.url]);
  const pics = c ? [...new Set([...(c.images ?? []), ...(c.image ? [c.image] : [])])] : [];

  const apply = async () => {
    if (!c) return;
    if (!car) {
      notify("Add your car first — then apply this build");
      router.push("/garage");
      return;
    }
    if (c.config) return setState({ busy: false, res: c.config });
    setState({ busy: true });
    try {
      const r = await fetch("/api/ai/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ case: c, car }) });
      const j = await r.json();
      if (j.error || j.needsKey) return setState({ busy: false, err: j.error ?? "AI not connected" });
      setState({ busy: false, res: j });
    } catch (e) {
      setState({ busy: false, err: String(e) });
    }
  };
  const open3D = () => {
    if (!state.res) return;
    load(applyMapping(config, state.res, true));
    // parts our 3D catalog can't show still go into the plan, with a search link
    for (const u of state.res.unmatched ?? []) {
      const name = u.replace(/\s*\(.*\)\s*$/, "");
      addItem({ category: ((c?.categories?.[0] as never) ?? "wheels"), brand: "", name, price_usd: null, price_text: null, url: `https://www.google.com/search?q=${encodeURIComponent(`${car?.year ?? ""} ${car?.make ?? ""} ${car?.model ?? ""} ${name}`)}`, retailer: "Web search", fitment: "unclear", fitment_note: `From build: ${c?.title ?? ""}`, source: "web" });
    }
    if (c && !saved) toggleCase({ url: c.url, title: c.title, site: c.site ?? "", summary: c.summary ?? "", parts: c.parts ?? [], image: c.image ?? null, category: (c.categories?.[0] as never) ?? "wheels" });
    notify("Build applied to your car");
    router.push("/preview?tab=configure");
  };
  const sameCar = !!car && !!c?.model && c.model.toLowerCase() === car.model.toLowerCase();
  const spec = useSpec();
  // what this look costs on the user's own car, priced from our parts data (parts + labour + alignment)
  const est = useMemo(() => {
    if (!c?.config || !spec) return null;
    const t = totals(lineItems(applyMapping(STOCK, c.config, true), spec, car?.trim));
    return t.high > 0 ? t : null;
  }, [c?.config, spec, car?.trim]);
  const sk = c ? sourceKind(c.url) : "other";
  const srcLabel = { maker: "Maker / tuner gallery", forum: "Owner forum", editorial: "Editorial feature", video: "Video", other: "Web" }[sk];
  const sizes = !!c?.parts?.some((p) => /\d{2}x\d|\d{3}\/\d{2}/.test(p));

  return (
    <AnimatePresence>
      {c && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
          <motion.aside
            initial={{ x: 60, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 60, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-[#0b0c0f] shadow-2xl"
          >
            <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 backdrop-blur" aria-label="Close"><X size={16} /></button>
            <div className="relative aspect-[16/10] shrink-0 overflow-hidden bg-black">
              {c.video_id ? (
                <iframe src={`https://www.youtube-nocookie.com/embed/${c.video_id}`} title={c.title} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen />
              ) : pics.length ? (
                <AnimatePresence mode="wait">
                  <motion.img key={pics[shot % pics.length]} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} src={proxied(pics[shot % pics.length])} alt="" className="h-full w-full object-cover" />
                </AnimatePresence>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-dim">No photo on the source page — open it to see the build</div>
              )}
              {!c.video_id && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b0c0f] to-transparent" />}
            </div>
            {!c.video_id && pics.length > 1 && (
              <div className="no-scrollbar -mt-10 relative z-10 flex gap-2 overflow-x-auto px-6 md:px-8">
                {pics.map((p, i) => (
                  <button key={p} onClick={() => setShot(i)} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${shot % pics.length === i ? "border-accent" : "border-transparent opacity-60 hover:opacity-100"}`}>
                    <img src={proxied(p)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="space-y-6 p-6 md:p-8">
              <div>
                <div className="hud-label">{c.vehicle ?? [c.year, c.make, c.model].filter(Boolean).join(" ")} · {c.site}</div>
                <h2 className="mt-2 text-2xl font-semibold leading-tight md:text-3xl" style={{ fontStretch: "112%" }}>{c.title}</h2>
                {c.summary && <p className="mt-3 text-sm leading-relaxed text-muted">{c.summary}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(c.styles ?? []).map((s) => <span key={s} className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] hairline">{s}</span>)}
                  {(c.categories ?? []).map((k) => <span key={k} className="rounded-full bg-accent/10 px-2.5 py-1 text-[11px] text-accent">{CATEGORIES.find((x) => x.id === k)?.label ?? k}</span>)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl p-4 hairline">
                  <div className="hud-label">Parts listed</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums">{c.parts?.length ?? 0}</div>
                </div>
                <div className="rounded-2xl p-4 hairline">
                  <div className="hud-label">Reported cost</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">{c.cost_text ?? <span className="text-base text-muted">Not reported</span>}</div>
                </div>
                <div className="rounded-2xl p-4 hairline">
                  <div className="hud-label">This look on {car ? `your ${car.model}` : "your car"}</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums text-accent2">{est ? `${usd(est.low)}–${usd(est.high)}` : <span className="text-base text-muted">{car ? "—" : "Add your car"}</span>}</div>
                  {est && <div className="mt-0.5 text-[10px] text-dim">est. parts + labour</div>}
                </div>
              </div>

              {/* how complete and trustworthy this build's data is */}
              <div className="rounded-2xl p-4 hairline">
                <div className="hud-label mb-2">Build data</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px]">
                  {[[pics.length > 0 || !!c.video_id, `${pics.length || (c.video_id ? 1 : 0)} photo${pics.length === 1 ? "" : "s"}${c.video_id ? " + video" : ""}`], [(c.parts?.length ?? 0) > 0, "Part list"], [sizes, "Wheel / tyre sizes"], [!!c.cost_text, "Cost reported"], [!!c.config, "Mapped to the 3D Studio"]].map(([ok, l]) => (
                    <span key={String(l)} className={`flex items-center gap-1.5 ${ok ? "text-ink" : "text-dim"}`}>{ok ? <Check size={12} className="text-ok" /> : <X size={12} />} {l}</span>
                  ))}
                </div>
                <div className="mt-2 text-[11px] text-muted">Source: {srcLabel} · {c.site}{c.source === "curated" ? " · reviewed by OFFSET" : " · not reviewed"}. Same model doesn&apos;t guarantee fitment on your trim — we check every part against your car in the Studio.</div>
              </div>

              {c.parts?.length ? (
                <div>
                  <div className="hud-label mb-2">What they changed</div>
                  <ul className="divide-y divide-line rounded-2xl hairline">
                    {c.parts.map((p) => (
                      <li key={p} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <span>{p}</span>
                        <a href={`/parts?q=${encodeURIComponent(p)}`} className="flex shrink-0 items-center gap-1 text-[11px] text-muted hover:text-accent"><Search size={11} /> Find it</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* apply */}
              <div className="rounded-3xl border border-accent/30 bg-accent/[0.06] p-5">
                <div className="flex items-start gap-3">
                  <Sparkles size={18} className="mt-0.5 shrink-0 text-accent" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">Put this build on {car ? `your ${car.model}` : "your car"}</div>
                    <p className="mt-1 text-xs text-muted">
                      {car ? (sameCar ? "Same model as yours — " : `This build is on a ${c.model ?? "different car"}. `) : ""}
                      {c.config ? "Each part is already matched to the closest version made for your car — colour, wheels, aero, ride height, exhaust." : "We match each part to our catalog (wheel brand and size, colour, aero, ride height) and load it onto your 3D model."} Only parts that fit your car are used.
                    </p>
                    {state.err && <div className="mt-2 text-xs text-bad">{state.err}</div>}
                    {state.res && (
                      <div className="mt-3 space-y-1.5 text-xs">
                        {(state.res.matched ?? []).map((m) => (
                          <div key={m.part} className="flex gap-2"><Check size={12} className="mt-0.5 shrink-0 text-ok" /><span><span className="text-ink">{m.part}</span> <span className="text-muted">→ {m.as}</span></span></div>
                        ))}
                        {(state.res.unmatched ?? []).map((m) => (
                          <div key={m} className="flex gap-2 text-muted"><span className="w-3 shrink-0 text-center">·</span>{m} <span className="text-dim">(added to your plan as a web part)</span></div>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {!state.res ? (
                        <button onClick={apply} disabled={state.busy} className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black disabled:opacity-60">
                          {state.busy ? <Loader2 size={14} className="animate-spin" /> : <Box size={14} />} {state.busy ? "Matching parts…" : "Apply to my car"}
                        </button>
                      ) : (
                        <button onClick={open3D} className="group flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-black">
                          Open in 3D Studio <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={() => { toggleCase({ url: c.url, title: c.title, site: c.site ?? "", summary: c.summary ?? "", parts: c.parts ?? [], image: c.image ?? null, category: (c.categories?.[0] as never) ?? "wheels" }); notify(saved ? "Removed from plan" : "Saved to your plan"); }} className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm ${saved ? "bg-ok text-black" : "hairline"}`}>
                  {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />} {saved ? "Saved" : "Save to plan"}
                </button>
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm hairline">
                  Open source <ExternalLink size={13} />
                </a>
              </div>
              <p className="text-[11px] text-dim">Photos and text belong to the original author on {c.site}. OFFSET links to the source.</p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
