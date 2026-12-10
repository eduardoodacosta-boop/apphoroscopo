import { Redis } from "@upstash/redis";

// Banco de chave-valor (Upstash Redis, instalado pela Vercel). Guarda só o que a combinação de mãos
// precisa, por 30 dias. Nunca guarda foto.

let client: Redis | null = null;

export function storeEnabled() {
  return Boolean(
    (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
      (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN),
  );
}

export function redis(): Redis {
  if (!client) {
    client = new Redis({
      url: (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)!,
      token: (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)!,
    });
  }
  return client;
}

export const TTL_SECONDS = 30 * 24 * 60 * 60;
