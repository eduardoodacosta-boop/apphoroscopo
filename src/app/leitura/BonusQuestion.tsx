"use client";

import { useState } from "react";
import { track } from "@/lib/track";

// Bônus para quem pagou e leu até o fim: uma pergunta que a mão responde.

const EXAMPLES = [
  "Estou no caminho certo na minha carreira?",
  "O que preciso entender sobre o amor agora?",
  "Devo seguir com a mudança que estou planejando?",
];

type State =
  | { s: "idle" }
  | { s: "loading" }
  | { s: "done"; question: string; answer: string }
  | { s: "error"; message: string };

export function BonusQuestion({ orderId, name }: { orderId: string; name: string }) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState<State>({ s: "idle" });
  const first = name.split(" ")[0];

  async function ask() {
    setSt({ s: "loading" });
    try {
      const res = await fetch("/api/pergunta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, question: q.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.answer) {
        setSt({ s: "error", message: data?.error ?? "Não consegui responder agora. Tente de novo." });
        return;
      }
      setSt({ s: "done", question: data.question, answer: data.answer });
      track("pergunta");
    } catch {
      setSt({ s: "error", message: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  return (
    <section className="reveal-in mt-12 rounded-3xl border border-gold/60 bg-card p-5 sm:p-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-gold">🎁 Bônus</p>
      {st.s !== "done" ? (
        <>
          <h3 className="mt-2 font-serif text-[1.6rem] leading-tight">
            {first}, você leu até aqui. Faça uma pergunta à sua mão.
          </h3>
          <p className="mt-2 text-muted">
            Presente para quem chegou ao fim: a gente responde com base no que a sua mão mostrou. Uma pergunta por leitura.
          </p>
          <textarea
            value={q}
            maxLength={160}
            rows={3}
            onChange={(e) => setQ(e.target.value)}
            placeholder={EXAMPLES[0]}
            disabled={st.s === "loading"}
            className="mt-4 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-lg outline-none focus:border-henna"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setQ(e)}
                className="rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-henna"
              >
                {e}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={q.trim().length < 3 || st.s === "loading"}
            onClick={() => void ask()}
            className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {st.s === "loading" ? "Lendo a sua mão de novo…" : "Perguntar à minha mão"}
          </button>
          {st.s === "error" && <p className="mt-3 text-bad">{st.message}</p>}
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">Você perguntou</p>
          <p className="mt-1 font-serif text-xl leading-snug">&ldquo;{st.question}&rdquo;</p>
          <p className="mt-4 text-[1.0625rem] leading-relaxed">{st.answer}</p>
          <p className="mt-4 text-sm text-muted">A resposta também entra no PDF da sua leitura.</p>
        </>
      )}
    </section>
  );
}
