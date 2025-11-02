import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false, // ← Desabilitar double-render
  
  // ✅ Adicionar config vazio do Turbopack para silenciar o aviso
  turbopack: {},
  
  // Webpack config (só roda se --webpack for usado)
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },
};

export default nextConfig;
