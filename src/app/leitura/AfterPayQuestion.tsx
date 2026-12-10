"use client";

import { MOMENTS, SIGNS, setSign, type Moment, type SignName } from "@/lib/sign";

// Logo depois do Pix, uma pergunta para personalizar a leitura completa.
// Se a pessoa já disse o signo na prévia, a pergunta é outra: o momento que ela vive.

export function AfterPayQuestion({
  name,
  knownSign,
  onAnswer,
}: {
  name: string;
  knownSign: SignName | null;
  onAnswer: (a: { sign?: SignName; moment?: Moment }) => void;
}) {
  const opt =
    "rounded-xl border border-line px-3 py-3 text-left transition hover:border-henna focus-visible:border-henna";
  return (
    <div className="fact-in mt-5">
      <p className="text-sm font-semibold text-ok">✓ Pagamento confirmado</p>
      {knownSign ? (
        <>
          <p className="mt-3 font-serif text-xl">{name}, uma última pergunta antes de abrir a sua mão:</p>
          <p className="mt-1 text-muted">Como você descreveria o momento que está vivendo?</p>
          <div className="mt-4 grid gap-2">
            {MOMENTS.map((m) => (
              <button key={m} type="button" className={opt} onClick={() => onAnswer({ moment: m })}>
                {m}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 font-serif text-xl">{name}, antes de abrir a sua mão: qual é o seu signo?</p>
          <p className="mt-1 text-muted">A leitura vai comparar o elemento da sua mão com o do seu signo.</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {SIGNS.map((s) => (
              <button
                key={s.n}
                type="button"
                className={`${opt} text-center text-sm`}
                onClick={() => {
                  setSign(s.n);
                  onAnswer({ sign: s.n });
                }}
              >
                {s.n}
              </button>
            ))}
          </div>
        </>
      )}
      <button type="button" className="mt-4 w-full text-center text-sm text-muted underline" onClick={() => onAnswer({})}>
        Pular e abrir a leitura
      </button>
    </div>
  );
}
