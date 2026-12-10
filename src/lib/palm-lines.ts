// Traça as quatro linhas principais sobre a foto, a partir dos 21 pontos do MediaPipe Hands.
// É um mapa ilustrativo ancorado na anatomia da mão da pessoa (pulso, base dos dedos, polegar),
// não uma detecção dos vincos da pele.

type P = { x: number; y: number };

export type PalmLines = { coracao: string; cabeca: string; vida: string; destino: string };

const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: P, b: P): P => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a: P, k: number): P => ({ x: a.x * k, y: a.y * k });
const lerp = (a: P, b: P, t: number): P => add(a, mul(sub(b, a), t));

/**
 * @param lm pontos normalizados (0 a 1)
 * @param w largura da foto em pixels
 * @param h altura da foto em pixels
 * @returns caminhos SVG em pixels da foto, ou null se os pontos não servirem
 */
export function palmLines(lm: P[] | undefined, w: number, h: number): PalmLines | null {
  if (!lm || lm.length < 21) return null;
  const px = (p: P): P => ({ x: p.x * w, y: p.y * h });
  const wrist = px(lm[0]);
  const thumbBase = px(lm[1]);
  const thumbMcp = px(lm[2]);
  const indexMcp = px(lm[5]);
  const middleMcp = px(lm[9]);
  const ringMcp = px(lm[13]);
  const pinkyMcp = px(lm[17]);

  // Eixos da palma: "acima" vai do pulso à base do dedo médio; "lado" vai do indicador ao mínimo.
  const up = sub(middleMcp, wrist);
  const side = sub(pinkyMcp, indexMcp);
  if (Math.hypot(up.x, up.y) < 20 || Math.hypot(side.x, side.y) < 10) return null;
  const down = (p: P, k: number) => add(p, mul(up, -k));
  const out = (p: P, k: number) => add(p, mul(side, k));

  const f = (n: number) => n.toFixed(1);
  const q = (a: P, c: P, b: P) => `M${f(a.x)} ${f(a.y)} Q${f(c.x)} ${f(c.y)} ${f(b.x)} ${f(b.y)}`;
  const cub = (a: P, c1: P, c2: P, b: P) =>
    `M${f(a.x)} ${f(a.y)} C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(b.x)} ${f(b.y)}`;

  // Coração: da borda do lado do mínimo, logo abaixo da base dos dedos, até entre indicador e médio.
  const heartA = out(down(pinkyMcp, 0.17), 0.06);
  const heartB = down(lerp(indexMcp, middleMcp, 0.5), 0.13);
  const heartC = down(lerp(ringMcp, middleMcp, 0.3), 0.27);

  // Cabeça e vida nascem juntas entre o polegar e o indicador.
  const start = lerp(indexMcp, thumbMcp, 0.42);
  const headEnd = out(down(lerp(ringMcp, pinkyMcp, 0.5), 0.46), -0.04);
  const headC = down(lerp(middleMcp, ringMcp, 0.4), 0.33);

  // Vida: contorna a base do polegar (monte de Vênus) e desce até perto do pulso.
  const lifeEnd = lerp(wrist, thumbBase, 0.35);
  const lifeC1 = add(down(lerp(indexMcp, middleMcp, 0.2), 0.45), mul(side, 0.05));
  const lifeC2 = add(lerp(wrist, middleMcp, 0.25), mul(side, 0.05));

  // Destino: sobe do meio do pulso em direção ao dedo médio.
  const fateA = add(lerp(wrist, middleMcp, 0.1), mul(side, 0.12));
  const fateB = down(middleMcp, 0.3);
  const fateC = add(lerp(wrist, middleMcp, 0.45), mul(side, 0.18));

  return {
    coracao: q(heartA, heartC, heartB),
    cabeca: q(start, headC, headEnd),
    vida: cub(start, lifeC1, lifeC2, lifeEnd),
    destino: q(fateA, fateC, fateB),
  };
}
