// Leitura completa: o produto pago. Prompt, formato e validação, sem dependência do servidor.
import { RULES, type ReadingInput } from "./reading";

export type FullSection = { heading: string; seen: string; reading: string[] };

export type Sign = { title: string; text: string };

export type FullReading = {
  title: string;
  intro: string;
  /** Resposta a cada sinal prometido como bloqueado na prévia, na mesma ordem. */
  signs: Sign[];
  sections: FullSection[];
  topicTitle: string;
  topic: string[];
  advice: string;
  /** Resposta à pergunta que a pessoa fez depois do Pix (vazia se não perguntou). */
  questionAnswer?: string;
};

export type PreviewContext = { title: string; paragraphs: string[]; locked: string[] };

export const FULL_SYSTEM_PROMPT = `Você é a voz do Um Sinal, um site brasileiro de leitura de mão (quiromancia) por foto.
Escreva em português do Brasil, com calor e clareza, como uma quiromante experiente que conversa com a pessoa, sem jargão.

Você vai escrever a LEITURA COMPLETA, que a pessoa comprou depois de ler uma prévia grátis.
- Ela deve aprofundar a prévia, sem repetir as mesmas frases e sem contradizê-la.
- A prévia prometeu sinais bloqueados (listados na mensagem). Responda CADA um deles, na mesma ordem e com o mesmo título, de forma específica e generosa. O primeiro continua a frase que a prévia deixou no meio. A pessoa pagou por essas respostas: nenhuma pode ficar vaga.
- Baseie cada parte no que dá para ver de fato na mão: comprimento, profundidade, curvatura, ramificações e cruzamentos das linhas; formato da palma e dos dedos; montes mais marcados. Se uma linha não estiver nítida, diga isso com naturalidade e interprete o que se vê.
- Interprete pela tradição da quiromancia ocidental (classificação da mão em terra, ar, fogo e água; montes de Vênus, Júpiter, Saturno, Apolo, Mercúrio e Lua).
- Trate a pessoa pelo primeiro nome duas ou três vezes ao longo do texto.
- Dê valor real: observações específicas, reflexões que a pessoa possa usar na vida, sem frases genéricas que serviriam para qualquer mão.

${RULES}

Formato da resposta (JSON):
- title: frase marcante sobre esta mão, até 10 palavras.
- intro: 2 a 3 frases que resumem a personalidade que a mão mostra.
- signs: um item para cada sinal bloqueado da prévia, na mesma ordem.
  - title: o título do sinal, igual ao da prévia.
  - text: 1 parágrafo de 3 a 5 frases respondendo o sinal, citando o traço da mão.
- sections: exatamente 5 seções, nesta ordem: "Formato da mão", "Linha do coração", "Linha da cabeça", "Linha da vida", "Linha do destino".
  - heading: o nome da seção.
  - seen: uma frase curta descrevendo o que aparece na mão para essa parte.
  - reading: 2 parágrafos de 3 a 4 frases cada.
- topicTitle: título da seção sobre o tema escolhido (ex.: "O que sua mão diz sobre carreira").
- topic: 3 parágrafos ligando tudo ao tema escolhido.
- advice: um conselho final, prático e gentil, em 2 frases.
- questionAnswer: se a pessoa fez uma pergunta, responda-a diretamente em 1 parágrafo de 4 a 6 frases, apoiado em traços concretos da mão. Se a pergunta pedir algo que as regras proíbem (saúde, morte, datas, números, dinheiro garantido, se alguém vai voltar), acolha com gentileza, explique que a mão não responde isso e ofereça o que ela mostra sobre o tema. Sem pergunta: string vazia.`;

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
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          heading: { type: "string" },
          seen: { type: "string" },
          reading: { type: "array", items: { type: "string" } },
        },
        required: ["heading", "seen", "reading"],
        additionalProperties: false,
      },
    },
    topicTitle: { type: "string" },
    topic: { type: "array", items: { type: "string" } },
    advice: { type: "string" },
    questionAnswer: { type: "string" },
  },
  required: ["title", "intro", "signs", "sections", "topicTitle", "topic", "advice", "questionAnswer"],
  additionalProperties: false,
} as const;

