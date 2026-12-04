"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { WHEELS } from "@/lib/catalog";

const Grid = dynamic(() => import("./Grid").then((m) => m.Grid), { ssr: false });

type Row = { id: string; wheel_id: string; glb_url: string; analysis?: { flip?: boolean } | null; title: string };

// Internal QA: every real wheel model, face-on. Flip saves to the library.
export default function WheelQA() {
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    fetch("/api/wheel-models").then((r) => r.json()).then((j) => setRows(Object.values(j.models ?? {}) as Row[]));
  }, []);
  const flip = async (r: Row) => {
    const analysis = { ...(r.analysis ?? {}), flip: !r.analysis?.flip };
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, analysis } : x)));
    await fetch("/api/models/import", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: r.id, analysis, kind: "wheel" }) });
  };
  return (
    <div className="min-h-screen px-6 pt-28">
      <h1 className="font-display text-3xl">Wheel model QA</h1>
      <div className="mt-6 h-[70vh] rounded-3xl border border-line">{rows.length > 0 && <Grid rows={rows} />}</div>
      <div className="mt-4 grid grid-cols-2 gap-2 pb-20 md:grid-cols-5">
        {rows.map((r, i) => (
          <button key={r.id} onClick={() => flip(r)} className="rounded-xl p-3 text-left text-xs hairline hover:bg-white/5">
            <div className="text-dim">#{i + 1}</div>
            <div>{WHEELS.find((w) => w.id === r.wheel_id)?.brand} {WHEELS.find((w) => w.id === r.wheel_id)?.model}</div>
            <div className={r.analysis?.flip ? "text-warn" : "text-muted"}>{r.analysis?.flip ? "flipped" : "auto"} — click to flip</div>
          </button>
        ))}
      </div>
    </div>
  );
}
