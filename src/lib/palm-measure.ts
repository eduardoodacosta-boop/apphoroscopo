// Medidas da mão a partir dos 21 pontos do detector (MediaPipe Hand Landmarker).
// São medidas de verdade, feitas na foto, que a pessoa consegue conferir na própria mão.
// Sem dependência do navegador: roda no cliente (para mostrar) e no servidor (para validar).

type Pt = { x: number; y: number };

/** Números brutos, todos relativos ao comprimento do dedo médio, para não depender do tamanho da foto. */
export type HandMeasures = {
  /** Altura da ponta do indicador menos a do anelar, ao longo do eixo da mão. > 0: indicador chega mais alto. */
  indexVsRing: number;
  /** Altura da ponta do mindinho menos a da última dobra do anelar. > 0: mindinho passa da dobra. */
  pinkyVsRingJoint: number;
  /** Comprimento do dedo médio dividido pelo comprimento da palma (punho até a base do dedo médio). */
  fingerToPalm: number;
  /** Comprimento da palma dividido pela largura nos nós dos dedos (indicador ao mindinho). */
  palmLengthToWidth: number;
};

const sub = (a: Pt, b: Pt) => ({ x: a.x - b.x, y: a.y - b.y });
const len = (v: Pt) => Math.hypot(v.x, v.y);
const dist = (a: Pt, b: Pt) => len(sub(a, b));
const chain = (p: Pt[], ids: number[]) => ids.slice(1).reduce((s, id, i) => s + dist(p[ids[i]], p[id]), 0);

/** Calcula as medidas. Precisa dos 21 pontos (0 a 1) e do tamanho da foto, para não distorcer a proporção. */
export function measureHand(landmarks: Pt[] | undefined, size: { w: number; h: number } | undefined): HandMeasures | null {
  if (!landmarks || landmarks.length !== 21 || !size) return null;
  const p = landmarks.map((q) => ({ x: q.x * size.w, y: q.y * size.h }));

  const palmLen = dist(p[0], p[9]);
  const middle = chain(p, [9, 10, 11, 12]);
  const width = dist(p[5], p[17]);
  if (palmLen < 20 || middle < 20 || width < 10) return null;

  // Eixo da mão: do punho para a base do dedo médio. "Altura" é a projeção nesse eixo.
  const axis = sub(p[9], p[0]);
  const a = { x: axis.x / palmLen, y: axis.y / palmLen };
  const height = (q: Pt) => (q.x - p[0].x) * a.x + (q.y - p[0].y) * a.y;

  // Dedos dobrados demais deixam as alturas sem sentido.
  const straight = (ids: number[]) => dist(p[ids[0]], p[ids[ids.length - 1]]) / chain(p, ids) > 0.85;
  if (![[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]].every(straight)) return null;

  // Simula os dedos esticados e juntos (como a pessoa confere): altura do nó + comprimento do dedo.
  // Assim os dedos abertos em leque não parecem mais curtos do que são.
  const together = (ids: number[]) => height(p[ids[0]]) + chain(p, ids);
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return {
    indexVsRing: r((together([5, 6, 7, 8]) - together([13, 14, 15, 16])) / middle),
    pinkyVsRingJoint: r((together([17, 18, 19, 20]) - together([13, 14, 15])) / middle),
    fingerToPalm: r(middle / palmLen),
    palmLengthToWidth: r(palmLen / width),
  };
}

/** Valida medidas que vieram do navegador. */
export function parseMeasures(v: unknown): HandMeasures | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const num = (k: string, lo: number, hi: number) => {
    const n = o[k];
    return typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  };
  const m = {
    indexVsRing: num("indexVsRing", -0.6, 0.6),
    pinkyVsRingJoint: num("pinkyVsRingJoint", -0.8, 0.8),
    fingerToPalm: num("fingerToPalm", 0.4, 2.5),
    palmLengthToWidth: num("palmLengthToWidth", 0.6, 3),
  };
  return Object.values(m).every((x) => x !== null) ? (m as HandMeasures) : null;
}

