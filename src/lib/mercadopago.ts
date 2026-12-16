import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";

// Pagamento por Pix via Orders API do Mercado Pago. Só roda no servidor (usa o Access Token).

export const PRICE = "9.90";
/** Preços anteriores ainda aceitos para pedidos já criados (Pix vale 30 min; pedidos ficam no aparelho 24 h). */
export const LEGACY_PRICES: Record<string, string[]> = { "9.90": ["14.90"], "14.90": ["19.90"], "5.90": ["14.90"] };
const API = process.env.MP_API_BASE ?? "https://api.mercadopago.com/v1/orders";

export type PixOrder = {
  orderId: string;
  qrCode: string;
  qrCodeBase64: string;
  ticketUrl: string;
};

export type OrderState = "pago" | "pendente" | "expirado" | "cancelado" | "erro";

/** Vincula o pagamento a esta foto e respostas, sem guardar a foto: o hash vai como referência do pedido. */
export function readingRef(photo: string, name: string, topic: string) {
  return "us-" + createHash("sha256").update(`${name}|${topic}|${photo}`).digest("hex").slice(0, 40);
}

function token() {
  return process.env.MP_ACCESS_TOKEN?.trim();
}

export function paymentsEnabled() {
  return Boolean(token());
}

export async function createPixOrder(
  email: string,
  ref: string,
  amount: string = PRICE,
  description = "Um Sinal - leitura de mão completa",
): Promise<PixOrder | { error: string }> {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify({
      type: "online",
      processing_mode: "automatic",
      total_amount: amount,
      external_reference: ref,
      description,
      payer: { email },
      transactions: {
        payments: [{ amount, payment_method: { id: "pix", type: "bank_transfer" }, expiration_time: "PT30M" }],
      },
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    console.error("mp criar pedido", res.status, JSON.stringify(data)?.slice(0, 500));
    return { error: "Não consegui gerar o Pix agora. Tente de novo em instantes." };
  }
  const pm = data.transactions?.payments?.[0]?.payment_method ?? {};
  if (!data.id || !pm.qr_code) {
    console.error("mp pedido sem qr", JSON.stringify(data).slice(0, 500));
    return { error: "Não consegui gerar o Pix agora. Tente de novo em instantes." };
  }
  return { orderId: data.id, qrCode: pm.qr_code, qrCodeBase64: pm.qr_code_base64 ?? "", ticketUrl: pm.ticket_url ?? "" };
}

export type OrderInfo = { state: OrderState; ref: string | null; email: string | null };

export async function getOrder(orderId: string, amount: string = PRICE): Promise<OrderInfo> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(orderId)) return { state: "erro", ref: null, email: null };
  const res = await fetch(`${API}/${orderId}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    console.error("mp consultar pedido", res.status);
    return { state: "erro", ref: null, email: null };
  }
  const ref = typeof data.external_reference === "string" ? data.external_reference : null;
  const email = validEmail(data.payer?.email) ? data.payer.email : null;
  const paid =
    data.status === "processed" &&
    (data.status_detail === "accredited" || data.status_detail === "partially_refunded") &&
    (data.total_amount === amount || (LEGACY_PRICES[amount] ?? []).includes(data.total_amount));
  if (paid) return { state: "pago", ref, email };
  if (data.status_detail === "expired") return { state: "expirado", ref, email };
  if (data.status === "canceled" || data.status === "failed" || data.status === "refunded") return { state: "cancelado", ref, email };
  return { state: "pendente", ref, email };
}

export function validEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}

/**
 * Confere a assinatura do webhook (x-signature = "ts=...,v1=..."):
 * HMAC-SHA256 do texto "id:{data.id};request-id:{x-request-id};ts:{ts};" com a assinatura secreta.
 */
export function validWebhookSignature(sigHeader: string | null, requestId: string | null, dataId: string, secret: string) {
  if (!sigHeader || !dataId) return false;
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => kv.trim().split("=", 2) as [string, string]),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const expected = Buffer.from(v1.toLowerCase(), "hex");
  // O Mercado Pago orienta usar o id em minúsculas; aceitamos as duas formas.
  for (const id of new Set([dataId.toLowerCase(), dataId])) {
    let manifest = `id:${id};`;
    if (requestId) manifest += `request-id:${requestId};`;
    manifest += `ts:${ts};`;
    const got = createHmac("sha256", secret).update(manifest).digest();
    if (got.length === expected.length && timingSafeEqual(got, expected)) return true;
  }
  return false;
}
