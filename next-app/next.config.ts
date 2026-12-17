import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/Orbit-learning",
  assetPrefix: "/Orbit-learning/",
  trailingSlash: true,
  images: {
    unoptimized: true
  }
};

export default nextConfig;
