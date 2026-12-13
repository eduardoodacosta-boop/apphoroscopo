import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // O pdfkit lê arquivos próprios do disco; fica fora do bundle do servidor.
  serverExternalPackages: ["pdfkit"],
  // Imagens de demonstração podem ser carregadas por outras ferramentas (ex.: geradores de vídeo).
  async headers() {
    return [{ source: "/demo/:file*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }];
  },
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
