// Bônus depois da leitura completa: uma pergunta por leitura, respondida a partir do que a leitura já viu na mão.
import { RULES } from "./reading";
import type { FullReading } from "./full-reading";

export const BONUS_SYSTEM_PROMPT = `Você é a voz do Um Sinal, um site brasileiro de leitura de mão (quiromancia) por foto.
A pessoa comprou a leitura completa, leu tudo e ganhou de bônus uma pergunta. Responda como uma quiromante experiente e calorosa, em português do Brasil.

- Responda a pergunta de forma direta, em 1 parágrafo de 4 a 6 frases curtas (até 20 palavras cada).
- Apoie a resposta em 1 ou 2 traços concretos da mão que estão na leitura abaixo (linha, monte, dedo, formato). Cite o traço e diga o que ele mostra sobre a pergunta.
- Termine com algo que a pessoa possa fazer ou observar na vida, sem prometer resultado.
- Trate a pessoa pelo primeiro nome uma vez.
- Se a pergunta pedir o que as regras proíbem (saúde, morte, gravidez, datas, números, dinheiro garantido, se alguém vai voltar), acolha com gentileza, diga em uma frase que a mão não responde isso e ofereça o que ela mostra sobre o tema.
- Não invente traços que não estão na leitura.

${RULES}

Formato (JSON): answer (o parágrafo).`;

export const BONUS_SCHEMA = {
  type: "object",
  properties: { answer: { type: "string" } },
  required: ["answer"],
  additionalProperties: false,
};

export function bonusUserText(name: string, reading: FullReading, question: string) {
  const lines = [
    `Primeiro nome: ${name.split(" ")[0]}`,
    `Pergunta: "${question}"`,
    "",
    "Leitura completa já entregue (base para a resposta):",
    `Título: ${reading.title}`,
    reading.intro,
    ...reading.sections.flatMap((s) => [`${s.heading}: ${s.seen}`, ...s.reading]),
    ...reading.signs.map((g) => `${g.title}: ${g.text}`),
    `${reading.topicTitle}: ${reading.topic.join(" ")}`,
  ];
  return lines.join("\n").slice(0, 12000);
}
