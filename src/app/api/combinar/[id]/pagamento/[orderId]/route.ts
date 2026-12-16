import { after } from "next/server";
import { COMBO_PRICE, comboPrice, comboRef, loadCombo, markPaid } from "@/lib/combo";
import { ensureComboFull } from "@/lib/combo-server";
import { getOrder, paymentsEnabled } from "@/lib/mercadopago";
import { storeEnabled } from "@/lib/store";

export const maxDuration = 120;

// A tela consulta o Pix; quando pago (e deste convite), marca a combinação e gera o texto completo.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; orderId: string }> }) {
  if (!paymentsEnabled() || !storeEnabled()) return Response.json({ state: "erro" }, { status: 503 });
  const { id, orderId } = await params;
  const c = await loadCombo(id);
  const order = await getOrder(orderId, c ? comboPrice(c) : COMBO_PRICE);
  if (order.state !== "pago") return Response.json({ state: order.state }, { headers: { "Cache-Control": "no-store" } });
  if (order.ref !== comboRef(id)) return Response.json({ state: "erro" }, { status: 403 });
  await markPaid(id, orderId, order.email);
  after(() => ensureComboFull(id));
  return Response.json({ state: "pago" }, { headers: { "Cache-Control": "no-store" } });
}
