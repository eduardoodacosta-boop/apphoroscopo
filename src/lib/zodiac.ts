import { SIGNS, type SignName } from "./sign";

// Signo solar pela data de nascimento (datas tradicionais de entrada de cada signo).
const STARTS: [number, number, SignName][] = [
  [1, 20, "Aquário"],
  [2, 19, "Peixes"],
  [3, 21, "Áries"],
  [4, 20, "Touro"],
  [5, 21, "Gêmeos"],
  [6, 21, "Câncer"],
  [7, 23, "Leão"],
  [8, 23, "Virgem"],
  [9, 23, "Libra"],
  [10, 23, "Escorpião"],
  [11, 22, "Sagitário"],
  [12, 22, "Capricórnio"],
];

export function signFromDate(month: number, day: number): SignName {
  let sign: SignName = "Capricórnio";
  for (const [m, d, s] of STARTS) if (month > m || (month === m && day >= d)) sign = s;
  return sign;
}

export const SIGN_GLYPH: Record<SignName, string> = {
  Áries: "♈\uFE0E", Touro: "♉\uFE0E", Gêmeos: "♊\uFE0E", Câncer: "♋\uFE0E", Leão: "♌\uFE0E", Virgem: "♍\uFE0E",
  Libra: "♎\uFE0E", Escorpião: "♏\uFE0E", Sagitário: "♐\uFE0E", Capricórnio: "♑\uFE0E", Aquário: "♒\uFE0E", Peixes: "♓\uFE0E",
};

export const elementOf = (s: SignName) => SIGNS.find((x) => x.n === s)!.e;
