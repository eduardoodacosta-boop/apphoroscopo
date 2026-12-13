"use client";

import { useEffect, useState, type ReactNode } from "react";
import { PalmDiagram, type LineId } from "@/components/PalmDiagram";
import { SIGNS, getSign, setSign, type SignName } from "@/lib/sign";
import { EmailOptIn } from "@/components/EmailOptIn";

// Tela de espera enquanto a IA lê a mão: a mão da pessoa sendo lida, as etapas da leitura,
// curiosidades de quiromancia e, na prévia, a pergunta do signo.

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

export function ReadingWait({
  stages,
  stageMs,
  visual,
  askSign = false,
  optIn,
}: {
  stages: WaitStage[];
  stageMs: number;
  /** A mão da pessoa sendo lida; recebe a linha da etapa atual. Sem ela, mostra a mão ilustrada. */
  visual?: (line?: LineId) => ReactNode;
  askSign?: boolean;
  /** Convite para as dicas de horóscopo e tarô por e-mail durante a espera. */
  optIn?: { name?: string; source: string };
}) {
  const stage = useTicker(stages.length, stageMs, false);
  const fact = useTicker(FACTS.length, 6500, true);
  const line = stages[stage]?.line;

  return (
    <div className="mt-6" aria-live="polite">
      {visual ? visual(line) : <PalmDiagram active={line} scanning className="mx-auto w-44" />}

      <ol className="mx-auto mt-5 max-w-xs space-y-1.5">
        {stages.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-center gap-2 text-sm transition-opacity duration-500 ${
              i < stage ? "text-muted" : i === stage ? "font-semibold" : "opacity-40"
            }`}
          >
            <span aria-hidden className={`w-4 text-center ${i < stage ? "text-ok" : "text-gold"}`}>
              {i < stage ? "✓" : i === stage ? <span className="inline-block animate-pulse">✦</span> : "·"}
            </span>
            {s.label}
          </li>
        ))}
      </ol>

      {askSign && <SignQuestion />}
      {optIn && <EmailOptIn name={optIn.name} source={optIn.source} />}

      <div className="mt-4 rounded-2xl border border-line bg-card p-5">
        <p className="text-sm text-muted">Você sabia?</p>
        <p key={fact} className="fact-in mt-1 min-h-[4.5rem]">
          {FACTS[fact]}
        </p>
      </div>
    </div>
  );
}

/** Pergunta do signo, com um instante de "consulta" antes da resposta. */
function SignQuestion() {
  const [sign, setSignState] = useState<(typeof SIGNS)[number] | null>(null);
  const [consulting, setConsulting] = useState(false);

  useEffect(() => {
    const known = getSign();
    if (!known) return;
    // Signo já informado no questionário: um instante de "consulta" e depois a resposta.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignState(SIGNS.find((s) => s.n === known) ?? null);
    setConsulting(true);
    const t = setTimeout(() => setConsulting(false), 3200);
    return () => clearTimeout(t);
  }, []);

  function choose(s: (typeof SIGNS)[number]) {
    setSign(s.n as SignName);
    setSignState(s);
    setConsulting(true);
    setTimeout(() => setConsulting(false), 2600);
  }

  return (
    <div className="mt-6 rounded-2xl border border-line bg-card p-5">
      {!sign ? (
        <>
          <p className="font-semibold">Enquanto isso: qual é o seu signo?</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SIGNS.map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => choose(s)}
                className="rounded-xl border border-line px-2 py-2 text-sm transition hover:border-henna"
              >
                {s.n}
              </button>
            ))}
          </div>
        </>
      ) : consulting ? (
        <div className="fact-in flex items-center gap-3 py-2">
          <span aria-hidden className="inline-block animate-spin text-gold [animation-duration:2.4s]">
            ✦
          </span>
          <p className="text-muted">
            Cruzando {sign.n} com o formato da sua mão…
          </p>
        </div>
      ) : (
        <div className="fact-in">
          <p className="font-semibold">
            {sign.n} é um signo de {sign.e}.
          </p>
          <p className="mt-2 text-muted">
            Na quiromancia, a mão de {sign.e} tem {HAND_BY_ELEMENT[sign.e]}. Na leitura completa, a gente vê se a sua
            mão combina com o seu signo.
          </p>
        </div>
      )}
    </div>
  );
}
