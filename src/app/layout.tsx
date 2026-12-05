import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";

export const metadata: Metadata = {
  title: "OFFSET — See it on your car. Know it fits. Know what it costs.",
  description: "Pick your car, build modifications in real-time 3D, check fitment and get an all-in price with a shop to install it.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
