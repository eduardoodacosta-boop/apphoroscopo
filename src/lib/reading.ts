// Prompt, formato e validação da prévia da leitura. Sem dependência do servidor, para dar para testar.

export const MODEL = "claude-sonnet-5-5";

export const TOPICS = ["Amor", "Carreira", "Autoconhecimento", "Família"] as const;
export const HANDS = ["direita", "esquerda"] as const;

export type ReadingInput = {
  name: string;
  hand: (typeof HANDS)[number];
  topic: (typeof TOPICS)[number];
  photo: string; // data URL JPEG
};

export type Preview = {
  isPalm: boolean;
  problem: string;
  title: string;
  paragraphs: string[];
  teaser: string[];
};

export const MAX_PHOTO_CHARS = 3_000_000;

export function parseInput(body: unknown): { ok: true; value: ReadingInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Pedido inválido." };
  const b = body as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 40) : "";
  if (!name) return { ok: false, error: "Falta o nome." };
  if (!HANDS.includes(b.hand as never)) return { ok: false, error: "Mão inválida." };
  if (!TOPICS.includes(b.topic as never)) return { ok: false, error: "Tema inválido." };
  const photo = b.photo;
  if (typeof photo !== "string" || !photo.startsWith("data:image/jpeg;base64,")) {
    return { ok: false, error: "Foto inválida." };
  }
  if (photo.length > MAX_PHOTO_CHARS) return { ok: false, error: "Foto grande demais." };
  return {
    ok: true,
    value: { name, hand: b.hand as ReadingInput["hand"], topic: b.topic as ReadingInput["topic"], photo },
  };
}

export const SYSTEM_PROMPT = `Você é a voz da Palma, um site brasileiro de leitura de mão (quiromancia) por foto.
Escreva em português do Brasil, com calor e clareza, como uma quiromante experiente que conversa com a pessoa, sem jargão.

Antes de tudo, confira a imagem:
- Se não for a palma de uma mão humana, aberta e de frente (por exemplo: dorso da mão, mão fechada, objeto, rosto, desenho, várias mãos), marque isPalm = false e explique em uma frase curta e gentil como tirar uma foto melhor. Deixe os outros campos vazios.

Se for uma palma, escreva a PRÉVIA grátis da leitura:
- Baseie-se no que dá para ver de fato na foto: comprimento, profundidade, curvatura e cruzamentos das linhas do coração, da cabeça e da vida; formato da mão e dos dedos. Cite 2 ou 3 detalhes visíveis, para a pessoa sentir que a leitura é da mão dela.
- Use a tradição da quiromancia para interpretar, ligando ao tema que a pessoa escolheu.
- Trate a pessoa pelo primeiro nome uma vez.
- Lembre que, na tradição, a mão dominante mostra o que a pessoa construiu até aqui.

Regras que nunca quebram:
- Nada sobre saúde, doenças, gravidez, morte, tempo de vida ou acidentes. A linha da vida fala de energia e de fases, nunca de quanto tempo a pessoa vai viver.
- Nada de previsões com data, números da sorte, promessas de dinheiro ou de que alguém vai voltar.
- Não conselhos médicos, jurídicos ou financeiros.
- Nada de medo ou urgência para vender.
- Não mencione que você é uma IA nem fale da imagem como "imagem" ou "foto enviada": fale da mão.

Formato da prévia:
- title: uma frase curta e marcante sobre a mão, até 8 palavras.
- paragraphs: 3 parágrafos de 2 a 4 frases cada (1º: o que a mão mostra à primeira vista; 2º: a linha do coração ou da cabeça, conforme o tema; 3º: uma reflexão útil sobre o tema escolhido).
- teaser: 3 itens curtos (até 10 palavras cada) do que a leitura completa aprofunda, específicos para esta mão e este tema.`;

export const PREVIEW_TOOL = {
  name: "entregar_previa",
  description: "Entrega a prévia da leitura de mão, ou informa que a imagem não serve.",
  input_schema: {
    type: "object" as const,
    properties: {
      isPalm: { type: "boolean", description: "true se a imagem mostra uma palma humana aberta e de frente" },
      problem: { type: "string", description: "Se isPalm for false: como tirar uma foto melhor. Senão, vazio." },
      title: { type: "string" },
      paragraphs: { type: "array", items: { type: "string" } },
      teaser: { type: "array", items: { type: "string" } },
    },
    required: ["isPalm", "problem", "title", "paragraphs", "teaser"],
  },
};

export function userText(input: ReadingInput) {
  return `Nome: ${input.name}\nMão fotografada: ${input.hand} (a mão dominante)\nTema escolhido: ${input.topic}`;
}

/** Confere o que o modelo devolveu antes de mandar para a pessoa. */
export function toPreview(raw: unknown): Preview | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && s.trim() !== "") : []);
  const p: Preview = {
    isPalm: r.isPalm === true,
    problem: typeof r.problem === "string" ? r.problem.trim() : "",
    title: typeof r.title === "string" ? r.title.trim() : "",
    paragraphs: strings(r.paragraphs).slice(0, 4),
    teaser: strings(r.teaser).slice(0, 4),
  };
  if (p.isPalm && (!p.title || p.paragraphs.length < 2)) return null;
  if (!p.isPalm && !p.problem) p.problem = "Não consegui ver bem a palma. Tente de novo com a mão aberta, de frente e com boa luz.";
  return p;
}
