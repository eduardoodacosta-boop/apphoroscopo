import { comboPrice, comboRef, loadCombo } from "@/lib/combo";
import { createPixOrder, paymentsEnabled, validEmail } from "@/lib/mercadopago";
import { storeEnabled } from "@/lib/store";

// Pix da combinação completa: qualquer uma das duas pessoas pode pagar.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!paymentsEnabled() || !storeEnabled()) return Response.json({ error: "Pagamento indisponível." }, { status: 503 });
  const { id } = await params;
  const c = await loadCombo(id);
  if (!c?.b || !c.preview) return Response.json({ error: "A combinação ainda não está pronta." }, { status: 409 });
  if (c.paid) return Response.json({ error: "Essa combinação já foi paga." }, { status: 409 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!validEmail(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });
  const order = await createPixOrder(email, comboRef(id), comboPrice(c), "Um Sinal - combinação de mãos");
  if ("error" in order) return Response.json(order, { status: 502 });
  return Response.json(order);
}
