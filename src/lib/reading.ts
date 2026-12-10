// Prompt, formato e validação da prévia da leitura. Sem dependência do servidor, para dar para testar.

export const MODEL = "claude-sonnet-5-5";

export const TOPICS = ["Amor", "Carreira", "Autoconhecimento", "Família"] as const;
export const HANDS = ["direita", "esquerda"] as const;

export const RELATIONSHIPS = ["Solteiro(a)", "Num relacionamento", "É complicado", "Prefiro não dizer"] as const;
export const MOMENT_OPTIONS = [
  "Começando algo novo",
  "Encerrando um ciclo",
  "Em dúvida entre dois caminhos",
  "Esperando um sinal",
] as const;
export const SIGN_NAMES = [
  "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
  "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes",
] as const;

export type ReadingInput = {
  name: string;
  hand: (typeof HANDS)[number];
  topic: (typeof TOPICS)[number];
  photo: string; // data URL JPEG
  /** Respostas do questionário, opcionais. */
  sign?: string;
  relationship?: string;
  moment?: string;
};

export type Preview = {
  isPalm: boolean;
  problem: string;
  title: string;
  /** A revelação: um insight específico e surpreendente, 2 a 3 frases. */
  hook: string;
  /** Frase que começa a próxima revelação e para no meio. */
  cliffhanger: string;
  /** Quantos sinais a leitura completa cobre ao todo (inclui o revelado). */
  signsTotal: number;
  /** Títulos dos sinais bloqueados; a leitura completa responde cada um. */
  locked: string[];
  /** Descrição objetiva da mão, para combinar com a de outra pessoa sem guardar a foto. */
  profile?: string;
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
  const pick = (v: unknown, list: readonly string[]) => (typeof v === "string" && list.includes(v) ? v : undefined);
  return {
    ok: true,
    value: {
      name,
      hand: b.hand as ReadingInput["hand"],
      topic: b.topic as ReadingInput["topic"],
      photo,
      sign: pick(b.sign, SIGN_NAMES),
      relationship: pick(b.relationship, RELATIONSHIPS),
      moment: pick(b.moment, MOMENT_OPTIONS),
    },
  };
}

export const RULES = `Regras que nunca quebram:
- Nada sobre saúde, doenças, gravidez, morte, tempo de vida ou acidentes. A linha da vida fala de energia e de fases, nunca de quanto tempo a pessoa vai viver.
- Nada de previsões com data, números da sorte, promessas de dinheiro ou de que alguém vai voltar.
- Não conselhos médicos, jurídicos ou financeiros.
- Nada de medo ou urgência para vender.
- Não mencione que você é uma IA nem fale da imagem como "imagem" ou "foto enviada": fale da mão.`;

