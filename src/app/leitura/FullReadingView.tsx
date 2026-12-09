"use client";

import { useState } from "react";
import type { FullReading } from "@/lib/full-reading";

function asText(r: FullReading) {
  return [
    r.title,
    "",
    r.intro,
    ...r.sections.flatMap((s) => ["", s.heading.toUpperCase(), s.seen, ...s.reading]),
    "",
    r.topicTitle.toUpperCase(),
    ...r.topic,
    "",
    r.advice,
  ].join("\n");
}

export function FullReadingView({ reading }: { reading: FullReading }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText(reading));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="mt-8">
      <p className="text-sm text-muted">Sua leitura completa</p>
      <h2 className="mt-1 font-serif text-3xl leading-tight">{reading.title}</h2>
      <p className="mt-4 text-lg leading-relaxed">{reading.intro}</p>

      {reading.sections.map((s) => (
        <section key={s.heading} className="mt-10 border-t border-line pt-6">
          <h3 className="font-serif text-2xl">{s.heading}</h3>
          <p className="mt-2 text-sm text-gold">{s.seen}</p>
          <div className="mt-3 space-y-3 text-lg leading-relaxed">
            {s.reading.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>
      ))}

      <section className="mt-10 border-t border-line pt-6">
        <h3 className="font-serif text-2xl">{reading.topicTitle}</h3>
        <div className="mt-3 space-y-3 text-lg leading-relaxed">
          {reading.topic.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </section>

      <aside className="mt-10 rounded-2xl border border-gold bg-card p-5">
        <p className="font-serif text-xl">Um conselho da sua mão</p>
        <p className="mt-2 text-lg leading-relaxed">{reading.advice}</p>
      </aside>

      <button
        type="button"
        onClick={copy}
        className="mt-8 inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-4 text-lg font-semibold transition hover:border-muted"
      >
        {copied ? "Leitura copiada" : "Copiar a leitura"}
      </button>
      <p className="mt-6 text-sm text-muted">
        Leitura de entretenimento e autoconhecimento, escrita por inteligência artificial a partir dos traços da sua mão.
        Não substitui orientação médica, psicológica, jurídica ou financeira.
      </p>
    </article>
  );
}
