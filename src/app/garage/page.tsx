"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Camera, Database, Eye, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { CarConfigurator } from "@/components/CarConfigurator";
import { useHydrated } from "@/components/ui";

export default function Garage() {
  const h = useHydrated();
  const car = useStore((s) => s.car);
  const setCar = useStore((s) => s.setCar);
  const router = useRouter();
  if (!h) return <div className="h-screen bg-[#060608]" />;
  return (
    <>
      <CarConfigurator onSaved={() => router.push("/preview?tab=configure")} />
      {car && (
        <section className="mx-auto grid max-w-[1500px] gap-6 px-5 py-20 md:px-10 lg:grid-cols-3">
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label">Already modified?</div>
            <p className="mt-2 text-xs text-muted">Tell us what&rsquo;s already on your {car.model} so we flag conflicts (e.g. new coilovers when you already have springs).</p>
            <div className="mt-4"><ModsEditor /></div>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label">Your photo</div>
            <p className="mt-2 text-xs text-muted">Optional. Used to preview wheels on your real car. Stays on this device.</p>
            <div className="mt-4"><PhotoBox /></div>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <div className="hud-label flex items-center gap-1.5"><MapPin size={11} /> Where are you?</div>
            <p className="mt-2 text-xs text-muted">For shops near you and local rules (tint, exhaust).</p>
            <input defaultValue={car.location} onBlur={(e) => setCar({ ...car, location: e.target.value })} className="mt-4 w-full rounded-2xl bg-white/5 px-4 py-3 text-sm outline-none" placeholder="City, State" />
            <div className="mt-6 flex items-center gap-2 text-[11px] text-muted">
              <Database size={11} /> {car.specSource === "curated" ? "Curated fitment specs" : car.specSource === "api" ? "Fitment via API" : car.specSource === "web" ? "Fitment found on the web — verify" : "No fitment data yet"}
            </div>
            <Link href="/inspiration" className="mt-6 inline-flex items-center gap-2 text-sm text-accent">See {car.model} builds <ArrowRight size={13} /></Link>
          </div>
        </section>
      )}
    </>
  );
}

const SUGGEST = ["Lowering springs", "Coilovers", "Aftermarket wheels", "Cat-back exhaust", "Intake", "Tune", "Wrap", "Window tint", "PPF", "Big brake kit"];

function ModsEditor() {
  const car = useStore((s) => s.car)!;
  const setCar = useStore((s) => s.setCar);
  const [v, setV] = useState("");
  const add = (m: string) => m.trim() && !car.mods.includes(m.trim()) && setCar({ ...car, mods: [...car.mods, m.trim()] });
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-black/40 p-2">
        {car.mods.map((m) => (
          <motion.span layout initial={{ scale: 0.6 }} animate={{ scale: 1 }} key={m} className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs">
            {m}
            <button onClick={() => setCar({ ...car, mods: car.mods.filter((x) => x !== m) })} aria-label={`Remove ${m}`}>
              <X size={10} />
            </button>
          </motion.span>
        ))}
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(v); setV(""); } }} placeholder={car.mods.length ? "" : "None — type and press Enter"} className="min-w-[120px] flex-1 bg-transparent px-1 text-xs outline-none" />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {SUGGEST.filter((m) => !car.mods.includes(m)).slice(0, 6).map((m) => (
          <button key={m} onClick={() => add(m)} className="flex items-center gap-0.5 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted hover:text-ink">
            <Plus size={9} /> {m}
          </button>
        ))}
      </div>
    </div>
  );
}

function PhotoBox() {
  const car = useStore((s) => s.car)!;
  const setCar = useStore((s) => s.setCar);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
      {car.photo ? (
        <div className="relative">
          <img src={car.photo} alt="My car" className="h-16 w-24 rounded-lg object-cover" />
          <button onClick={() => setCar({ ...car, photo: undefined })} className="absolute -right-2 -top-2 rounded-full bg-bad p-1" aria-label="Delete photo">
            <Trash2 size={10} />
          </button>
        </div>
      ) : (
        <Camera size={20} className="text-muted" />
      )}
      <div className="flex-1 text-[11px] text-muted">
        <div className="text-xs text-ink">Photo of your car (optional)</div>
        Used only for the photo preview. Stays on this device; delete anytime.
      </div>
      <label className="cursor-pointer rounded-full px-3 py-1.5 text-xs hairline">
        {car.photo ? "Replace" : "Upload"}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => {
              const im = new Image();
              im.onload = () => {
                const cv = document.createElement("canvas");
                const k = Math.min(1, 1600 / im.width);
                cv.width = im.width * k;
                cv.height = im.height * k;
                cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height);
                setCar({ ...car, photo: cv.toDataURL("image/jpeg", 0.85) });
              };
              im.src = r.result as string;
            };
            r.readAsDataURL(f);
          }}
        />
      </label>
    </div>
  );
}
