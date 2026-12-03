"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Loader2, Send, Sparkles, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { CASES, img, vehicleById } from "@/lib/data";
import type { AdvisorResult } from "@/lib/advisor";
import { useActiveVehicle, useStore } from "@/lib/store";
import { Chip } from "./ui";

const EXAMPLES = ["想更运动，但日常通勤舒适，预算 3000 美元", "911 低调高级感，不要太夸张", "M4 赛道日用，轻量优先", "特斯拉 Model 3 想好看但别掉续航"];

export function Advisor({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<AdvisorResult | null>(null);
  const [typed, setTyped] = useState("");
  const [fb, setFb] = useState<"up" | "down" | null>(null);
  const v = useActiveVehicle();
  const notify = useStore((s) => s.notify);
  const router = useRouter();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 300);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  useEffect(() => {
    if (!res) return;
    setTyped("");
    let i = 0;
    const t = setInterval(() => {
      i += 2;
      setTyped(res.summary.slice(0, i));
      if (i >= res.summary.length) clearInterval(t);
    }, 14);
    return () => clearInterval(t);
  }, [res]);

  async function ask(text = q) {
    if (!text.trim()) return;
    setQ(text);
    setLoading(true);
    setFb(null);
    try {
      const r = await fetch("/api/advisor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text, vehicleId: v?.vehicleId }) });
      setRes(await r.json());
    } finally {
      setLoading(false);
    }
  }

  function apply() {
    if (!res) return;
    const p = new URLSearchParams();
    if (res.intent.styles[0]) p.set("style", res.intent.styles[0]);
    if (res.intent.budgetMax) p.set("budget", String(res.intent.budgetMax));
    if (res.intent.vehicleId) p.set("vehicle", res.intent.vehicleId);
    onClose();
    router.push(`/?${p.toString()}#feed`);
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label="AI 改装顾问"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="fixed right-0 top-0 z-[95] flex h-full w-full max-w-lg flex-col border-l border-line bg-bg2/95 backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-fuchsia-500/15">
                  <Sparkles size={16} className="text-fuchsia-300" />
                  <span className="absolute inset-0 animate-ping rounded-full border border-fuchsia-400/30" />
                </div>
                <div>
                  <div className="font-display text-sm">Mod Advisor</div>
                  <div className="text-[11px] text-muted">AI 改装顾问 · 只引用平台案例库</div>
                </div>
              </div>
              <button onClick={onClose} className="rounded-full p-2 hairline hover:bg-white/5" aria-label="关闭">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
              {!res && !loading && (
                <div>
                  <p className="text-sm text-muted">用一句话描述你的目标，我会转成风格、预算和筛选条件，并从案例库里推荐相似案例。</p>
                  <div className="mt-4 flex flex-col gap-2">
                    {EXAMPLES.map((e, i) => (
                      <motion.button key={e} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} onClick={() => ask(e)} className="rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-left text-sm hover:border-fuchsia-400/40 hover:bg-fuchsia-400/5">
                        “{e}”
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}
              {loading && (
                <div className="flex items-center gap-3 text-sm text-muted">
                  <Loader2 className="animate-spin text-fuchsia-300" size={16} /> 正在解析你的目标并检索案例库…
                </div>
              )}
              {res && !loading && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    <Chip tone="ai">AI 整理</Chip>
                    <Chip>{res.engine === "llm" ? "LLM API" : "演示规则引擎 · 接入 LLM 后替换"}</Chip>
                  </div>
                  <p className="text-sm leading-relaxed">{typed}</p>
                  <div className="flex flex-wrap gap-2">
                    {res.intent.styles.map((s) => (
                      <Chip key={s} tone="accent">风格 · {s}</Chip>
                    ))}
                    {res.intent.budgetMax && <Chip tone="accent">预算 ≤ ${res.intent.budgetMax.toLocaleString()}</Chip>}
                    {res.intent.vehicleId && <Chip tone="accent">车型 · {vehicleById(res.intent.vehicleId)?.model}</Chip>}
                    {res.intent.usage && <Chip tone="accent">{res.intent.usage}</Chip>}
                  </div>
                  {res.unsure.length > 0 && (
                    <div className="rounded-xl border border-warn/20 bg-warn/5 p-3 text-xs text-warn">
                      <div className="hud-label mb-1 !text-warn">信息不足 · 不确定</div>
                      {res.unsure.map((u) => (
                        <div key={u}>· {u}</div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-3">
                    {res.matches.map((m, i) => {
                      const c = CASES.find((x) => x.id === m.caseId)!;
                      return (
                        <motion.a
                          key={m.caseId}
                          href={`/cases/${c.id}`}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.15 + i * 0.08 }}
                          className="group flex gap-3 rounded-2xl border border-line p-2 hover:border-line2 hover:bg-white/[0.03]"
                        >
                          <img src={img(c.cover, 300)} alt="" className="h-20 w-28 shrink-0 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1 py-1">
                            <div className="flex items-center justify-between">
                              <div className="truncate text-sm font-medium">{c.title}</div>
                              <ArrowUpRight size={14} className="text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                            </div>
                            <ul className="mt-1 space-y-0.5 text-[11px] text-muted">
                              {m.reasons.slice(0, 3).map((r) => (
                                <li key={r}>✓ {r}</li>
                              ))}
                            </ul>
                          </div>
                        </motion.a>
                      );
                    })}
                    {res.matches.length === 0 && <div className="text-sm text-muted">案例库中暂无匹配案例。</div>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={apply} className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-black">应用到发现页筛选</button>
                    <span className="ml-auto text-[11px] text-muted">推荐有帮助吗？</span>
                    {(["up", "down"] as const).map((k) => (
                      <button
                        key={k}
                        aria-label={k === "up" ? "有帮助" : "有误"}
                        onClick={() => {
                          setFb(k);
                          notify(k === "up" ? "已记录：推荐被采纳" : "已记录：推荐有误，感谢纠错");
                        }}
                        className={`rounded-full p-2 hairline ${fb === k ? "bg-white/10 text-accent" : "text-muted"}`}
                      >
                        {k === "up" ? <ThumbsUp size={14} /> : <ThumbsDown size={14} />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
              className="border-t border-line p-4"
            >
              <div className="flex items-end gap-2 rounded-2xl border border-line2 bg-black/30 p-2 focus-within:border-fuchsia-400/50">
                <textarea
                  ref={inputRef}
                  rows={2}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      ask();
                    }
                  }}
                  placeholder="例如：想更运动，但日常通勤舒适，预算有限"
                  className="flex-1 resize-none bg-transparent px-2 py-1 text-sm outline-none placeholder:text-dim"
                  aria-label="描述你的改装目标"
                />
                <button type="submit" disabled={loading} className="rounded-xl bg-fuchsia-500/80 p-2.5 text-white transition hover:bg-fuchsia-500" aria-label="发送">
                  <Send size={14} />
                </button>
              </div>
              <p className="mt-2 text-[10px] text-dim">AI 不会臆造 fitment、价格或店铺信息；缺少数据时会明确说明。</p>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
