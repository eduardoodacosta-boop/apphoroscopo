import { createHash, randomUUID } from "node:crypto";

// Pagamento por Pix via Orders API do Mercado Pago. Só roda no servidor (usa o Access Token).

export const PRICE = "14.90";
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

export async function createPixOrder(email: string, ref: string): Promise<PixOrder | { error: string }> {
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
      total_amount: PRICE,
      external_reference: ref,
      description: "Um Sinal - leitura de mão completa",
      payer: { email },
      transactions: {
        payments: [{ amount: PRICE, payment_method: { id: "pix", type: "bank_transfer" }, expiration_time: "PT30M" }],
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

export async function getOrder(orderId: string): Promise<{ state: OrderState; ref: string | null }> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(orderId)) return { state: "erro", ref: null };
  const res = await fetch(`${API}/${orderId}`, {
    headers: { Authorization: `Bearer ${token()}` },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    console.error("mp consultar pedido", res.status);
    return { state: "erro", ref: null };
  }
  const ref = typeof data.external_reference === "string" ? data.external_reference : null;
  const paid =
    data.status === "processed" &&
    (data.status_detail === "accredited" || data.status_detail === "partially_refunded") &&
    data.total_amount === PRICE;
  if (paid) return { state: "pago", ref };
  if (data.status_detail === "expired") return { state: "expirado", ref };
  if (data.status === "canceled" || data.status === "failed" || data.status === "refunded") return { state: "cancelado", ref };
  return { state: "pendente", ref };
}

export function validEmail(v: unknown): v is string {
  return typeof v === "string" && v.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}
