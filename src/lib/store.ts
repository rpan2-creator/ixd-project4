"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BuildConfig, STOCK } from "./build";
import { VehicleSpec, vehicleSpec } from "./vehicles";

export type MyCar = {
  year: number;
  make: string;
  model: string;
  trim: string;
  specId?: string; // curated spec id when matched
  specSource: "curated" | "api" | "none";
  location: string;
  vin?: string;
  apiSpec?: VehicleSpec; // spec returned by /api/specs for non-curated cars
};

export type SavedBuild = { id: string; name: string; config: BuildConfig; car?: MyCar; status: "Idea" | "Comparing" | "Purchased" | "Installed"; updatedAt: number; fromInspo?: string };

type State = {
  car?: MyCar;
  config: BuildConfig;
  past: BuildConfig[];
  future: BuildConfig[];
  saved: SavedBuild[];
  favorites: string[];
  fromInspo?: string;
  toast?: { id: number; text: string };
  coachDone: boolean;
  setCar: (c?: MyCar) => void;
  set: (fn: (c: BuildConfig) => BuildConfig) => void;
  load: (c: BuildConfig, fromInspo?: string) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  save: (name: string, id?: string) => string;
  updateSaved: (id: string, patch: Partial<SavedBuild>) => void;
  removeSaved: (id: string) => void;
  toggleFav: (id: string) => void;
  notify: (t: string) => void;
  setCoachDone: () => void;
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      config: STOCK,
      past: [],
      future: [],
      saved: [],
      favorites: [],
      coachDone: false,
      setCar: (car) => set({ car }),
      set: (fn) => set((s) => ({ past: [...s.past.slice(-40), s.config], future: [], config: fn(s.config) })),
      load: (c, fromInspo) => set((s) => ({ past: [...s.past, s.config], future: [], config: c, fromInspo })),
      undo: () => set((s) => (s.past.length ? { config: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.config, ...s.future] } : s)),
      redo: () => set((s) => (s.future.length ? { config: s.future[0], future: s.future.slice(1), past: [...s.past, s.config] } : s)),
      reset: () => set((s) => ({ past: [...s.past, s.config], future: [], config: STOCK, fromInspo: undefined })),
      save: (name, id) => {
        const s = get();
        const nid = id ?? uid();
        const b: SavedBuild = { id: nid, name, config: s.config, car: s.car, status: "Idea", updatedAt: Date.now(), fromInspo: s.fromInspo };
        set({ saved: s.saved.some((x) => x.id === nid) ? s.saved.map((x) => (x.id === nid ? { ...x, ...b, status: x.status } : x)) : [b, ...s.saved] });
        return nid;
      },
      updateSaved: (id, patch) => set((s) => ({ saved: s.saved.map((x) => (x.id === id ? { ...x, ...patch, updatedAt: Date.now() } : x)) })),
      removeSaved: (id) => set((s) => ({ saved: s.saved.filter((x) => x.id !== id) })),
      toggleFav: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),
      notify: (text) => set({ toast: { id: Date.now(), text } }),
      setCoachDone: () => set({ coachDone: true }),
    }),
    { name: "offset-v2", partialize: (s) => ({ car: s.car, config: s.config, saved: s.saved, favorites: s.favorites, fromInspo: s.fromInspo, coachDone: s.coachDone }) }
  )
);

export function specOf(car?: MyCar): VehicleSpec | undefined {
  if (!car) return undefined;
  return car.apiSpec ?? vehicleSpec(car.specId);
}
export function useSpec() {
  const car = useStore((s) => s.car);
  return specOf(car);
}
