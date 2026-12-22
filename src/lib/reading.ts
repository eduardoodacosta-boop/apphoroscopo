// Prompt, formato e validação da prévia da leitura. Sem dependência do servidor, para dar para testar.
import { measuresText, parseMeasures, type HandMeasures } from "./palm-measure";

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
  /** Medidas feitas no navegador pelos pontos do detector de mão. */
  measures?: HandMeasures;
};

export type Evidence = { see: string; term: string; means: string };

export type Preview = {
  isPalm: boolean;
  problem: string;
  title: string;
  /** O sinal mais forte desta mão: um traço que a pessoa confere agora e o que ele revela. */
  wow?: { see: string; reveal: string };
  /** O que se vê nas linhas, para a pessoa conferir na própria mão. */
  evidence?: Evidence[];
  /** A interpretação: junta as observações e conclui algo específico, 3 frases. */
  hook: string;
  /** Frase que começa a próxima revelação e para no meio. */
  cliffhanger: string;
  /** Quantos sinais a leitura completa cobre ao todo (inclui o revelado). */
  signsTotal: number;
  /** Títulos dos sinais bloqueados; a leitura completa responde cada um. */
  locked: string[];
  /** Descrição objetiva da mão, para combinar com a de outra pessoa sem guardar a foto. */
  profile?: string;
  /** Id da prévia guardada (texto, 7 dias) para mandar por e-mail. */
  previewId?: string;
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
      measures: parseMeasures(b.measures) ?? undefined,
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
Você escreve como uma quiromante experiente e séria: técnica, precisa e calorosa. Nada de tom de vidente, nada de mistério forçado.
Escreva em português do Brasil, claro e sem jargão solto: quando usar um termo técnico (monte de Vênus, dedo de Júpiter, linha simiesca), explique em poucas palavras.

Antes de tudo, confira a imagem:
- Se não for a palma de uma mão humana, aberta e de frente (por exemplo: dorso da mão, mão fechada, objeto, rosto, desenho, várias mãos), marque isPalm = false e explique em uma frase curta e gentil como tirar uma foto melhor. Deixe os outros campos vazios.

Se for uma palma, escreva a PRÉVIA grátis. A pessoa precisa terminar a prévia pensando: "isso foi lido na MINHA mão, não é horóscopo genérico". Por isso:
- PROVA ANTES DE INTERPRETAÇÃO. Primeiro mostre o que se vê na mão, de um jeito que a pessoa consiga conferir olhando para a própria palma agora. Só depois diga o que isso significa.
- Use só traços grandes e nítidos na foto, que a pessoa enxerga sem lupa: onde cada linha começa e termina (embaixo de qual dedo), se a linha da cabeça começa colada ou separada da linha da vida, se a linha do coração é reta ou curva, se a linha do destino aparece ou não, a profundidade relativa das linhas, os montes mais cheios. Se algo não estiver nítido, não afirme.
- A mensagem traz medidas feitas na foto pelo detector de mão. Elas já aparecem para a pessoa: nunca as contradiga e não as repita como lista; se fizer sentido, ligue uma delas a uma linha.
- Interprete pela quiromancia ocidental clássica (Cheiro, William Benham): elementos da mão (terra, ar, fogo, água), montes (Vênus, Júpiter, Saturno, Apolo, Mercúrio, Lua) e as quatro linhas principais. Pode citar a tradição ("Na quiromancia clássica…").
- Seja específico desta mão. Proibido o que serviria para qualquer pessoa ("você é forte mas sensível", "às vezes duvida de si").
- Trate a pessoa pelo primeiro nome uma vez.
- Na tradição, a mão dominante mostra o que a pessoa construiu até aqui.
- A mensagem pode trazer o signo, a situação amorosa e o momento que a pessoa diz viver. Use com sutileza: parta sempre do traço da mão e, no máximo uma vez, ligue-o ao momento ou à situação amorosa. Não repita as respostas dela como lista.
- Sem exageros de venda: nada de "muda tudo", "segredo", "revelação chocante", "você não vai acreditar", reticências dramáticas em todo lugar.

${RULES}

Formato da resposta (JSON):
- title: frase curta e sóbria sobre esta mão, até 8 palavras. Nada de clichê.
- wow: O SINAL MAIS FORTE desta mão. É a primeira coisa que a pessoa lê e precisa fazê-la pensar "como sabe disso?". Escolha, entre os traços clássicos que quase todo mundo reconhece na própria palma, o mais marcante e nítido NESTA mão: a linha da cabeça começando colada ou separada da linha da vida; onde termina a linha do coração (embaixo do indicador, do médio ou entre os dois); cabeça e coração fundidas numa linha só (linha simiesca); linha do destino forte, fraca ou ausente; o anelar maior ou menor que o indicador (só se vier nas medidas).
  - see: o traço, em uma frase que a pessoa confere agora olhando a própria palma, começando por "Sua…" ou "Na sua palma…". Até 16 palavras.
  - reveal: 2 frases curtas (até 20 palavras cada) com o que a tradição diz desse traço, traduzido num comportamento concreto do dia a dia desta pessoa (como ela decide, ama, reage a uma crise), ligado ao tema escolhido quando fizer sentido. Pode começar com "Você provavelmente já percebeu que…". Nada de genérico, nada de previsão.
- evidence: exatamente 3 observações das linhas desta mão, as mais nítidas na foto.
  - see: o que se vê, em uma frase que a pessoa confere na própria mão, começando por "Sua linha…" ou "Na sua palma…" e dizendo onde (ex.: "Sua linha do coração termina entre o indicador e o dedo médio."). Até 18 palavras.
  - term: o nome técnico na quiromancia, em até 6 palavras (ex.: "Linha do coração curva, em Júpiter").
  - means: o que a tradição diz desse traço, em 1 frase de até 22 palavras, específica.
- hook: a interpretação, em 2 frases curtas, sem repetir o wow. Junte duas observações (ou uma observação e uma medida) e conclua algo específico sobre a pessoa, ligado ao tema escolhido.
- cliffhanger: UMA frase que começa a interpretação do próximo sinal, sobre o tema escolhido, citando um traço concreto, e para no meio, terminando em "…". Natural, sem exagero. Exemplo de forma: "No seu monte de Júpiter há uma pequena linha cruzando a base do indicador, e na carreira ela costuma indicar…".
- signsTotal: número inteiro entre 6 e 8: quantos sinais a leitura completa cobre ao todo, contando o já revelado.
- locked: exatamente signsTotal − 1 títulos dos sinais bloqueados. Cada um com até 12 palavras, específico desta mão e do tema, citando um traço concreto (linha, monte, dedo, cruzamento), em tom sóbrio, como "A curva da sua linha do coração e o próximo relacionamento". O primeiro deles deve ser a continuação do cliffhanger. Nada de medo, saúde ou promessas.
- profile: descrição objetiva desta mão em 100 a 160 palavras, para uso interno (a pessoa não vê): formato da palma e dos dedos e o elemento (terra, ar, fogo ou água); como são as linhas do coração, da cabeça, da vida e do destino (comprimento, curva, profundidade, início e fim, ramificações); os montes mais marcados. Só o que se vê, sem interpretação.`;

export const PREVIEW_SCHEMA = {
  type: "object",
  properties: {
    isPalm: { type: "boolean", description: "true se a imagem mostra uma palma humana aberta e de frente" },
    problem: { type: "string", description: "Se isPalm for false: como tirar uma foto melhor. Senão, vazio." },
    title: { type: "string" },
    wow: {
      type: "object",
      properties: { see: { type: "string" }, reveal: { type: "string" } },
      required: ["see", "reveal"],
      additionalProperties: false,
    },
    evidence: {
      type: "array",
      items: {
        type: "object",
        properties: { see: { type: "string" }, term: { type: "string" }, means: { type: "string" } },
        required: ["see", "term", "means"],
        additionalProperties: false,
      },
    },
    hook: { type: "string" },
    cliffhanger: { type: "string" },
    signsTotal: { type: "integer" },
    locked: { type: "array", items: { type: "string" } },
    profile: { type: "string" },
  },
  required: ["isPalm", "problem", "title", "wow", "evidence", "hook", "cliffhanger", "signsTotal", "locked", "profile"],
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
    "",
    measuresText(input.measures ?? null),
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
    wow: (() => {
      const w = (r.wow ?? {}) as Record<string, unknown>;
      const see = str(w.see), reveal = str(w.reveal);
      return see && reveal ? { see, reveal } : undefined;
    })(),
    evidence: (Array.isArray(r.evidence) ? r.evidence : [])
      .map((e) => {
        const o = (e ?? {}) as Record<string, unknown>;
        return { see: str(o.see), term: str(o.term), means: str(o.means) };
      })
      .filter((e) => e.see && e.means)
      .slice(0, 3),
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
