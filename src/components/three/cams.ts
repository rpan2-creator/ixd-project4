export type SceneMode = "studio" | "showroom" | "night" | "paper" | "garage" | "reveal" | "hero";
export type CamPreset = "front" | "side" | "rear" | "wheel" | "top" | "hero" | "profile" | "showcase" | "profileLow" | "config" | "gt" | "exhaust" | "engine" | "revealFar" | "revealLow" | "heroLine" | "heroIn" | "rvFront" | "rvSide" | "rvRear" | "rvHigh" | "rvFlare" | "rvEnd";

export const CAMS: Record<CamPreset, { pos: [number, number, number]; target: [number, number, number]; label: string }> = {
  hero: { pos: [-5.4, 1.7, -5.6], target: [0, 0.45, 0], label: "3/4 front" },
  front: { pos: [-3.2, 1.1, -5.6], target: [0, 0.5, 0], label: "Front" },
  side: { pos: [-6.6, 1.0, 0.2], target: [0, 0.5, 0.15], label: "Side" },
  rear: { pos: [3.9, 1.6, 5.4], target: [0, 0.55, 0.2], label: "3/4 rear" },
  wheel: { pos: [-2.4, 0.55, -2.0], target: [-0.84, 0.36, -1.15], label: "Wheel" },
  top: { pos: [0.01, 8.2, 0.2], target: [0, 0, 0.1], label: "Top" },
  profile: { pos: [-11.5, 1.5, 0.15], target: [0, 0.05, 0.15], label: "Profile" },
  profileLow: { pos: [-11, 2.3, 0.6], target: [0, 1.25, 0.6], label: "Profile" },
  config: { pos: [-9.3, 1.35, 0.15], target: [0, 0.62, 0.15], label: "Profile" },
  exhaust: { pos: [1.5, 0.42, 4.9], target: [0.25, 0.38, 2.0], label: "Exhaust close-up" },
  engine: { pos: [-1.5, 1.75, -4.4], target: [0, 0.8, -1.5], label: "Engine close-up" },
  gt: { pos: [-6.6, 1.25, -5.2], target: [0, 0.5, 0.1], label: "3/4 front" },
  revealFar: { pos: [-8.6, 0.32, -9.8], target: [0.3, 0.55, 0], label: "Reveal wide" },
  revealLow: { pos: [-5.2, 0.38, -6.2], target: [0.2, 0.6, -0.2], label: "Reveal low" },
  heroIn: { pos: [0, 0.9, -4.4], target: [0, 0.7, 0.4], label: "Line-up close" },
  heroLine: { pos: [0, 1.05, -10.5], target: [0, 0.75, 0.6], label: "Line-up" },
  // Ford-style reveal: the camera follows the cloth from the nose, along the side, past the tail, then head-on
  rvFront: { pos: [-3.0, 0.42, -4.3], target: [0.1, 0.62, -1.0], label: "Reveal front" },
  rvSide: { pos: [-4.4, 1.05, 0.4], target: [0, 0.62, 0.9], label: "Reveal side" },
  rvRear: { pos: [-2.1, 0.75, 5.6], target: [0, 0.62, 1.6], label: "Reveal rear" },
  rvHigh: { pos: [-6.6, 3.0, 4.4], target: [0.2, 0.3, 0.9], label: "Reveal high" },
  rvFlare: { pos: [-0.9, 0.5, -6.0], target: [0, 0.62, 0], label: "Reveal head-on" },
  rvEnd: { pos: [-5.4, 0.95, -8.6], target: [1.9, 0.9, -0.6], label: "Reveal end" },
  showcase: { pos: [-4.6, 0.55, -5.6], target: [0.2, 0.62, -0.2], label: "Showcase" },
};

