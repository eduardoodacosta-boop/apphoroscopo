import type { FullReading } from "./full-reading";
import { redis, storeEnabled, TTL_SECONDS } from "./store";

// Texto da leitura completa guardado por pedido (nunca a foto), para gerar o PDF e reenviar por e-mail.
// O PDF só sai do que o próprio site escreveu: nada de texto vindo do navegador.

export type SavedReading = {
  name: string;
  reading: FullReading;
  question: string | null;
  sign: string | null;
  pixEmail: string | null;
  at?: string;
};

const key = (orderId: string) => `leitura:${orderId}`;

export async function saveReading(orderId: string, r: SavedReading) {
  if (!storeEnabled()) return;
  await redis().set(key(orderId), { ...r, at: new Date().toISOString() }, { ex: TTL_SECONDS });
}

export async function loadReading(orderId: string): Promise<SavedReading | null> {
  if (!storeEnabled() || !/^[A-Za-z0-9_-]{6,80}$/.test(orderId)) return null;
  return (await redis().get<SavedReading>(key(orderId))) ?? null;
}

/** Quem comprou e pediu a leitura por e-mail. Não é lista de novidades: essa só com a caixinha marcada. */
export async function saveCustomer(c: { email: string; name?: string; orderId: string; source: string }) {
  if (!storeEnabled()) return;
  const k = `cliente:${c.email}`;
  const old = await redis().get<Record<string, unknown>>(k);
  await redis().set(k, {
    ...old,
    email: c.email,
    name: c.name ?? old?.name,
    lastOrderId: c.orderId,
    source: (old?.source as string) ?? c.source,
    marketingConsent: false,
    updatedAt: new Date().toISOString(),
  });
  await redis().sadd("clientes", c.email);
}

/** Quem teve um Pix confirmado (só para e-mails da compra; oferta só com a caixinha marcada). */
export async function savePayer(p: { email: string; orderId: string; source: string }) {
  if (!storeEnabled()) return;
  const k = `pagante:${p.email}`;
  const old = await redis().get<{ orders?: string[]; firstAt?: string }>(k);
  const orders = Array.from(new Set([...(old?.orders ?? []), p.orderId]));
  await redis().set(k, {
    email: p.email,
    orders,
    source: p.source,
    firstAt: old?.firstAt ?? new Date().toISOString(),
    lastAt: new Date().toISOString(),
  });
  await redis().sadd("pagantes", p.email);
}
