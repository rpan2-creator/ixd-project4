"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

/** /cost, /shops and /plan are one destination: the quote, where to get it done, and saved versions. */
export function QuoteTabs() {
  const path = usePathname();
  const tabs = [
    { href: "/goals", label: "Budget & limits", sub: "Cap, style, who installs" },
    { href: "/cost", label: "1 · Quote", sub: "Parts, labour, total" },
    { href: "/shops", label: "2 · Shops & ordering", sub: "Who installs, where to buy" },
    { href: "/plan", label: "3 · Saved builds", sub: "Versions, share, status" },
  ];
  return (
    <div className="mx-auto max-w-7xl px-5 md:px-10">
      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-line bg-bg2 p-1">
        {tabs.map((t) => {
          const on = path.startsWith(t.href);
          return (
            <Link key={t.href} href={t.href} className="relative flex-1 rounded-xl px-4 py-2.5 text-left">
              {on && <motion.span layoutId="quote-tab" className="absolute inset-0 rounded-xl bg-white" transition={{ type: "spring", stiffness: 320, damping: 30 }} />}
              <span className={`relative block text-[13px] font-semibold ${on ? "text-black" : "text-white/80"}`}>{t.label}</span>
              <span className={`relative block text-[11px] ${on ? "text-black/55" : "text-muted"}`}>{t.sub}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
