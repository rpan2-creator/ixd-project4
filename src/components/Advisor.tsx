"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Box, Loader2, Send, Sparkles, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { Intent, suggest } from "@/lib/advisor";
import { lineItems, usd } from "@/lib/build";
import { BUILDS, img } from "@/lib/inspiration";
import { useSpec, useStore } from "@/lib/store";
import { Chip, FitBadge } from "./ui";

const EXAMPLES = ["Sporty but still comfortable to commute, about $4k", "Clean OEM+ look, grey, nothing loud", "Track days, light wheels, aggressive aero", "Lowered show car, black, budget doesn't matter"];

export function Advisor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<{ intent: Intent; engine: string; out: ReturnType<typeof suggest> } | null>(null);
  const [fb, setFb] = useState<"up" | "down" | null>(null);
  const spec = useSpec();
  const car = useStore((s) => s.car);
  const load = useStore((s) => s.load);
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      const w = window as unknown as { __advisorQ?: string };
      const pre = w.__advisorQ;
      w.__advisorQ = undefined;
      if (pre) { setQ(pre); setTimeout(() => ask(pre), 150); }
      else setTimeout(() => inputRef.current?.focus(), 300);
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  async function ask(text = q) {
    if (!text.trim()) return;
    setQ(text);
    setLoading(true);
    setFb(null);
    try {
      const r = await fetch("/api/advisor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text }) });
      const j = await r.json();
      setRes({ intent: j.intent, engine: j.engine, out: suggest(j.intent, spec, car?.trim) });
    } finally {
      setLoading(false);
    }
  }

  const lines = res?.out.best ? lineItems(res.out.best.config, spec, car?.trim) : [];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside role="dialog" aria-label="Advisor" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 32 }} className="fixed right-0 top-0 z-[95] flex h-full w-full max-w-lg flex-col border-l border-line bg-bg2/95 backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-fuchsia-500/15">
                  <Sparkles size={16} className="text-fuchsia-300" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-fuchsia-400/30" />
                </div>
                <div>
                  <div className="font-display text-sm">Advisor</div>
                  <div className="text-[11px] text-muted">Describe a goal — get a build from the catalog</div>
                </div>
              </div>
              <button onClick={onClose} className="rounded-full p-2 hairline hover:bg-white/5" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {!res && !loading && (
                <div>
                  <p className="text-sm text-muted">{car ? `Suggestions are checked against your ${car.year} ${car.make} ${car.model}.` : "Tip: add your car first so suggestions are fitment-checked."}</p>
                  <div className="mt-4 flex flex-col gap-2">
                    {EXAMPLES.map((e, i) => (
                      <motion.button key={e} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} onClick={() => ask(e)} className="rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-left text-sm hover:border-fuchsia-400/40 hover:bg-fuchsia-400/5">
                        &ldquo;{e}&rdquo;
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}
              {loading && (
                <div className="flex items-center gap-3 text-sm text-muted">
                  <Loader2 className="animate-spin text-fuchsia-300" size={16} /> Reading your goal and checking the catalog…
                </div>
              )}
              {res && !loading && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    <Chip tone="ai">AI-organised</Chip>
                    <Chip>{res.engine === "llm" ? "LLM intent" : "Rules engine (LLM not configured)"}</Chip>
                    {res.intent.keywords.map((k) => (
                      <Chip key={k} tone="accent">
                        {k}
                      </Chip>
                    ))}
                  </div>
                  {res.out.best ? (
                    <div className="rounded-2xl border border-line p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="hud-label">Suggested build</div>
                        <span className="font-mono text-sm">
                          {usd(res.out.best.low)}–{usd(res.out.best.high)}
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-sm">
                        {lines.map((l) => (
                          <li key={l.name} className="flex items-center justify-between gap-2">
                            <span className="truncate">{l.name}</span>
                            <FitBadge status={l.fit} size="sm" />
                          </li>
                        ))}
                      </ul>
                      <button
                        onClick={() => {
                          load(res.out.best!.config);
                          notify("Advisor build loaded in 3D");
                          onClose();
                          router.push("/preview?tab=configure");
                        }}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-medium text-black"
                      >
                        <Box size={14} /> Load in 3D
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-warn/20 bg-warn/5 p-3 text-sm text-warn">No catalog combination fits that budget and car. Try a higher budget or fewer changes.</div>
                  )}
                  {res.out.unsure.length > 0 && (
                    <div className="text-xs text-muted">
                      {res.out.unsure.map((u) => (
                        <div key={u}>· {u}</div>
                      ))}
                    </div>
                  )}
                  {res.out.builds.length > 0 && (
                    <div className="space-y-2">
                      <div className="hud-label">Similar real builds</div>
                      {res.out.builds.map((m) => {
                        const b = BUILDS.find((x) => x.id === m.id)!;
                        return (
                          <a key={b.id} href={`/inspiration/${b.id}`} className="group flex gap-3 rounded-2xl border border-line p-2 hover:border-line2">
                            <img src={img(b.photo, 300)} alt="" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
                            <div className="min-w-0 flex-1 py-1">
                              <div className="flex items-center justify-between text-sm">
                                {b.title}
                                <ArrowUpRight size={14} className="text-muted group-hover:text-accent" />
                              </div>
                              <div className="text-[11px] text-muted">{m.reasons.join(" · ")}</div>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted">Was this useful?</span>
                    {(["up", "down"] as const).map((k) => (
                      <button key={k} aria-label={k === "up" ? "Useful" : "Wrong"} onClick={() => { setFb(k); notify(k === "up" ? "Thanks — feedback saved" : "Thanks — we'll review this suggestion"); }} className={`rounded-full p-2 hairline ${fb === k ? "bg-white/10 text-accent" : "text-muted"}`}>
                        {k === "up" ? <ThumbsUp size={14} /> : <ThumbsDown size={14} />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="border-t border-line p-4">
              <div className="flex items-end gap-2 rounded-2xl border border-line2 bg-black/30 p-2 focus-within:border-fuchsia-400/50">
                <textarea ref={inputRef} rows={2} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }} placeholder="e.g. sportier but comfortable, under $4,000" className="flex-1 resize-none bg-transparent px-2 py-1 text-sm outline-none placeholder:text-dim" aria-label="Describe your goal" />
                <button type="submit" disabled={loading} className="rounded-xl bg-fuchsia-500/80 p-2.5 text-white transition hover:bg-fuchsia-500" aria-label="Send">
                  <Send size={14} />
                </button>
              </div>
              <p className="mt-2 text-[10px] text-dim">The Advisor only uses catalog parts. Fitment and prices come from the rules engine, never from the AI.</p>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
