import type { Metadata } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "OFFSET — 从真实改装案例到你的方案",
  description: "以真实车主案例为入口，帮助你预览轮毂/轮胎改装、理解 fitment、估算预算，并找到购买与安装的下一步。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
