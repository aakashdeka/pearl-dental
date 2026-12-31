import type { NextConfig } from "next";

// The GitHub Pages workflow sets this to the repository path, e.g. "/pearl-dental". Unset, the app runs at "/" with `npm start`.
const basePath = process.env.PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: { root: __dirname },
  trailingSlash: true,
  ...(basePath !== undefined && { output: "export", basePath }),
};

export default nextConfig;
