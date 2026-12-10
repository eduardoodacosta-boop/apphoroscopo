"use client";

import { useState } from "react";
import type { FullReading } from "@/lib/full-reading";
import { PalmDiagram, type LineId } from "@/components/PalmDiagram";

function lineFor(heading: string): LineId | undefined {
  const h = heading.toLowerCase();
  if (h.includes("coração")) return "coracao";
  if (h.includes("cabeça")) return "cabeca";
  if (h.includes("vida")) return "vida";
  if (h.includes("destino")) return "destino";
  return undefined;
}

function asText(r: FullReading) {
  return [
    r.title,
    "",
    r.intro,
    ...(r.questionAnswer ? ["", r.questionAnswer] : []),
    ...r.signs.flatMap((g, i) => ["", `${i + 1}. ${g.title}`, g.text]),
    ...r.sections.flatMap((s) => [
      "",
      s.heading.toUpperCase(),
      s.seen,
      ...s.reading,
    ]),
    "",
    r.topicTitle.toUpperCase(),
    ...r.topic,
    "",
    r.advice,
  ].join("\n");
}

export function FullReadingView({ reading, question }: { reading: FullReading; question?: string | null }) {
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
      <h2 className="mt-1 font-serif text-3xl leading-tight">
        {reading.title}
      </h2>
      <p className="mt-4 text-lg leading-relaxed">{reading.intro}</p>

      {reading.questionAnswer && (
        <section className="mt-8 rounded-2xl border border-gold/40 bg-card p-5">
          <p className="text-sm text-muted">Você perguntou</p>
          {question && <p className="mt-1 font-serif text-xl">&ldquo;{question}&rdquo;</p>}
          <p className="mt-3 text-lg leading-relaxed">{reading.questionAnswer}</p>
        </section>
      )}

      {reading.signs.length > 0 && (
        <section className="mt-10 border-t border-line pt-6">
          <h3 className="font-serif text-2xl">Os sinais da sua mão</h3>
          <ol className="mt-4 space-y-6">
            {reading.signs.map((g, i) => (
              <li key={g.title} className="flex gap-3">
                <span aria-hidden className="mt-1 font-serif text-xl text-gold">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold">{g.title}</p>
                  <p className="mt-1 text-lg leading-relaxed">{g.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {reading.sections.map((s) => {
        const line = lineFor(s.heading);
        return (
          <section key={s.heading} className="mt-10 border-t border-line pt-6">
            <div className="flex items-center gap-4">
              <PalmDiagram
                active={line}
                outline={!line}
                className="w-20 flex-none md:w-24"
              />
              <div>
                <h3 className="font-serif text-2xl">{s.heading}</h3>
                <p className="mt-1 text-sm text-gold">{s.seen}</p>
              </div>
            </div>
            <div className="mt-3 space-y-3 text-lg leading-relaxed">
              {s.reading.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        );
      })}

      <section className="mt-10 border-t border-line pt-6">
        <h3 className="font-serif text-2xl">{reading.topicTitle}</h3>
        <figure className="mt-4">
          <PalmDiagram mounts className="mx-auto w-48" />
          <figcaption className="mt-1 text-center text-sm text-muted">
            Os montes da palma e os astros que dão nome a eles
          </figcaption>
        </figure>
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
        Leitura de entretenimento e autoconhecimento, escrita por inteligência
        artificial a partir dos traços da sua mão. Não substitui orientação
        médica, psicológica, jurídica ou financeira.
      </p>
    </article>
  );
}
