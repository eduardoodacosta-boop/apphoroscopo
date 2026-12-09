import { askClaudeJson } from "@/lib/claude";
import { PREVIEW_SCHEMA, SYSTEM_PROMPT, parseInput, toPreview, userText } from "@/lib/reading";

export const maxDuration = 60;

// Prévia grátis. A foto só passa por aqui na memória: não é gravada em disco, banco ou log.
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "A leitura ainda não está ligada. Tente de novo mais tarde." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const parsed = parseInput(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const input = parsed.value;

  const r = await askClaudeJson({
    system: SYSTEM_PROMPT,
    schema: PREVIEW_SCHEMA,
    photoDataUrl: input.photo,
    text: userText(input),
    maxTokens: 1200,
    label: "previa",
  });
  if (!r.ok) {
    return Response.json(
      { error: "Não consegui fazer a leitura agora. Tente de novo em instantes.", code: r.code },
      { status: 502 },
    );
  }
  const preview = toPreview(r.json);
  if (!preview) return Response.json({ error: "A leitura não saiu como devia. Tente de novo." }, { status: 502 });
  return Response.json(preview);
}
