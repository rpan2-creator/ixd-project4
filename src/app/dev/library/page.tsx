"use client";
import { useEffect, useState } from "react";
import QUEUE from "@/data/modelQueue.json";

/* Admin: import the curated 3D models into the library. The admin password (ADMIN_TOKEN in Vercel) is typed here
   by the site owner and kept only in this browser; every import goes through the normal admin-only route. */
type Q = (typeof QUEUE)[number];
export default function LibraryAdmin() {
  const [token, setToken] = useState("");
  const [state, setState] = useState<Record<string, string>>({});
  useEffect(() => { try { setToken(localStorage.getItem("offset-admin") ?? ""); } catch {} }, []);
  const save = (t: string) => { setToken(t); try { localStorage.setItem("offset-admin", t); } catch {} };
  const run = async (q: Q) => {
    setState((s) => ({ ...s, [q.uid]: "Importing… (up to 5 min)" }));
    const r = await fetch("/api/models/import", { method: "POST", headers: { "content-type": "application/json", "x-admin-token": token }, body: JSON.stringify(q) }).then((x) => x.json()).catch((e) => ({ error: String(e) }));
    setState((s) => ({ ...s, [q.uid]: r.error ? `Error: ${r.error}` : r.existed ? "Already in library" : `Imported${r.model?.license_risk ? ` — flagged: ${r.model.license_risk}` : ""}` }));
  };
  const all = async () => { for (const q of QUEUE) await run(q); };
  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-32 text-[14px]">
      <h1 className="text-2xl font-semibold">3D library — curated imports</h1>
      <p className="mt-2 text-white/60">Each row is a model chosen for a specific body (e.g. Stingray vs Z06, M4 vs CS vs CSL). Enter the admin password from Vercel (ADMIN_TOKEN) — it stays in this browser.</p>
      <input value={token} onChange={(e) => save(e.target.value)} type="password" placeholder="Admin password" className="mt-5 w-full rounded-xl bg-white/5 px-4 py-3 outline-none hairline" />
      <button onClick={all} disabled={!token} className="mt-3 rounded-full bg-accent px-5 py-2.5 font-semibold text-black disabled:opacity-40">Import all</button>
      <div className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10">
        {QUEUE.map((q) => (
          <div key={q.uid} className="flex items-center justify-between gap-4 p-4">
            <div>
              <div className="font-medium">{q.make} {q.model} {q.gen} · {q.trim}</div>
              <div className="text-[12px] text-white/50">{q.why} · <a className="underline" href={`https://sketchfab.com/3d-models/${q.uid}`} target="_blank" rel="noreferrer">view</a></div>
              {state[q.uid] && <div className="mt-1 text-[12px] text-accent2">{state[q.uid]}</div>}
            </div>
            <button onClick={() => run(q)} disabled={!token} className="shrink-0 rounded-full border border-white/20 px-4 py-2 text-[12px] disabled:opacity-40">Import</button>
          </div>
        ))}
      </div>
    </div>
  );
}
