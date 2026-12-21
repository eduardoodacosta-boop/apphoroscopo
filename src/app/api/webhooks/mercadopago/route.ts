import { after } from "next/server";
import { COMBO_PRICE, comboPrice, loadCombo, markPaid } from "@/lib/combo";
import { ensureComboFull } from "@/lib/combo-server";
import { sendEmail } from "@/lib/email";
import { storeEnabled } from "@/lib/store";
import { getOrder, validWebhookSignature } from "@/lib/mercadopago";
import { paidEmail } from "@/lib/reading-email";
import { savePayer } from "@/lib/saved-reading";

export const maxDuration = 120;

// Aviso do Mercado Pago quando um pedido muda (evento "Order (Mercado Pago)").
// Não confiamos no conteúdo do aviso: o estado é sempre conferido na API antes de qualquer ação.
export async function POST(request: Request) {
  const url = new URL(request.url);
  let body: { type?: string; action?: string; data?: { id?: unknown } } = {};
  try {
    body = await request.json();
  } catch {
    /* corpo vazio: usamos só a URL */
  }
  const dataId = url.searchParams.get("data.id") ?? (typeof body.data?.id === "string" ? body.data.id : "");
  const type = url.searchParams.get("type") ?? body.type;

  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  if (secret) {
    const ok = validWebhookSignature(
      request.headers.get("x-signature"),
      request.headers.get("x-request-id"),
      dataId,
      secret,
    );
    if (!ok) {
      console.warn("webhook mp: assinatura inválida", dataId);
      return Response.json({ ok: false }, { status: 401 });
    }
  }

  if (type !== "order" || !dataId || !process.env.MP_ACCESS_TOKEN) return Response.json({ ok: true });

  const order = await getOrder(dataId);
  // Pedido de combinação de mãos: confere com o preço dela, marca como paga e gera o texto.
  if (order.ref?.startsWith("uc-")) {
    const id = order.ref.slice(3);
    const c = storeEnabled() ? await loadCombo(id) : null;
    const combo = await getOrder(dataId, c ? comboPrice(c) : COMBO_PRICE);
    if (combo.state === "pago" && storeEnabled()) {
      await markPaid(id, dataId, combo.email);
      if (combo.email) await savePayer({ email: combo.email, orderId: dataId, source: "combinacao" }).catch(() => undefined);
      after(() => ensureComboFull(id));
    }
    return Response.json({ ok: true });
  }
  if (order.state === "pago" && order.email) {
    await savePayer({ email: order.email, orderId: dataId, source: "leitura" }).catch(() => undefined);
    const mail = paidEmail(dataId);
    await sendEmail({ to: order.email, ...mail, idempotencyKey: `pago-${dataId}` });
  }
  // Responder 200 rápido: o Mercado Pago reenvia a cada 15 min se não receber.
  return Response.json({ ok: true });
}
