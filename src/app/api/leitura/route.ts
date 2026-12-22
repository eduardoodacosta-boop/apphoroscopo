import { askClaudeJson } from "@/lib/claude";
import { fromPreview, savePreview } from "@/lib/preview-email";
import { PREVIEW_SCHEMA, SYSTEM_PROMPT, parseInput, toPreview, userText } from "@/lib/reading";

export const maxDuration = 120;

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

  // Uma segunda tentativa automática se a resposta vier incompleta (a pessoa não precisa tocar em nada).
  let lastCode: string | number = "unknown";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const r = await askClaudeJson({
      system: SYSTEM_PROMPT,
      schema: PREVIEW_SCHEMA,
      photoDataUrl: input.photo,
      text: userText(input),
      maxTokens: 4500,
      label: attempt === 1 ? "previa" : "previa-2",
    });
    if (!r.ok) {
      lastCode = r.code;
      continue;
    }
    const preview = toPreview(r.json);
    if (preview) {
      const previewId = preview.isPalm
        ? await savePreview(fromPreview(input.name, input.topic, preview)).catch(() => null)
        : null;
      return Response.json({ ...preview, previewId: previewId ?? undefined });
    }
    console.error("previa incompleta", { attempt, outTok: r.outTok, temJson: r.json !== null });
  }
  return Response.json(
    { error: "Não consegui fazer a leitura agora. Tente de novo em instantes.", code: lastCode },
    { status: 502 },
  );
}
