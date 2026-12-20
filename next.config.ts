import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  /* للتطوير فقط: نفتح الموقع من الموبايل على نفس شبكة البيت (192.168.x.x) */
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
