import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.trycloudflare.com", "*.devtunnels.ms", "*.app.github.dev"],
};

export default nextConfig;
