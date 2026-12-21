import Anthropic from "@anthropic-ai/sdk";
import { MODEL } from "./reading";

type Result = { ok: true; json: unknown; inTok: number; outTok: number } | { ok: false; code: string | number };

/** Manda a foto e o texto ao Claude e devolve o JSON no formato pedido. A foto não é gravada em lugar nenhum. */
export async function askClaudeJson(opts: {
  system: string;
  schema: Record<string, unknown>;
  /** Sem foto, a pergunta vai só em texto. */
  photoDataUrl?: string;
  text: string;
  maxTokens: number;
  label: string;
}): Promise<Result> {
  const client = new Anthropic();
  try {
    const msg = await client.messages.create({
      model: MODEL,
      max_tokens: opts.maxTokens,
      system: opts.system,
      output_config: { format: { type: "json_schema", schema: opts.schema } },
      messages: [
        {
          role: "user",
          content: [
            ...(opts.photoDataUrl
              ? [
                  {
                    type: "image" as const,
                    source: {
                      type: "base64" as const,
                      media_type: "image/jpeg" as const,
                      data: opts.photoDataUrl.split(",", 2)[1],
                    },
                  },
                ]
              : []),
            { type: "text" as const, text: opts.text },
          ],
        },
      ],
    });
    const text = msg.content.find((c) => c.type === "text");
    let json: unknown = null;
    try {
      json = text && text.type === "text" ? JSON.parse(text.text) : null;
    } catch {
      json = null;
      console.error(opts.label, "JSON inválido", { stop: msg.stop_reason, outTok: msg.usage.output_tokens });
    }
    console.log(opts.label, { inTok: msg.usage.input_tokens, outTok: msg.usage.output_tokens, stop: msg.stop_reason });
    return { ok: true, json, inTok: msg.usage.input_tokens, outTok: msg.usage.output_tokens };
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    const type =
      e instanceof Anthropic.APIError ? (e.error as { error?: { type?: string } } | undefined)?.error?.type : undefined;
    console.error(`${opts.label} falhou`, status, e instanceof Error ? e.message : e);
    return { ok: false, code: type ?? status ?? "unknown" };
  }
}