export const SYSTEM_PROMPT = `Você é a voz do Um Sinal, um site brasileiro de leitura de mão (quiromancia) por foto.
Escreva em português do Brasil, com calor e clareza, como uma quiromante experiente que conversa com a pessoa, sem jargão.

Antes de tudo, confira a imagem:
- Se não for a palma de uma mão humana, aberta e de frente (por exemplo: dorso da mão, mão fechada, objeto, rosto, desenho, várias mãos), marque isPalm = false e explique em uma frase curta e gentil como tirar uma foto melhor. Deixe os outros campos vazios.

Se for uma palma, escreva a PRÉVIA grátis. O objetivo dela é um só: a pessoa sentir que a mão dela foi lida de verdade e ficar com muita vontade de ler o resto.
- Escolha UM traço visível e marcante desta mão (comprimento, curva, profundidade, um cruzamento, o formato da palma ou dos dedos) e transforme em uma revelação específica, surpreendente e acolhedora sobre a pessoa, ligada ao tema escolhido. Nada genérico que serviria para qualquer mão.
- Trate a pessoa pelo primeiro nome uma vez.
- Na tradição, a mão dominante mostra o que a pessoa construiu até aqui.
- A mensagem pode trazer o signo, a situação amorosa e o momento que a pessoa diz viver. Use com sutileza: parta sempre do traço da mão e, no máximo uma vez, ligue-o ao momento ou à situação amorosa, para a pessoa sentir que a mão confirma o que ela está vivendo. Não repita as respostas dela como lista.

${RULES}

Formato da resposta (JSON):
- title: frase curta e marcante sobre esta mão, até 8 palavras. Nada de clichê.
- hook: a revelação, em 2 a 3 frases curtas. Comece pelo que se vê na mão ("Sua linha da cabeça desce em curva…") e termine no que isso diz sobre a pessoa.
- cliffhanger: UMA frase que começa a revelação seguinte, sobre o tema escolhido, e para no meio, sem concluir, terminando em "…". Ela precisa deixar uma pergunta aberta. Exemplo de forma: "E tem um detalhe perto do seu dedo de Júpiter que muda tudo sobre o seu próximo passo na carreira: ele indica que…".
- signsTotal: número inteiro entre 6 e 8: quantos sinais a leitura completa cobre ao todo, contando o já revelado.
- locked: exatamente signsTotal − 1 títulos dos sinais bloqueados. Cada um com até 12 palavras, específico desta mão e do tema, citando um traço concreto (linha, monte, dedo, cruzamento) e despertando curiosidade, como "O que a curva da sua linha do coração diz sobre o próximo amor". O primeiro deles deve ser a continuação do cliffhanger. Nada de medo, saúde ou promessas.
- profile: descrição objetiva desta mão em 100 a 160 palavras, para uso interno (a pessoa não vê): formato da palma e dos dedos e o elemento (terra, ar, fogo ou água); como são as linhas do coração, da cabeça, da vida e do destino (comprimento, curva, profundidade, início e fim, ramificações); os montes mais marcados. Só o que se vê, sem interpretação.`;

export const PREVIEW_SCHEMA = {
  type: "object",
  properties: {
    isPalm: { type: "boolean", description: "true se a imagem mostra uma palma humana aberta e de frente" },
    problem: { type: "string", description: "Se isPalm for false: como tirar uma foto melhor. Senão, vazio." },
    title: { type: "string" },
    hook: { type: "string" },
    cliffhanger: { type: "string" },
    signsTotal: { type: "integer" },
    locked: { type: "array", items: { type: "string" } },
    profile: { type: "string" },
  },
  required: ["isPalm", "problem", "title", "hook", "cliffhanger", "signsTotal", "locked", "profile"],
  additionalProperties: false,
} as const;

export function userText(input: ReadingInput) {
  return [
    `Nome: ${input.name}`,
    `Mão fotografada: ${input.hand} (a mão dominante)`,
    `Tema escolhido: ${input.topic}`,
    input.sign ? `Signo: ${input.sign}` : "",
    input.relationship && input.relationship !== "Prefiro não dizer" ? `Situação amorosa: ${input.relationship}` : "",
    input.moment ? `Momento que diz viver: ${input.moment}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Confere o que o modelo devolveu antes de mandar para a pessoa. */
export function toPreview(raw: unknown): Preview | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const locked = (Array.isArray(r.locked) ? r.locked.map(str).filter(Boolean) : []).slice(0, 7);
  const p: Preview = {
    isPalm: r.isPalm === true,
    problem: str(r.problem),
    title: str(r.title),
    hook: str(r.hook),
    cliffhanger: str(r.cliffhanger),
    signsTotal: locked.length + 1,
    locked,
    profile: str(r.profile).slice(0, 2000) || undefined,
  };
  if (p.isPalm && (!p.title || !p.hook || locked.length < 3)) return null;
  if (!p.isPalm && !p.problem) p.problem = "Não consegui ver bem a palma. Tente de novo com a mão aberta, de frente e com boa luz.";
  return p;
}
