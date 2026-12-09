import { askClaudeJson } from "@/lib/claude";
import {
  FULL_SCHEMA,
  FULL_SYSTEM_PROMPT,
  TEST_ACCESS_CODE,
  fullUserText,
  parsePreviewContext,
  parseSign,
  toFullReading,
} from "@/lib/full-reading";
import { getOrder, readingRef } from "@/lib/mercadopago";
import { parseInput } from "@/lib/reading";

export const maxDuration = 120;

// Leitura completa (paga). A foto só passa por aqui na memória: não é gravada em disco, banco ou log.
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "A leitura ainda não está ligada. Tente de novo mais tarde." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const parsed = parseInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  // Libera com um Pix pago e vinculado a esta mesma foto, ou (provisório) com o código de teste.
  const code = typeof body.access === "string" ? body.access.trim().toLowerCase() : "";
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (orderId) {
    if (!process.env.MP_ACCESS_TOKEN) return Response.json({ error: "Pagamento indisponível." }, { status: 503 });
    const order = await getOrder(orderId);
    if (order.state !== "pago") return Response.json({ error: "O pagamento ainda não foi confirmado." }, { status: 402 });
    if (order.ref !== readingRef(parsed.value.photo, parsed.value.name, parsed.value.topic)) {
      return Response.json({ error: "Este pagamento é de outra leitura." }, { status: 403 });
    }
  } else if (code !== TEST_ACCESS_CODE) {
    return Response.json({ error: "Código inválido." }, { status: 403 });
  }
  const preview = parsePreviewContext(body.preview);
  if (!preview) return Response.json({ error: "Falta a prévia." }, { status: 400 });

  const r = await askClaudeJson({
    system: FULL_SYSTEM_PROMPT,
    schema: FULL_SCHEMA,
    photoDataUrl: parsed.value.photo,
    text: fullUserText(parsed.value, preview, parseSign(body.sign)),
    maxTokens: 4000,
    label: "leitura-completa",
  });
  if (!r.ok) {
    return Response.json(
      { error: "Não consegui escrever a leitura agora. Tente de novo em instantes.", code: r.code },
      { status: 502 },
    );
  }
  const full = toFullReading(r.json);
  if (!full) return Response.json({ error: "A leitura não saiu como devia. Tente de novo." }, { status: 502 });
  return Response.json(full);
}
