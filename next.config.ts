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
  // Endereços curtos para a bio e os stories (marcam a origem no painel).
  async redirects() {
    return [
      { source: "/ig", destination: "/leitura?utm_source=instagram&utm_medium=bio", permanent: false },
      { source: "/story", destination: "/leitura?utm_source=instagram&utm_medium=story", permanent: false },
      { source: "/anuncio", destination: "/leitura?utm_source=meta&utm_medium=anuncio", permanent: false },
      { source: "/tiktok", destination: "/leitura?utm_source=tiktok&utm_medium=bio", permanent: false },
      { source: "/youtube", destination: "/leitura?utm_source=youtube&utm_medium=bio", permanent: false },
    ];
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
