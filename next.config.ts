import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  turbopack: {
    // Fixa a raiz em Editora-Lus: sem isto, o Turbopack subiria até ao
    // package-lock.json vazio da pasta-mãe (fora do repositório).
    root: import.meta.dirname,
  },
};

export default nextConfig;
