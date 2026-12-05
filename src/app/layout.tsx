import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { Instrument_Serif } from "next/font/google";

const serif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "OFFSET — See it on your car. Know it fits. Know what it costs.",
  description: "Pick your car, build modifications in real-time 3D, check fitment and get an all-in price with a shop to install it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={serif.variable}>
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
