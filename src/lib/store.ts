"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BuildConfig, STOCK } from "./build";
import { WHEELS, type Category } from "./catalog";
import { VehicleSpec, matchSpec, vehicleSpec } from "./vehicles";

export type CarColor = { name: string; hex: string; finish?: "gloss" | "metallic" | "matte" };
export type MyCar = {
  id?: string; // stable id inside this user's garage
  color?: CarColor; // the owner's actual factory colour
  year: number;
  make: string;
  model: string;
  trim: string;
  specId?: string;
  specSource: "curated" | "api" | "web" | "none";
  location: string;
  vin?: string;
  apiSpec?: VehicleSpec;
  mods: string[]; // current modifications
  photo?: string; // data URL, stays on device
  modelId?: string; // chosen 3D model in the library
  gen?: string; // generation (e.g. C8)
  distinctTrim?: boolean; // this trim has its own bodywork → its own 3D model
  trimSpec?: { hp?: number; tq_lbft?: number; disp_cc?: number; cyl?: number; layout?: string; aspiration?: string; drive?: string; trans?: string; weight_kg?: number; zero60_s?: number; wheels?: string; tires?: string; price_usd?: number };
};

export type Goals = {
  categories: Category[];
  purposes: string[];
  budget: number;
  install: "diy" | "shop" | "undecided";
};

/** A part the user added to the plan from the catalog or from a live web result. */
export type PlanItem = {
  id: string;
  category: Category;
  brand: string;
  name: string;
  price_usd: number | null;
  price_text?: string | null;
  url?: string;
  retailer?: string;
  image?: string | null;
  fitment: "listed" | "universal" | "unclear";
  fitment_note?: string;
  source: "web" | "catalog";
  addedAt: number;
};

export type SavedCase = { url: string; title: string; site?: string; image?: string | null; summary?: string; parts?: string[]; video_id?: string | null; category?: string };

export type SavedPlan = { id: string; name: string; config: BuildConfig; car?: MyCar; goals?: Goals; items?: PlanItem[]; cases?: SavedCase[]; status: "Idea" | "Comparing" | "Purchased" | "Installed"; updatedAt: number; fromInspo?: string };
export type SavedBuild = SavedPlan;

type State = {
  deviceId: string;
  car?: MyCar;
  garage: MyCar[]; // every car this user added
  drafts: Record<string, BuildConfig>; // working build per car
  addCar: (c: MyCar) => MyCar; // add (or update) and make active
  switchCar: (id: string) => void;
  removeCar: (id: string) => void;
  goals: Goals;
  config: BuildConfig;
  items: PlanItem[];
  cases: SavedCase[];
  past: BuildConfig[];
  future: BuildConfig[];
  saved: SavedPlan[];
  favorites: string[];
  fromInspo?: string;
  toast?: { id: number; text: string };
  coachDone: boolean;
  activeBuild?: string; // saved build currently open
  setCar: (c?: MyCar) => void;
  setGoals: (g: Partial<Goals>) => void;
  set: (fn: (c: BuildConfig) => BuildConfig) => void;
  load: (c: BuildConfig, fromInspo?: string) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  addItem: (i: Omit<PlanItem, "id" | "addedAt">) => void;
  removeItem: (id: string) => void;
  toggleCase: (c: SavedCase) => void;
  save: (name: string, id?: string) => string;
  updateSaved: (id: string, patch: Partial<SavedPlan>) => void;
  removeSaved: (id: string) => void;
  openSaved: (id: string) => void;
  toggleFav: (id: string) => void;
  notify: (t: string) => void;
  setCoachDone: () => void;
};

