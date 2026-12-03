import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: "/explore", destination: "/inspiration", permanent: false },
      { source: "/explore/:id", destination: "/inspiration/:id", permanent: false },
      { source: "/studio", destination: "/preview?tab=configure", permanent: false },
      { source: "/review", destination: "/cost", permanent: false },
      { source: "/my-builds", destination: "/plan", permanent: false },
    ];
  },
};

export default nextConfig;
