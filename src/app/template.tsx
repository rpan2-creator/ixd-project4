"use client";
import { motion } from "framer-motion";

/** Quick dark wipe between pages — short so navigation never feels slow. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <motion.div
        className="pointer-events-none fixed inset-0 z-[109] bg-[#070708]"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      />
      {children}
    </>
  );
}
