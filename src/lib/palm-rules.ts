// Regras puras de validação da foto da palma. Sem dependência de navegador, para dar para testar.

export type Point = { x: number; y: number };

export const LIMITS = {
  minBrightness: 55,
  maxBrightness: 215,
  minSharpness: 12,
  edgeMargin: 0.02,
  minHandArea: 0.1,
  minOpenFingers: 3,
};

/** Luminância média (0–255) e nitidez (variância do Laplaciano) de uma imagem em tons de cinza. */
export function imageStats(gray: Uint8ClampedArray | number[], width: number, height: number) {
  let sum = 0;
  for (let i = 0; i < gray.length; i++) sum += gray[i];
  const brightness = sum / gray.length;

  let n = 0;
  let mean = 0;
  let m2 = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
      n++;
      const d = lap - mean;
      mean += d / n;
      m2 += d * (lap - mean);
    }
  }
  const sharpness = n > 1 ? m2 / (n - 1) : 0;
  return { brightness, sharpness };
}

export function qualityProblems(stats: { brightness: number; sharpness: number }): string[] {
  const p: string[] = [];
  if (stats.brightness < LIMITS.minBrightness) p.push("A foto está escura. Procure um lugar com mais luz.");
  if (stats.brightness > LIMITS.maxBrightness) p.push("A foto está clara demais. Evite luz direta ou flash na mão.");
  if (stats.sharpness < LIMITS.minSharpness) p.push("A foto está tremida ou desfocada. Apoie o celular e tente de novo.");
  return p;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// Índices do MediaPipe Hands: 0 punho; por dedo [articulação do meio (PIP), ponta].
const FINGERS: [number, number][] = [
  [6, 8],
  [10, 12],
  [14, 16],
  [18, 20],
];

/** Problemas de enquadramento a partir dos 21 pontos de cada mão detectada (coordenadas de 0 a 1). */
export function handProblems(hands: Point[][]): string[] {
  if (hands.length === 0) return ["Não encontrei uma mão na foto. Mostre a palma inteira, aberta, de frente para a câmera."];
  if (hands.length > 1) return ["Apareceu mais de uma mão. Deixe só a mão que você quer ler."];

  const h = hands[0];
  const p: string[] = [];
  const m = LIMITS.edgeMargin;
  if (h.some((pt) => pt.x < m || pt.x > 1 - m || pt.y < m || pt.y > 1 - m)) {
    p.push("Parte da mão ficou fora da foto. Afaste um pouco o celular.");
  }

  const xs = h.map((pt) => pt.x);
  const ys = h.map((pt) => pt.y);
  const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  if (area < LIMITS.minHandArea) p.push("A mão está longe. Aproxime a câmera até a palma ocupar boa parte da foto.");

  const open = FINGERS.filter(([pip, tip]) => dist(h[0], h[tip]) > dist(h[0], h[pip]) * 1.15).length;
  if (open < LIMITS.minOpenFingers) p.push("Abra bem a mão, com os dedos esticados.");

  return p;
}
