import { askClaudeJson } from "@/lib/claude";
import {
  PREVIEW_SCHEMA,
  PREVIEW_SYSTEM,
  cleanName,
  cleanSign,
  loadCombo,
  publicView,
  saveCombo,
  toPreview,
  validPhoto,
} from "@/lib/combo";
import { storeEnabled } from "@/lib/store";
import { after } from "next/server";
import { comboPrice } from "@/lib/combo";
import { comboJoinedEmail } from "@/lib/combo-email";
import { sendEmail } from "@/lib/email";

export const maxDuration = 60;

// A pessoa B manda a foto: a mão dela é descrita e cruzada com a de A (a foto não é guardada).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!storeEnabled() || !process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "A combinação ainda não está ligada." }, { status: 503 });
  }
  const { id } = await params;
  const c = await loadCombo(id);
  if (!c) return Response.json({ error: "Esse convite não existe ou já expirou." }, { status: 404 });
  if (c.b) return Response.json({ error: "Essa combinação já foi feita.", view: publicView(c) }, { status: 409 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const name = cleanName(body.name);
  if (!name) return Response.json({ error: "Falta o nome." }, { status: 400 });
  if (body.consent !== true) return Response.json({ error: "Falta a autorização." }, { status: 400 });
  if (!validPhoto(body.photo)) return Response.json({ error: "Foto inválida." }, { status: 400 });

  const sign = cleanSign(body.sign);
  const hand = body.hand === "direita" || body.hand === "esquerda" ? body.hand : undefined;
  const r = await askClaudeJson({
    system: PREVIEW_SYSTEM,
    schema: PREVIEW_SCHEMA,
    photoDataUrl: body.photo,
    text: [
      `Relação: ${c.relation}`,
      `Pessoa 1 (já lida): ${c.a.name}${c.a.sign ? `, signo ${c.a.sign}` : ""}`,
      `Mão de ${c.a.name}: ${c.a.profile}`,
      `Pessoa 2 (a mão desta foto, com quem você fala): ${name}${sign ? `, signo ${sign}` : ""}${hand ? `, mão ${hand} (a dominante)` : ""}`,
    ].join("\n"),
    maxTokens: 3500,
    label: "combinacao-previa",
  });
  const p = r.ok ? toPreview(r.json) : null;
  if (!p) return Response.json({ error: "Não consegui cruzar as mãos agora. Tente de novo." }, { status: 502 });
  if ("isPalm" in p) return Response.json({ error: p.problem }, { status: 422 });

  const { profile, ...preview } = p;
  // Outra pessoa pode ter respondido ao mesmo tempo: quem gravou primeiro vale.
  const again = await loadCombo(id);
  if (again?.b) return Response.json({ error: "Essa combinação já foi feita.", view: publicView(again) }, { status: 409 });
  const updated = { ...c, b: { name, profile: profile.slice(0, 2000), ...(sign ? { sign } : {}), ...(hand ? { hand } : {}) }, preview };
  await saveCombo(updated);
  // Avisa quem convidou que a outra pessoa respondeu (se deixou e-mail ou já pagou a própria leitura).
  if (updated.a.email) {
    const to = updated.a.email;
    const mail = comboJoinedEmail(updated, comboPrice(updated).replace(".", ","));
    after(() => sendEmail({ to, ...mail, idempotencyKey: `combo-b-${id}` }).then(() => undefined));
  }
  return Response.json(publicView(updated));
}
