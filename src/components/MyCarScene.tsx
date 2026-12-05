"use client";
import dynamic from "next/dynamic";
import { AnimatePresence } from "framer-motion";
import type { ComponentProps } from "react";
import type { CarScene as CarSceneT } from "@/components/three/CarScene";
import { CarLoading } from "@/components/ModelPicker";
import { useSceneFor } from "@/lib/useMyScene";
import { useStore, type MyCar } from "@/lib/store";

const CarScene = dynamic(() => import("@/components/three/CarScene").then((m) => m.CarScene), { ssr: false, loading: () => <div className="h-full w-full" /> });

type Props = Omit<ComponentProps<typeof CarSceneT>, "car" | "noDemo"> & { forCar?: MyCar | null; smallLoader?: boolean; sceneRef?: React.Ref<import("@/components/three/CarScene").SceneHandle>; lightLoader?: boolean };

/** CarScene that always shows the given car (default: the user's active car) — never the demo body when a car exists. */
export function MyCarScene({ forCar, smallLoader, className, sceneRef, lightLoader, ...rest }: Props) {
  const active = useStore((s) => s.car);
  const car = forCar === undefined ? active : forCar;
  const { sceneCar, noDemo, loading, state } = useSceneFor(car);
  return (
    <div className={/\b(absolute|fixed)\b/.test(className ?? "") ? className : `relative ${className ?? ""}`}>
      <CarScene {...rest} ref={sceneRef} className="h-full w-full" car={sceneCar} noDemo={noDemo} />
      <AnimatePresence>{car && loading && <CarLoading car={car} state={state} small={smallLoader} light={lightLoader} />}</AnimatePresence>
    </div>
  );
}
