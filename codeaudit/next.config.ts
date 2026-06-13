import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
  // Ensure scanning tools can use the full Node.js runtime
  serverExternalPackages: ['adm-zip', 'simple-git', 'dns'],
}

export default nextConfig;