export const uid = () => Math.random().toString(36).slice(2, 9);
export const fixConfig = (c?: Partial<BuildConfig>): BuildConfig => ({ ...STOCK, ...(c ?? {}), wheel: c?.wheel && WHEELS.some((w) => w.id === c.wheel!.id) ? c.wheel : STOCK.wheel, exhaust: { ...STOCK.exhaust, ...(c?.exhaust ?? {}) }, lighting: { ...STOCK.lighting, ...(c?.lighting ?? {}) }, interior: { ...STOCK.interior, ...(c?.interior ?? {}) }, aero: { ...STOCK.aero, ...(c?.aero ?? {}) }, paint: { ...STOCK.paint, ...(c?.paint ?? {}) }, brakes: { ...STOCK.brakes, ...(c?.brakes ?? {}) } });

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      deviceId: uid() + uid(),
      garage: [],
      drafts: {},
      addCar: (c) => {
        const s = get();
        const same = s.garage.find((g) => g.id === c.id || (!c.id && g.year === c.year && g.make === c.make && g.model === c.model && g.trim === c.trim));
        const car: MyCar = { ...c, id: c.id ?? same?.id ?? uid() };
        const drafts = s.car?.id ? { ...s.drafts, [s.car.id]: s.config } : s.drafts;
        const switching = s.car?.id !== car.id;
        set({
          car,
          garage: [car, ...s.garage.filter((g) => g.id !== car.id)],
          drafts,
          ...(switching ? { config: fixConfig(drafts[car.id!] ?? STOCK), past: [], future: [] } : {}),
        });
        return car;
      },
      switchCar: (id) => {
        const s = get();
        const car = s.garage.find((g) => g.id === id);
        if (!car || s.car?.id === id) return;
        const drafts = s.car?.id ? { ...s.drafts, [s.car.id]: s.config } : s.drafts;
        set({ car, drafts, config: fixConfig(drafts[id] ?? STOCK), past: [], future: [] });
      },
      removeCar: (id) => {
        const s = get();
        const garage = s.garage.filter((g) => g.id !== id);
        const { [id]: _drop, ...drafts } = s.drafts;
        void _drop;
        if (s.car?.id === id) set({ garage, drafts, car: garage[0], config: fixConfig(garage[0]?.id ? drafts[garage[0].id] : STOCK) });
        else set({ garage, drafts });
      },
      goals: { categories: [], purposes: [], budget: 5000, install: "undecided" },
      config: STOCK,
      items: [],
      cases: [],
      past: [],
      future: [],
      saved: [],
      favorites: [],
      coachDone: false,
      setCar: (car) => {
        if (!car) return set({ car: undefined });
        get().addCar(car);
      },
      setGoals: (g) => set((s) => ({ goals: { ...s.goals, ...g } })),
      set: (fn) => set((s) => ({ past: [...s.past.slice(-40), s.config], future: [], config: fixConfig(fn(s.config)) })),
      load: (c, fromInspo) => set((s) => ({ past: [...s.past, s.config], future: [], config: fixConfig(c), fromInspo })),
      undo: () => set((s) => (s.past.length ? { config: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.config, ...s.future] } : s)),
      redo: () => set((s) => (s.future.length ? { config: s.future[0], future: s.future.slice(1), past: [...s.past, s.config] } : s)),
      reset: () => set((s) => ({ past: [...s.past, s.config], future: [], config: STOCK, fromInspo: undefined })),
      addItem: (i) => set((s) => ({ items: [...s.items.filter((x) => !(x.url && x.url === i.url)), { ...i, id: uid(), addedAt: Date.now() }] })),
      removeItem: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
      toggleCase: (c) => set((s) => ({ cases: s.cases.some((x) => x.url === c.url) ? s.cases.filter((x) => x.url !== c.url) : [...s.cases, c] })),
      save: (name, id) => {
        const s = get();
        const nid = id ?? uid();
        const b: SavedPlan = { id: nid, name, config: s.config, car: s.car ? { ...s.car, photo: undefined, apiSpec: undefined } : undefined, goals: s.goals, items: s.items, cases: s.cases, status: "Idea", updatedAt: Date.now(), fromInspo: s.fromInspo };
        set({ activeBuild: nid, saved: s.saved.some((x) => x.id === nid) ? s.saved.map((x) => (x.id === nid ? { ...x, ...b, status: x.status } : x)) : [b, ...s.saved] });
        // best-effort cloud sync (Supabase, when configured)
        fetch("/api/plans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ deviceId: s.deviceId, plan: b }) }).catch(() => {});
        return nid;
      },
      updateSaved: (id, patch) => set((s) => ({ saved: s.saved.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)) })),
      removeSaved: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id) })),
      openSaved: (id) => {
        const p = get().saved.find((x) => x.id === id);
        if (!p) return;
        const s0 = get();
        const known = p.car && s0.garage.find((g) => g.id === p.car!.id || (g.make === p.car!.make && g.model === p.car!.model && g.year === p.car!.year));
        if (p.car && !known) s0.addCar(p.car);
        else if (known && s0.car?.id !== known.id) s0.switchCar(known.id!);
        set((s) => ({ goals: p.goals ?? s.goals, config: fixConfig(p.config), items: p.items ?? [], cases: p.cases ?? [], activeBuild: id }));
      },
      toggleFav: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),
      notify: (text) => set({ toast: { id: Date.now(), text } }),
      setCoachDone: () => set({ coachDone: true }),
    }),
    {
      name: "offset-v3",
      partialize: (s) => ({ deviceId: s.deviceId, car: s.car, garage: s.garage, drafts: s.drafts, activeBuild: s.activeBuild, goals: s.goals, config: s.config, items: s.items, cases: s.cases, saved: s.saved, favorites: s.favorites, fromInspo: s.fromInspo, coachDone: s.coachDone }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        // migrate: older saves had a single car without an id
        const car = p.car ? { ...p.car, id: p.car.id ?? uid(), mods: p.car.mods ?? [] } : undefined;
        const garage = p.garage?.length ? p.garage : car ? [car] : [];
        return { ...current, ...p, config: fixConfig(p.config), car, garage, drafts: p.drafts ?? {}, goals: { ...current.goals, ...(p.goals ?? {}) } };
      },
    }
  )
);

export function specOf(car?: MyCar): VehicleSpec | undefined {
  if (!car) return undefined;
  return car.apiSpec ?? vehicleSpec(car.specId) ?? matchSpec(car.make, car.model, car.year);
}
export function useSpec() {
  const car = useStore((s) => s.car);
  return specOf(car);
}
