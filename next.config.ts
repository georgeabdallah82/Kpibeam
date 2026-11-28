import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;

// Gives `next dev` access to Cloudflare bindings (D1, KV, ...) via getCloudflareContext().
initOpenNextCloudflareForDev();
