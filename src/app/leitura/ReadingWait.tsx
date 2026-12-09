"use client";

import { useEffect, useState } from "react";
import { PalmDiagram, type LineId } from "@/components/PalmDiagram";

// Tela de espera enquanto a IA lê a mão: mão sendo "escaneada", etapas da leitura,
// curiosidades de quiromancia e astrologia, e uma pergunta rápida sobre o signo.

export type WaitStage = { label: string; line?: LineId };

const FACTS = [
  "Na quiromancia ocidental, cada monte da palma leva o nome de um astro: Vênus, Júpiter, Saturno, Apolo (o Sol), Mercúrio e Lua.",
  "As mãos são classificadas pelos mesmos quatro elementos da astrologia: terra, ar, fogo e água.",
  "O indicador é o dedo de Júpiter, ligado à ambição e à liderança.",
  "O anelar é o dedo de Apolo, o Sol: criatividade e vontade de brilhar.",
  "O dedo mínimo é o dedo de Mercúrio, o mesmo planeta que rege a comunicação no seu mapa.",
  "O monte de Vênus, na base do polegar, fala de afeto e vitalidade. Vênus também rege o amor no horóscopo.",
  "Na tradição, a mão dominante mostra o que você construiu, e a outra, o que trouxe de nascença.",
];

const SIGNS = [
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

const HAND_BY_ELEMENT: Record<string, string> = {
  fogo: "palma longa e dedos curtos, de quem age por impulso e entusiasmo",
  terra: "palma quadrada e dedos curtos, de quem é prático e constante",
  ar: "palma quadrada e dedos longos, de quem é curioso e comunicativo",
  água: "palma longa e dedos longos, de quem é sensível e intuitivo",
};

function useTicker(count: number, ms: number, loop: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (loop ? (v + 1) % count : Math.min(v + 1, count - 1))), ms);
    return () => clearInterval(id);
  }, [count, ms, loop]);
  return i;
}

export function ReadingWait({ stages, stageMs }: { stages: WaitStage[]; stageMs: number }) {
  const stage = useTicker(stages.length, stageMs, false);
  const fact = useTicker(FACTS.length, 6000, true);
  const [sign, setSign] = useState<(typeof SIGNS)[number] | null>(null);

  return (
    <div className="mt-6" aria-live="polite">
      <PalmDiagram active={stages[stage]?.line} scanning className="mx-auto w-44" />

      <ol className="mx-auto mt-4 max-w-xs space-y-1.5">
        {stages.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-center gap-2 text-sm transition-opacity ${
              i < stage ? "text-muted" : i === stage ? "font-semibold" : "opacity-40"
            }`}
          >
            <span aria-hidden className={`w-4 text-center ${i < stage ? "text-ok" : "text-gold"}`}>
              {i < stage ? "✓" : i === stage ? "✦" : "·"}
            </span>
            {s.label}
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-2xl border border-line bg-card p-5">
        <p className="text-sm text-muted">Você sabia?</p>
        <p key={fact} className="fact-in mt-1 min-h-[4.5rem]">
          {FACTS[fact]}
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-card p-5">
        {!sign ? (
          <>
            <p className="font-semibold">Enquanto isso: qual é o seu signo?</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {SIGNS.map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => {
                    setSign(s);
                    try {
                      sessionStorage.setItem("palma-signo", s.n);
                    } catch {
                      // sem armazenamento: só não lembramos o signo
                    }
                  }}
                  className="rounded-xl border border-line px-2 py-2 text-sm transition hover:border-henna"
                >
                  {s.n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="fact-in">
            <p className="font-semibold">
              {sign.n} é um signo de {sign.e}.
            </p>
            <p className="mt-2 text-muted">
              Na quiromancia, a mão de {sign.e} tem {HAND_BY_ELEMENT[sign.e]}. Na leitura completa, a gente vê se a
              sua mão combina com o seu signo.
            </p>
            <p className="mt-3 text-sm text-muted">Em breve: o seu horóscopo do dia, calculado pelo seu mapa astral.</p>
          </div>
        )}
      </div>
    </div>
  );
}
