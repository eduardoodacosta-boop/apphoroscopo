import { askClaudeJson } from "@/lib/claude";
import {
  PROFILE_SCHEMA,
  PROFILE_SYSTEM,
  RELATIONS,
  cleanName,
  cleanSign,
  newComboId,
  saveCombo,
  validPhoto,
  type Combo,
  type Relation,
} from "@/lib/combo";
import { validEmail } from "@/lib/mercadopago";
import { loadReading } from "@/lib/saved-reading";
import { storeEnabled } from "@/lib/store";

export const maxDuration = 60;

// A pessoa A cria o convite: a mão dela vira uma descrição em texto (a foto não é guardada).
export async function POST(request: Request) {
  if (!storeEnabled() || !process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "A combinação ainda não está ligada." }, { status: 503 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }
  const name = cleanName(body.name);
  if (!name) return Response.json({ error: "Falta o nome." }, { status: 400 });
  if (!RELATIONS.includes(body.relation as Relation)) return Response.json({ error: "Escolha a relação." }, { status: 400 });
  if (body.consent !== true) return Response.json({ error: "Falta a autorização." }, { status: 400 });
  let email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email && !validEmail(email)) return Response.json({ error: "Confira o e-mail." }, { status: 400 });

  const sign = cleanSign(body.sign);
  // Quem já pagou a própria leitura completa: a combinação sai pela diferença para o convidado.
  const paidOrderId = typeof body.paidOrderId === "string" ? body.paidOrderId : "";
  const saved = paidOrderId ? await loadReading(paidOrderId).catch(() => null) : null;
  const paidReading = Boolean(saved);
  // Sem e-mail digitado: usa o do Pix da própria leitura, só para avisar sobre esta combinação.
  if (!email && saved?.pixEmail && validEmail(saved.pixEmail)) email = saved.pixEmail;
  // Caminho rápido: a prévia já trouxe a descrição da mão; não precisa ler a foto de novo.
  const given = typeof body.profile === "string" ? body.profile.trim() : "";
  if (given.length >= 200) {
    const combo: Combo = {
      id: newComboId(),
      createdAt: Date.now(),
      relation: body.relation as Relation,
      a: { name, profile: given.slice(0, 2000), ...(email ? { email } : {}), ...(sign ? { sign } : {}), ...(paidReading ? { paidReading } : {}) },
    };
    await saveCombo(combo);
    return Response.json({ id: combo.id });
  }
  if (!validPhoto(body.photo)) return Response.json({ error: "Foto inválida." }, { status: 400 });

  const r = await askClaudeJson({
    system: PROFILE_SYSTEM,
    schema: PROFILE_SCHEMA,
    photoDataUrl: body.photo,
    text: `Nome: ${name}. Descreva esta mão.`,
    maxTokens: 2500,
    label: "combinacao-perfil",
  });
  const j = r.ok ? (r.json as { isPalm?: boolean; problem?: string; profile?: string } | null) : null;
  if (!j) return Response.json({ error: "Não consegui ler a mão agora. Tente de novo." }, { status: 502 });
  if (j.isPalm === false || !j.profile) {
    return Response.json({ error: j.problem || "Não consegui ver a palma. Tente outra foto." }, { status: 422 });
  }

  const combo: Combo = {
    id: newComboId(),
    createdAt: Date.now(),
    relation: body.relation as Relation,
    a: { name, profile: j.profile.slice(0, 2000), ...(email ? { email } : {}), ...(sign ? { sign } : {}), ...(paidReading ? { paidReading } : {}) },
  };
  await saveCombo(combo);
  return Response.json({ id: combo.id });
}
