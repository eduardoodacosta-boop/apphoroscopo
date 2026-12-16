import { randomBytes } from "node:crypto";
import { RULES } from "./reading";
import { redis, TTL_SECONDS } from "./store";

// Combinação de mãos: a pessoa A convida a pessoa B pelo WhatsApp; as duas mãos são lidas e cruzadas.
// Só ficam guardadas descrições em texto de cada mão (nunca a foto), por 30 dias.

export const COMBO_PRICE = "14.90";
/** Quem convida e já pagou a própria leitura completa: o convidado paga só a diferença. */
export const COMBO_UPGRADE_PRICE = "5.90";
export const RELATIONS = ["Amor", "Trabalho", "Amizade", "Família"] as const;
export type Relation = (typeof RELATIONS)[number];

export type ComboPreview = {
  score: number;
  title: string;
  hook: string;
  cliffhanger: string;
  locked: string[];
};

export type ComboFull = {
  title: string;
  intro: string;
  signs: { title: string; text: string }[];
  strengths: string[];
  tensions: string[];
  advice: string;
};

export type Combo = {
  id: string;
  createdAt: number;
  relation: Relation;
  a: { name: string; profile: string; email?: string; sign?: string; paidReading?: boolean };
  b?: { name: string; profile: string; sign?: string; hand?: string };
  preview?: ComboPreview;
  paid?: { orderId: string; email?: string };
  full?: ComboFull;
};

/** O que a página pública da combinação pode mostrar (sem descrições internas nem e-mails). */
export function comboPrice(c: Combo) {
  return c.a.paidReading ? COMBO_UPGRADE_PRICE : COMBO_PRICE;
}

export function publicView(c: Combo) {
  return {
    id: c.id,
    relation: c.relation,
    aName: c.a.name,
    bName: c.b?.name ?? null,
    preview: c.preview ?? null,
    paid: Boolean(c.paid),
    full: c.full ?? null,
    aPaid: Boolean(c.a.paidReading),
    price: comboPrice(c).replace(".", ","),
  };
}

const key = (id: string) => `combo:${id}`;

export function newComboId() {
  return randomBytes(9).toString("base64url");
}

export function validComboId(id: string) {
  return /^[A-Za-z0-9_-]{8,24}$/.test(id);
}

export async function loadCombo(id: string): Promise<Combo | null> {
  if (!validComboId(id)) return null;
  return (await redis().get<Combo>(key(id))) ?? null;
}

export async function saveCombo(c: Combo) {
  // Mantém o prazo de 30 dias contado da criação.
  const left = Math.max(60, TTL_SECONDS - Math.floor((Date.now() - c.createdAt) / 1000));
  await redis().set(key(c.id), c, { ex: left });
}

/** Trava simples para não gerar a combinação completa duas vezes ao mesmo tempo. */
export async function lockCombo(id: string) {
  return (await redis().set(`combo-lock:${id}`, 1, { nx: true, ex: 150 })) === "OK";
}
export async function unlockCombo(id: string) {
  await redis().del(`combo-lock:${id}`);
}

export const comboRef = (id: string) => `uc-${id}`;

// ---------- Prompts ----------

const VOICE = `Você é a voz do Um Sinal, um site brasileiro de leitura de mão (quiromancia) por foto.
Escreva em português do Brasil, com calor e clareza, como uma quiromante experiente, sem jargão.
Interprete pela tradição da quiromancia ocidental (mãos de terra, ar, fogo e água; linhas do coração, da cabeça, da vida e do destino; montes de Vênus, Júpiter, Saturno, Apolo, Mercúrio e Lua).`;

const CHECK = `Antes de tudo, confira a imagem: se não for a palma de uma mão humana, aberta e de frente, marque isPalm = false, explique em uma frase curta e gentil como tirar uma foto melhor e deixe os outros campos vazios.`;

