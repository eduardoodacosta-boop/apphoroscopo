// Signo e "momento" informados pela pessoa durante a leitura. Ficam só neste aparelho.

export const SIGNS = [
  { n: "Áries", e: "fogo" },
  { n: "Touro", e: "terra" },
  { n: "Gêmeos", e: "ar" },
  { n: "Câncer", e: "água" },
  { n: "Leão", e: "fogo" },
  { n: "Virgem", e: "terra" },
  { n: "Libra", e: "ar" },
  { n: "Escorpião", e: "água" },
  { n: "Sagitário", e: "fogo" },
  { n: "Capricórnio", e: "terra" },
  { n: "Aquário", e: "ar" },
  { n: "Peixes", e: "água" },
] as const;
export type SignName = (typeof SIGNS)[number]["n"];

/** Pergunta da leitura paga quando o signo já é conhecido. */
export const MOMENTS = [
  "Começando algo novo",
  "Encerrando um ciclo",
  "Em dúvida entre dois caminhos",
  "Esperando um sinal",
] as const;
export type Moment = (typeof MOMENTS)[number];

const KEY = "um-sinal-signo";

export function getSign(): SignName | null {
  try {
    const v = localStorage.getItem(KEY) ?? sessionStorage.getItem("palma-signo");
    return SIGNS.some((s) => s.n === v) ? (v as SignName) : null;
  } catch {
    return null;
  }
}

export function setSign(v: SignName) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    // sem armazenamento: só não lembramos o signo
  }
}
