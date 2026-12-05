export type SceneMode = "studio" | "showroom" | "night" | "paper" | "garage" | "reveal";
export type CamPreset = "front" | "side" | "rear" | "wheel" | "top" | "hero" | "profile" | "showcase" | "profileLow" | "config" | "gt" | "exhaust" | "engine" | "revealFar" | "revealLow";

export const CAMS: Record<CamPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  hero: { pos: [-5.4, 1.7, -5.6], target: [0, 0.45, 0], label: "3/4 front" },
  front: { pos: [-3.2, 1.1, -5.6], target: [0, 0.5, 0], label: "Front" },
  side: { pos: [-6.6, 1.0, 0.2], target: [0, 0.5, 0.15], label: "Side" },
  rear: { pos: [3.9, 1.6, 5.4], target: [0, 0.55, 0.2], label: "3/4 rear" },
  wheel: { pos: [-2.4, 0.55, -2.0], target: [-0.84, 0.36, -1.15], label: "Wheel" },
  top: { pos: [0.01, 8.2, 0.2], target: [0, 0, 0.1], label: "Top" },
  profile: { pos: [-11.5, 1.5, 0.15], target: [0, 0.05, 0.15], label: "Profile" },
  profileLow: { pos: [-11, 2.3, 0.6], target: [0, 1.25, 0.6], label: "Profile" },
  config: { pos: [-9.3, 0.95, 0.15], target: [0, 0.72, 0.15], label: "Profile" },
  exhaust: { pos: [1.5, 0.42, 4.9], target: [0.25, 0.38, 2.0], label: "Exhaust close-up" },
  engine: { pos: [-1.5, 1.75, -4.4], target: [0, 0.8, -1.5], label: "Engine close-up" },
  gt: { pos: [-6.6, 1.25, -5.2], target: [0, 0.5, 0.1], label: "3/4 front" },
  revealFar: { pos: [-8.6, 0.32, -9.8], target: [0.3, 0.55, 0], label: "Reveal wide" },
  revealLow: { pos: [-5.2, 0.38, -6.2], target: [0.2, 0.6, -0.2], label: "Reveal low" },
  showcase: { pos: [-4.6, 0.55, -5.6], target: [0.2, 0.62, -0.2], label: "Showcase" },
};