const PROFILE_RULE = `profile: descrição objetiva desta mão em 120 a 180 palavras, para uso interno: formato da palma e dos dedos (e o elemento: terra, ar, fogo ou água), como são as linhas do coração, da cabeça, da vida e do destino (comprimento, curva, profundidade, início e fim, ramificações) e os montes mais marcados. Só o que se vê, sem interpretação e sem dados que identifiquem a pessoa.`;

export const PROFILE_SYSTEM = `${VOICE}

${CHECK}

Se for uma palma, descreva a mão para uma futura combinação com a mão de outra pessoa.
${PROFILE_RULE}`;

export const PROFILE_SCHEMA = {
  type: "object",
  properties: {
    isPalm: { type: "boolean" },
    problem: { type: "string" },
    profile: { type: "string" },
  },
  required: ["isPalm", "problem", "profile"],
  additionalProperties: false,
};

export const PREVIEW_SYSTEM = `${VOICE}

${CHECK}

Se for uma palma, você vai: (1) descrever esta mão e (2) escrever a PRÉVIA grátis da COMBINAÇÃO entre esta mão e a de outra pessoa, cuja descrição vem na mensagem.
O objetivo da prévia: as duas pessoas sentirem que as mãos foram lidas de verdade e quererem muito ver a combinação completa.
Fale DIRETAMENTE com a pessoa desta foto, em segunda pessoa ("a sua linha do coração", "você"), chamando-a pelo primeiro nome uma vez; refira-se à outra pessoa pelo nome ("a mão de Eduardo"). Nunca escreva sobre as duas em terceira pessoa, como se fosse um relatório.
Se a mensagem trouxer os signos, pode citar numa frase se os elementos combinam, sempre partindo das mãos.
- ${PROFILE_RULE}
- score: nota de compatibilidade de 0 a 100 para a relação indicada, coerente com o que as duas mãos mostram. Use números variados e críveis (evite redondos e evite os extremos); quase sempre entre 55 e 94. É entretenimento.
- title: frase marcante sobre o encontro dessas duas mãos, até 9 palavras.
- hook: 2 a 3 frases com UMA revelação específica sobre como as duas mãos se encontram, citando um traço de cada mão e os dois primeiros nomes.
- cliffhanger: 1 frase que começa a contar um ponto de atrito ou um segredo dessa combinação e para no meio, terminando com "…".
- locked: 5 títulos curtos (até 9 palavras) e específicos do que a combinação completa vai revelar; o primeiro continua o cliffhanger.

${RULES}`;

export const PREVIEW_SCHEMA = {
  type: "object",
  properties: {
    isPalm: { type: "boolean" },
    problem: { type: "string" },
    profile: { type: "string" },
    score: { type: "integer" },
    title: { type: "string" },
    hook: { type: "string" },
    cliffhanger: { type: "string" },
    locked: { type: "array", items: { type: "string" } },
  },
  required: ["isPalm", "problem", "profile", "score", "title", "hook", "cliffhanger", "locked"],
  additionalProperties: false,
};

export const FULL_SYSTEM = `${VOICE}

Você vai escrever a COMBINAÇÃO COMPLETA entre duas mãos, que foi comprada depois de uma prévia grátis. As descrições das duas mãos, os nomes, a relação e a prévia vêm na mensagem.
- Aprofunde a prévia sem repetir frases e sem contradizê-la. Mantenha a mesma nota.
- Responda CADA sinal bloqueado da prévia, na mesma ordem e com o mesmo título, de forma específica e generosa; o primeiro continua a frase que a prévia deixou no meio.
- Fale DIRETAMENTE com as duas pessoas, em segunda pessoa do plural ("vocês", "as mãos de vocês"), chamando cada uma pelo primeiro nome quando falar de uma delas ("Mariana, a sua linha do coração…"; "Eduardo, a sua…"). Nunca como relatório em terceira pessoa. Equilibre as duas; sem culpar ninguém.
- Cada afirmação deve se apoiar em traços concretos das duas mãos.

${RULES}

Formato (JSON):
- title: frase marcante sobre essa combinação, até 10 palavras.
- intro: 2 a 3 frases que resumem a dinâmica das duas mãos juntas.
- signs: um item por sinal bloqueado (title igual ao da prévia; text com 3 a 5 frases).
- strengths: 3 parágrafos curtos (2 a 3 frases) sobre onde as duas mãos se completam.
- tensions: 2 parágrafos curtos sobre onde podem se desencontrar e como lidar com isso.
- advice: um conselho final para as duas pessoas, prático e gentil, em 2 frases.`;

