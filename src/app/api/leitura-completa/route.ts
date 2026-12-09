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

  // Provisório: até o pagamento existir, só libera com o código de teste.
  const code = typeof body.access === "string" ? body.access.trim().toLowerCase() : "";
  if (code !== TEST_ACCESS_CODE) return Response.json({ error: "Código inválido." }, { status: 403 });

  const parsed = parseInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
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
