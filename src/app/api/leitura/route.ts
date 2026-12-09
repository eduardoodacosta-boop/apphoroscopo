import Anthropic from "@anthropic-ai/sdk";
import { MODEL, PREVIEW_TOOL, SYSTEM_PROMPT, parseInput, toPreview, userText } from "@/lib/reading";

export const maxDuration = 60;

// A foto só passa por aqui na memória: não é gravada em disco, banco ou log.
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

  const client = new Anthropic();
  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: 1200,
      system: SYSTEM_PROMPT,
      tools: [PREVIEW_TOOL],
      tool_choice: { type: "tool", name: PREVIEW_TOOL.name },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: "image/jpeg", data: input.photo.split(",", 2)[1] },
            },
            { type: "text", text: userText(input) },
          ],
        },
      ],
    });

    const block = msg.content.find((c) => c.type === "tool_use");
    const preview = block && block.type === "tool_use" ? toPreview(block.input) : null;
    if (!preview) {
      return Response.json({ error: "A leitura não saiu como devia. Tente de novo." }, { status: 502 });
    }
    console.log("leitura", { isPalm: preview.isPalm, inTok: msg.usage.input_tokens, outTok: msg.usage.output_tokens });
    return Response.json(preview);
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    const type =
      e instanceof Anthropic.APIError ? (e.error as { error?: { type?: string } } | undefined)?.error?.type : undefined;
    console.error("leitura falhou", status, e instanceof Error ? e.message : e);
    // code ajuda a diagnosticar (ex.: authentication_error) sem expor nada sensível.
    return Response.json(
      {
        error: "Não consegui fazer a leitura agora. Tente de novo em instantes.",
        code: type ?? status ?? "unknown",
        // TEMPORÁRIO: mensagem da API para diagnóstico; remover antes do lançamento.
        detail: e instanceof Anthropic.APIError ? e.message.slice(0, 300) : undefined,
      },
      { status: 502 },
    );
  }
}
