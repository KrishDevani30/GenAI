import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async rewrites() {
    return [
      {
        source: '/api/auth/google/callback',
        destination: '/api/auth/callback/google',
      },
      {
        source: '/api/auth/github/callback',
        destination: '/api/auth/callback/github',
      },
    ];
  },
};

export default nextConfig;
