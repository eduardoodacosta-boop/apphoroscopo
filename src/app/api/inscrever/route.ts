import { OPT_IN_TEXT, saveLead } from "@/lib/leads";
import { validEmail } from "@/lib/mercadopago";
import { cleanName, cleanSign } from "@/lib/combo";
import { storeEnabled } from "@/lib/store";

const SOURCES = ["espera-leitura", "pagamento", "convite", "convidado", "resultado"];

// Inscrição nas dicas e novidades de horóscopo e tarô. Só com o consentimento marcado pela pessoa.
export async function POST(request: Request) {
  if (!storeEnabled()) return Response.json({ error: "Indisponível agora." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!validEmail(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });
  if (body.consent !== true) return Response.json({ error: "Falta a autorização." }, { status: 400 });
  const source = typeof body.source === "string" && SOURCES.includes(body.source) ? body.source : "outro";
  await saveLead({ email, name: cleanName(body.name) || undefined, sign: cleanSign(body.sign), source });
  return Response.json({ ok: true, consentText: OPT_IN_TEXT });
}