export const FULL_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    intro: { type: "string" },
    signs: {
      type: "array",
      items: {
        type: "object",
        properties: { title: { type: "string" }, text: { type: "string" } },
        required: ["title", "text"],
        additionalProperties: false,
      },
    },
    strengths: { type: "array", items: { type: "string" } },
    tensions: { type: "array", items: { type: "string" } },
    advice: { type: "string" },
  },
  required: ["title", "intro", "signs", "strengths", "tensions", "advice"],
  additionalProperties: false,
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

export function toPreview(j: unknown): (ComboPreview & { profile: string }) | { isPalm: false; problem: string } | null {
  if (!j || typeof j !== "object") return null;
  const r = j as Record<string, unknown>;
  if (r.isPalm === false) return { isPalm: false, problem: str(r.problem) || "Não consegui ver a palma. Tente outra foto." };
  const score = Math.round(Number(r.score));
  const locked = strs(r.locked).slice(0, 6);
  const out = {
    profile: str(r.profile),
    score: Number.isFinite(score) ? Math.min(97, Math.max(40, score)) : 72,
    title: str(r.title),
    hook: str(r.hook),
    cliffhanger: str(r.cliffhanger),
    locked,
  };
  if (!out.profile || !out.title || !out.hook || locked.length < 3) return null;
  return out;
}

export function toFull(j: unknown): ComboFull | null {
  if (!j || typeof j !== "object") return null;
  const r = j as Record<string, unknown>;
  const signs = Array.isArray(r.signs)
    ? r.signs
        .map((s) => (s && typeof s === "object" ? { title: str((s as Record<string, unknown>).title), text: str((s as Record<string, unknown>).text) } : null))
        .filter((s): s is { title: string; text: string } => Boolean(s?.title && s.text))
    : [];
  const full = {
    title: str(r.title),
    intro: str(r.intro),
    signs,
    strengths: strs(r.strengths),
    tensions: strs(r.tensions),
    advice: str(r.advice),
  };
  if (!full.title || !full.intro || signs.length < 2 || !full.advice) return null;
  return full;
}

export function fullUserText(c: Combo) {
  return [
    `Relação: ${c.relation}`,
    `Pessoa 1: ${c.a.name}${c.a.sign ? ` (signo: ${c.a.sign})` : ""}`,
    `Mão de ${c.a.name}: ${c.a.profile}`,
    `Pessoa 2: ${c.b!.name}${c.b!.sign ? ` (signo: ${c.b!.sign})` : ""}`,
    `Mão de ${c.b!.name}: ${c.b!.profile}`,
    "",
    "Prévia já entregue:",
    `Nota: ${c.preview!.score}`,
    c.preview!.title,
    c.preview!.hook,
    c.preview!.cliffhanger,
    "",
    "Sinais bloqueados prometidos (responda todos, nesta ordem):",
    ...c.preview!.locked.map((t, i) => `${i + 1}. ${t}`),
  ].join("\n");
}

export function cleanName(v: unknown) {
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 40) : "";
}

export function validPhoto(v: unknown): v is string {
  return typeof v === "string" && v.startsWith("data:image/jpeg;base64,") && v.length <= 3_000_000;
}

export async function markPaid(id: string, orderId: string, email: string | null) {
  const c = await loadCombo(id);
  if (c && !c.paid) await saveCombo({ ...c, paid: { orderId, ...(email ? { email } : {}) } });
}

export const SIGN_LIST = [
  "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
  "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes",
];
export const cleanSign = (v: unknown) => (typeof v === "string" && SIGN_LIST.includes(v) ? v : undefined);
