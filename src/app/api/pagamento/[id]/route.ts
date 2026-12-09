import { getOrder, paymentsEnabled } from "@/lib/mercadopago";

// Situação do Pix, consultada pela tela a cada poucos segundos.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!paymentsEnabled()) return Response.json({ state: "erro" }, { status: 503 });
  const { id } = await params;
  const { state } = await getOrder(id);
  return Response.json({ state }, { headers: { "Cache-Control": "no-store" } });
}
