import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/components/code", destination: "/components/code-block", permanent: true },
      // Design tokens are a system resource, not a component.
      { source: "/components/design-tokens", destination: "/components", permanent: true },
    ];
  },
};

export default nextConfig;
