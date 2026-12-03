"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BuildConfig } from "./logic";

export type MyVehicle = {
  id: string;
  vehicleId: string; // catalog id ("" if unknown / not in dataset)
  year: number;
  make: string;
  model: string;
  trim: string;
  location: string;
  photo?: string; // data URL (stored locally only)
  mods: string[];
};

export type BuildStatus = "想法" | "比较中" | "已购买" | "已安装";
export type BuildVersion = { id: string; name: string; config: BuildConfig; createdAt: number; preview?: string };
export type Build = {
  id: string;
  name: string;
  myVehicleId?: string;
  fromCaseId?: string;
  goal: string;
  style: string;
  budget: number;
  usage: string;
  versions: BuildVersion[];
  activeVersion: string;
  status: BuildStatus;
  updatedAt: number;
};

type State = {
  vehicles: MyVehicle[];
  activeVehicleId?: string;
  builds: Build[];
  favorites: string[];
  compareCases: string[];
  toast?: { id: number; text: string };
  addVehicle: (v: MyVehicle) => void;
  updateVehicle: (id: string, patch: Partial<MyVehicle>) => void;
  removeVehicle: (id: string) => void;
  setActiveVehicle: (id?: string) => void;
  upsertBuild: (b: Build) => void;
  removeBuild: (id: string) => void;
  toggleFav: (caseId: string) => void;
  toggleCompare: (caseId: string) => void;
  clearCompare: () => void;
  notify: (text: string) => void;
};

export const uid = () => Math.random().toString(36).slice(2, 9);

export const useStore = create<State>()(
  persist(
    (set) => ({
      vehicles: [],
      builds: [],
      favorites: [],
      compareCases: [],
      addVehicle: (v) => set((s) => ({ vehicles: [...s.vehicles, v], activeVehicleId: v.id })),
      updateVehicle: (id, patch) => set((s) => ({ vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)) })),
      removeVehicle: (id) => set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id), activeVehicleId: s.activeVehicleId === id ? undefined : s.activeVehicleId })),
      setActiveVehicle: (id) => set({ activeVehicleId: id }),
      upsertBuild: (b) => set((s) => ({ builds: s.builds.some((x) => x.id === b.id) ? s.builds.map((x) => (x.id === b.id ? b : x)) : [b, ...s.builds] })),
      removeBuild: (id) => set((s) => ({ builds: s.builds.filter((b) => b.id !== id) })),
      toggleFav: (id) => set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),
      toggleCompare: (id) =>
        set((s) => ({ compareCases: s.compareCases.includes(id) ? s.compareCases.filter((f) => f !== id) : [...s.compareCases, id].slice(-3) })),
      clearCompare: () => set({ compareCases: [] }),
      notify: (text) => set({ toast: { id: Date.now(), text } }),
    }),
    { name: "fitroom-v1", partialize: (s) => ({ vehicles: s.vehicles, activeVehicleId: s.activeVehicleId, builds: s.builds, favorites: s.favorites, compareCases: s.compareCases }) }
  )
);

export function useActiveVehicle() {
  return useStore((s) => s.vehicles.find((v) => v.id === s.activeVehicleId));
}

// share links: encode build into URL (no backend needed for the prototype)
export function encodeBuild(b: Build, v?: MyVehicle) {
  const payload = { b: { ...b, versions: b.versions.map((x) => ({ ...x, preview: undefined })) }, v: v ? { ...v, photo: undefined } : undefined };
  const json = JSON.stringify(payload);
  return typeof window === "undefined" ? "" : btoa(unescape(encodeURIComponent(json)));
}
export function decodeBuild(s: string): { b: Build; v?: MyVehicle } | null {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(s))));
  } catch {
    return null;
  }
}
