import { askClaudeJson } from "@/lib/claude";
import {
  FULL_SCHEMA,
  FULL_SYSTEM_PROMPT,
  fullUserText,
  parseMoment,
  parsePreviewContext,
  parseQuestion,
  parseSign,
  toFullReading,
} from "@/lib/full-reading";
import { getOrder, readingRef } from "@/lib/mercadopago";
import { parseInput } from "@/lib/reading";
import { sendEmail } from "@/lib/email";
import { readingEmail } from "@/lib/reading-email";
import { saveReading } from "@/lib/saved-reading";
import { isTestOrder, validTestCode } from "@/lib/test-mode";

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

  // Só libera com um Pix pago e vinculado a esta mesma foto.
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!orderId) return Response.json({ error: "Falta o pagamento." }, { status: 402 });
  // Modo de teste (código secreto do dono do site): libera sem Pix.
  const testing = isTestOrder(orderId);
  if (testing && !validTestCode(body.testCode)) {
    return Response.json({ error: "Código de teste inválido." }, { status: 403 });
  }
  if (!testing && !process.env.MP_ACCESS_TOKEN) return Response.json({ error: "Pagamento indisponível." }, { status: 503 });
  const order = testing
    ? { state: "pago" as const, ref: readingRef(parsed.value.photo, parsed.value.name, parsed.value.topic), email: null }
    : await getOrder(orderId);
  if (order.state !== "pago") return Response.json({ error: "O pagamento ainda não foi confirmado." }, { status: 402 });
  if (order.ref !== readingRef(parsed.value.photo, parsed.value.name, parsed.value.topic)) {
    return Response.json({ error: "Este pagamento é de outra leitura." }, { status: 403 });
  }
  const preview = parsePreviewContext(body.preview);
  if (!preview) return Response.json({ error: "Falta a prévia." }, { status: 400 });

  const r = await askClaudeJson({
    system: FULL_SYSTEM_PROMPT,
    schema: FULL_SCHEMA,
    photoDataUrl: parsed.value.photo,
    text: fullUserText(
      parsed.value,
      preview,
      parseSign(body.sign) ?? parsed.value.sign ?? null,
      parseMoment(body.moment) ?? parsed.value.moment ?? null,
      parseQuestion(body.question),
    ),
    maxTokens: 8000,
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

  // Guarda o texto da leitura (nunca a foto) por 30 dias, para o PDF e o envio por e-mail.
  const question = parseQuestion(body.question);
  await saveReading(orderId, {
    name: parsed.value.name,
    reading: full,
    question,
    sign: parseSign(body.sign) ?? parsed.value.sign ?? null,
    pixEmail: order.email ?? null,
  }).catch((e) => console.error("guardar leitura", (e as Error).message));

  // Uma cópia da leitura vai para o e-mail informado no Pix (no máximo uma por pedido).
  if (order.email) {
    const mail = readingEmail(parsed.value.name, full);
    await sendEmail({ to: order.email, ...mail, idempotencyKey: `leitura-${orderId}` });
  }
  return Response.json(full);
}
