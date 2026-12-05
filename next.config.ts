import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the same network load the dev server by this computer's LAN IP.
  // Only affects `next dev`; update the IPs if the router assigns new ones.
  allowedDevOrigins: ["192.168.0.102", "192.168.0.237"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
