import { after } from "next/server";
import { getOrder, paymentsEnabled } from "@/lib/mercadopago";
import { savePayer } from "@/lib/saved-reading";

// Situação do Pix, consultada pela tela a cada poucos segundos.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!paymentsEnabled()) return Response.json({ state: "erro" }, { status: 503 });
  const { id } = await params;
  const { state, email } = await getOrder(id);
  if (state === "pago" && email) after(() => savePayer({ email, orderId: id, source: "leitura" }).catch(() => undefined));
  return Response.json({ state }, { headers: { "Cache-Control": "no-store" } });
}
