import { createPixOrder, paymentsEnabled, readingRef, validEmail } from "@/lib/mercadopago";
import { parseInput } from "@/lib/reading";

// Gera o Pix da leitura completa. A foto só serve para calcular o vínculo do pedido; não é gravada.
export async function POST(request: Request) {
  if (!paymentsEnabled()) {
    return Response.json({ error: "O pagamento ainda não está ligado." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!validEmail(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });
  const parsed = parseInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const order = await createPixOrder(email, readingRef(parsed.value.photo, parsed.value.name, parsed.value.topic));
  if ("error" in order) return Response.json(order, { status: 502 });
  return Response.json(order);
}
