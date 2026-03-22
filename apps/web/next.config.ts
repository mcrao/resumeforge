import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["postgres", "pdf-parse", "mammoth"],
};

export default nextConfig;
