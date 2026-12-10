"use client";

import { useState } from "react";

// Logo depois do Pix: a pessoa escreve a pergunta que quer que a mão responda.
// A leitura completa responde essa pergunta num bloco próprio.

const EXAMPLES = [
  "Estou no caminho certo na minha carreira?",
  "O que preciso entender sobre o amor agora?",
  "Devo seguir com a mudança que estou planejando?",
];

export function AfterPayQuestion({ name, onAnswer }: { name: string; onAnswer: (q?: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <div className="fact-in mt-5">
      <p className="text-sm font-semibold text-ok">✓ Pagamento confirmado</p>
      <p className="mt-3 font-serif text-xl">{name}, que pergunta você quer que a sua mão responda?</p>
      <p className="mt-1 text-muted">Escreva do seu jeito. A leitura completa responde a ela em um trecho só seu.</p>
      <textarea
        value={q}
        maxLength={160}
        rows={3}
        onChange={(e) => setQ(e.target.value)}
        placeholder={EXAMPLES[0]}
        className="mt-4 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-lg outline-none focus:border-henna"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.slice(1).map((e) => (
          <button key={e} type="button" onClick={() => setQ(e)} className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-henna">
            {e}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={q.trim().length < 3}
        onClick={() => onAnswer(q.trim())}
        className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Abrir a minha leitura
      </button>
      <button type="button" className="mt-3 w-full text-center text-sm text-muted underline" onClick={() => onAnswer()}>
        Pular e abrir sem pergunta
      </button>
    </div>
  );
}
