import { timingSafeEqual } from "node:crypto";

// Modo de teste: libera a leitura completa sem Pix, só para quem tem o código secreto
// (variável TESTE_CODIGO na Vercel). Pedidos de teste começam com "teste-".

export const TEST_PREFIX = "teste-";

export function isTestOrder(orderId: string): boolean {
  return orderId.startsWith(TEST_PREFIX);
}

export function validTestCode(code: unknown): boolean {
  const secret = process.env.TESTE_CODIGO?.trim();
  if (!secret || secret.length < 12 || typeof code !== "string") return false;
  const a = Buffer.from(code.trim());
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