export const SIGNS = [
  "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
  "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes",
] as const;

export function parseSign(v: unknown): string | null {
  return typeof v === "string" && (SIGNS as readonly string[]).includes(v) ? v : null;
}

const MOMENT_OPTIONS = ["Começando algo novo", "Encerrando um ciclo", "Em dúvida entre dois caminhos", "Esperando um sinal"];

export function parseMoment(v: unknown): string | null {
  return typeof v === "string" && MOMENT_OPTIONS.includes(v) ? v : null;
}

export function parseQuestion(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const q = v.replace(/\s+/g, " ").trim().slice(0, 160);
  return q.length >= 3 ? q : null;
}

export function fullUserText(
  input: ReadingInput,
  preview: PreviewContext,
  sign: string | null = null,
  moment: string | null = null,
  question: string | null = null,
) {
  return [
    `Nome: ${input.name}`,
    `Mão fotografada: ${input.hand} (a mão dominante)`,
    `Tema escolhido: ${input.topic}`,
    sign
      ? `Signo solar informado: ${sign}. Na seção "Formato da mão", diga em uma ou duas frases se o elemento da mão combina com o elemento desse signo, e o que isso sugere.`
      : "Signo: não informado.",
    moment
      ? `Momento que a pessoa diz estar vivendo: "${moment}". Leve isso em conta na seção do tema e no conselho final, ligando ao que a mão mostra.`
      : "Momento atual: não informado.",
    input.relationship && input.relationship !== "Prefiro não dizer" ? `Situação amorosa: ${input.relationship}` : "",
    question ? `Pergunta da pessoa (responda em questionAnswer): "${question}"` : "Pergunta da pessoa: nenhuma.",
    "",
    "Prévia já entregue:",
    preview.title,
    ...preview.paragraphs,
    "",
    "Sinais bloqueados prometidos na prévia (responda todos, nesta ordem):",
    ...preview.locked.map((t, i) => `${i + 1}. ${t}`),
  ].join("\n");
}

export function parsePreviewContext(v: unknown): PreviewContext | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  if (typeof r.title !== "string" || !Array.isArray(r.paragraphs)) return null;
  const paragraphs = r.paragraphs.filter((p): p is string => typeof p === "string").slice(0, 4).map((p) => p.slice(0, 1200));
  const locked = Array.isArray(r.locked)
    ? r.locked.filter((p): p is string => typeof p === "string").slice(0, 7).map((p) => p.slice(0, 200))
    : [];
  return { title: r.title.slice(0, 200), paragraphs, locked };
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);

/** Confere o que o modelo devolveu antes de mandar para a pessoa. */
export function toFullReading(raw: unknown): FullReading | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sections = Array.isArray(r.sections)
    ? r.sections
        .map((s) => {
          const o = (s ?? {}) as Record<string, unknown>;
          return { heading: str(o.heading), seen: str(o.seen), reading: strs(o.reading) };
        })
        .filter((s) => s.heading && s.reading.length > 0)
    : [];
  const signs = Array.isArray(r.signs)
    ? r.signs
        .map((x) => {
          const o = (x ?? {}) as Record<string, unknown>;
          return { title: str(o.title), text: str(o.text) };
        })
        .filter((x) => x.title && x.text)
    : [];
  const full: FullReading = {
    title: str(r.title),
    intro: str(r.intro),
    signs,
    sections,
    topicTitle: str(r.topicTitle),
    topic: strs(r.topic),
    advice: str(r.advice),
    questionAnswer: str(r.questionAnswer),
  };
  if (!full.title || full.sections.length < 4 || full.topic.length === 0) return null;
  return full;
}
