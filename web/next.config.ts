import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the workspace root to web/ (the engine repo root also has a lockfile).
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
};

export default nextConfig;