export type MeasureFact = {
  /** O que foi medido, em linguagem simples. */
  fact: string;
  /** Como a pessoa confere na própria mão. */
  check: string;
  /** Nome técnico na quiromancia. */
  term: string;
  /** O significado na tradição. */
  meaning: string;
};

// Faixas: só afirmamos uma diferença quando ela é clara na foto; o resto é "quase igual".
const TIP_MARGIN = 0.05;

export function indexRingFact(m: HandMeasures): MeasureFact {
  const check = "Estique a mão, dedos juntos, e compare onde terminam as pontas do indicador e do anelar.";
  if (m.indexVsRing < -TIP_MARGIN)
    return {
      fact: "Seu anelar é mais longo que o seu indicador.",
      check,
      term: "Dedo de Apolo dominante",
      meaning:
        "Na quiromancia clássica, o anelar é o dedo de Apolo, ligado à expressão e à criatividade; o indicador é o de Júpiter, ligado à ambição. Quando Apolo passa Júpiter, a pessoa se realiza criando e se arriscando, e confia mais no próprio gosto do que na aprovação dos outros.",
    };
  if (m.indexVsRing > TIP_MARGIN)
    return {
      fact: "Seu indicador é mais longo que o seu anelar.",
      check,
      term: "Dedo de Júpiter dominante",
      meaning:
        "Na quiromancia clássica, o indicador é o dedo de Júpiter, ligado à ambição e à liderança; o anelar é o de Apolo, ligado à expressão. Júpiter mais longo indica alguém que gosta de dar direção, assume responsabilidades e se sente bem tomando a frente.",
    };
  return {
    fact: "Seu indicador e seu anelar têm quase a mesma altura.",
    check,
    term: "Júpiter e Apolo em equilíbrio",
    meaning:
      "Na quiromancia clássica, o indicador (Júpiter) fala de ambição e o anelar (Apolo), de expressão. Quando os dois se equilibram, a pessoa sabe liderar sem precisar de palco e brilhar sem precisar mandar.",
  };
}

export function pinkyFact(m: HandMeasures): MeasureFact {
  const check = "Com os dedos juntos, veja até onde a ponta do mindinho chega no anelar.";
  if (m.pinkyVsRingJoint > 0.03)
    return {
      fact: "Seu mindinho passa da última dobra do anelar.",
      check,
      term: "Dedo de Mercúrio longo",
      meaning:
        "O mindinho é o dedo de Mercúrio, ligado à comunicação. Quando ele passa dessa dobra, a tradição vê facilidade com as palavras, poder de convencer e bom faro para negociar.",
    };
  if (m.pinkyVsRingJoint < -0.1)
    return {
      fact: "Seu mindinho termina abaixo da última dobra do anelar.",
      check,
      term: "Dedo de Mercúrio curto",
      meaning:
        "O mindinho é o dedo de Mercúrio, ligado à comunicação. Mais curto, ele indica quem mostra o que sente mais com atitudes do que com discursos, e prefere agir a explicar.",
    };
  return {
    fact: "Seu mindinho chega bem na altura da última dobra do anelar.",
    check,
    term: "Dedo de Mercúrio equilibrado",
    meaning:
      "O mindinho é o dedo de Mercúrio, ligado à comunicação. Nessa altura, a tradição vê alguém que fala com cuidado, escolhe a hora certa e sabe ouvir antes de responder.",
  };
}

export function measureFacts(m: HandMeasures | null): MeasureFact[] {
  return m ? [indexRingFact(m), pinkyFact(m)] : [];
}

/** Texto para o modelo: os fatos já mostrados à pessoa e as proporções brutas, para classificar a mão. */
export function measuresText(m: HandMeasures | null) {
  if (!m) return "Medidas da mão: indisponíveis (o detector não mediu esta foto). Avalie só pelo que vê.";
  const [a, b] = measureFacts(m);
  return [
    "Medidas feitas na foto com os 21 pontos do detector de mão (confiáveis, já mostradas à pessoa; nunca as contradiga):",
    `- ${a.fact} (${a.term})`,
    `- ${b.fact} (${b.term})`,
    "O formato da palma e o tamanho dos dedos você avalia pelo que vê.",
  ].join("\n");
}
