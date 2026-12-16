import { askClaudeJson } from "@/lib/claude";
import { BONUS_SCHEMA, BONUS_SYSTEM_PROMPT, bonusUserText } from "@/lib/bonus-question";
import { parseQuestion } from "@/lib/full-reading";
import { loadReading, saveReading } from "@/lib/saved-reading";

export const maxDuration = 60;

// Pergunta bônus: só para quem já tem a leitura completa guardada (ou seja, pagou). Uma por leitura.
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "Indisponível agora. Tente mais tarde." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const question = parseQuestion(body.question);
  if (!question) return Response.json({ error: "Escreva a sua pergunta." }, { status: 400 });

  const saved = await loadReading(orderId);
  if (!saved) return Response.json({ error: "Não achei a sua leitura. Ela fica guardada por 30 dias." }, { status: 404 });

  // Já perguntou: devolve a mesma resposta (o bônus é uma pergunta por leitura).
  if (saved.question && saved.reading.questionAnswer) {
    return Response.json({ question: saved.question, answer: saved.reading.questionAnswer, already: true });
  }

  const r = await askClaudeJson({
    system: BONUS_SYSTEM_PROMPT,
    schema: BONUS_SCHEMA,
    text: bonusUserText(saved.name, saved.reading, question),
    maxTokens: 1200,
    label: "pergunta-bonus",
  });
  const answer =
    r.ok && r.json && typeof (r.json as { answer?: unknown }).answer === "string"
      ? (r.json as { answer: string }).answer.trim().slice(0, 1500)
      : "";
  if (!answer) return Response.json({ error: "Não consegui responder agora. Tente de novo." }, { status: 502 });

  // Guarda junto da leitura: o PDF passa a trazer a pergunta e a resposta.
  await saveReading(orderId, { ...saved, question, reading: { ...saved.reading, questionAnswer: answer } }).catch((e) =>
    console.error("guardar pergunta", (e as Error).message),
  );
  return Response.json({ question, answer });
}
