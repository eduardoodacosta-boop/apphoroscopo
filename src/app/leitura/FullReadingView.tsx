"use client";

import { useState, type ReactNode } from "react";
import type { FullReading, FullSection } from "@/lib/full-reading";
import { PalmDiagram, type LineId } from "@/components/PalmDiagram";

function lineFor(heading: string): LineId | undefined {
  const h = heading.toLowerCase();
  if (h.includes("coração")) return "coracao";
  if (h.includes("cabeça")) return "cabeca";
  if (h.includes("vida")) return "vida";
  if (h.includes("destino")) return "destino";
  return undefined;
}

/** Separa a primeira frase (a resposta direta) do resto do texto. */
function splitLead(text: string): [string, string] {
  const m = text.match(/^([\s\S]+?[.!?…])\s+([\s\S]+)$/);
  if (!m || m[1].length < 20) return [text, ""];
  return [m[1], m[2]];
}

function asText(r: FullReading) {
  return [
    r.title,
    ...(r.essence?.length ? [r.essence.join(" · ")] : []),
    "",
    r.intro,
    ...(r.questionAnswer ? ["", r.questionAnswer] : []),
    ...r.signs.flatMap((g, i) => ["", `${i + 1}. ${g.title}`, g.text]),
    ...r.sections.flatMap((s) => [
      "",
      s.heading.toUpperCase(),
      s.seen,
      ...(s.highlight ? [`“${s.highlight}”`] : []),
      ...s.reading,
      ...(s.gift ? [`Seu dom: ${s.gift}`] : []),
    ]),
    "",
    r.topicTitle.toUpperCase(),
    ...(r.topicHighlight ? [`“${r.topicHighlight}”`] : []),
    ...r.topic,
    "",
    r.advice,
    ...(r.ritual ? [`Um gesto para esta semana: ${r.ritual}`] : []),
  ].join("\n");
}

const body = "text-[1.0625rem] leading-[1.7]";

function Highlight({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 border-l-2 border-gold pl-4 font-serif text-[1.35rem] leading-snug text-balance">
      {children}
    </p>
  );
}

function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{children}</p>
  );
}

function LineCard({ s }: { s: FullSection }) {
  const line = lineFor(s.heading);
  return (
    <section className="rounded-3xl border border-line bg-card p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <PalmDiagram active={line} outline={!line} className="w-16 flex-none sm:w-20" />
        <div>
          <h4 className="font-serif text-2xl leading-tight">{s.heading}</h4>
          <p className="mt-1 text-sm text-muted">
            <span className="font-semibold text-gold">Na sua mão: </span>
            {s.seen}
          </p>
        </div>
      </div>
      {s.highlight && <Highlight>{s.highlight}</Highlight>}
      <div className={`mt-5 space-y-4 ${body}`}>
        {s.reading.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      {s.gift && (
        <p className="mt-5 inline-flex items-start gap-2 rounded-2xl bg-paper px-4 py-3 text-[0.98rem] leading-snug">
          <span aria-hidden className="text-gold">✦</span>
          <span>
            <span className="font-semibold">Seu dom: </span>
            {s.gift}
          </span>
        </p>
      )}
    </section>
  );
}

const NAV = [
  { id: "sinais", label: "Sinais" },
  { id: "linhas", label: "Linhas" },
  { id: "tema", label: "Tema" },
  { id: "conselho", label: "Conselho" },
];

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

  const [topicLead, ...topicRest] = reading.topic;

  return (
    <article className="mt-8">
      {/* Abertura */}
      <header className="reveal-in">
        <Kicker>Sua leitura completa</Kicker>
        <h2 className="mt-2 font-serif text-[2rem] leading-[1.15] text-balance sm:text-4xl">
          {reading.title}
        </h2>
        {reading.essence && reading.essence.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Sua mão em três palavras">
            {reading.essence.map((w) => (
              <li
                key={w}
                className="rounded-full border border-gold/60 px-4 py-1.5 font-serif text-lg text-ink"
              >
                {w}
              </li>
            ))}
          </ul>
        )}
        <p className={`mt-5 ${body} text-[1.125rem]`}>{reading.intro}</p>
      </header>

      {/* Atalhos */}
      <nav aria-label="Partes da leitura" className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {NAV.map((n) => (
          <a
            key={n.id}
            href={`#${n.id}`}
            className="flex-none rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:border-gold"
          >
            {n.label}
          </a>
        ))}
      </nav>

      {reading.questionAnswer && (
        <section className="mt-8 rounded-3xl border border-gold/50 bg-card p-5 sm:p-6">
          <Kicker>Você perguntou</Kicker>
          {question && <p className="mt-2 font-serif text-xl leading-snug">&ldquo;{question}&rdquo;</p>}
          <p className={`mt-4 ${body}`}>{reading.questionAnswer}</p>
        </section>
      )}

      {/* Sinais */}
      {reading.signs.length > 0 && (
        <section id="sinais" className="mt-12 scroll-mt-6">
          <Kicker>{reading.signs.length} sinais</Kicker>
          <h3 className="mt-2 font-serif text-[1.75rem] leading-tight">O que só a sua mão mostra</h3>
          <ol className="mt-6 space-y-4">
            {reading.signs.map((g, i) => {
              const [lead, rest] = splitLead(g.text);
              return (
                <li key={g.title} className="rounded-3xl border border-line bg-card p-5 sm:p-6">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-gold/15 font-serif text-gold"
                    >
                      {i + 1}
                    </span>
                    <p className="pt-1 text-sm font-semibold leading-snug text-muted">{g.title}</p>
                  </div>
                  <p className="mt-4 font-serif text-xl leading-snug text-balance">{lead}</p>
                  {rest && <p className={`mt-3 ${body}`}>{rest}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Linhas */}
      <section id="linhas" className="mt-12 scroll-mt-6">
        <Kicker>Linha por linha</Kicker>
        <h3 className="mt-2 font-serif text-[1.75rem] leading-tight">O mapa da sua mão</h3>
        <div className="mt-6 space-y-4">
          {reading.sections.map((s) => (
            <LineCard key={s.heading} s={s} />
          ))}
        </div>
      </section>

      {/* Tema */}
      <section id="tema" className="mt-12 scroll-mt-6 rounded-3xl border border-line bg-card p-5 sm:p-6">
        <Kicker>O seu tema</Kicker>
        <h3 className="mt-2 font-serif text-[1.75rem] leading-tight text-balance">{reading.topicTitle}</h3>
        {reading.topicHighlight && <Highlight>{reading.topicHighlight}</Highlight>}
        <div className={`mt-5 space-y-4 ${body}`}>
          {topicLead && <p>{topicLead}</p>}
        </div>
        <figure className="my-6">
          <PalmDiagram mounts className="mx-auto w-40" />
          <figcaption className="mt-1 text-center text-sm text-muted">
            Os montes da palma e os astros que dão nome a eles
          </figcaption>
        </figure>
        <div className={`space-y-4 ${body}`}>
          {topicRest.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </section>

      {/* Conselho */}
      <aside
        id="conselho"
        className="mt-12 scroll-mt-6 rounded-3xl border border-gold bg-card p-6 text-center sm:p-8"
      >
        <span aria-hidden className="text-2xl text-gold">✦</span>
        <p className="mt-2 font-serif text-2xl">Um conselho da sua mão</p>
        <p className="mx-auto mt-4 max-w-prose text-[1.125rem] leading-[1.7] text-balance">{reading.advice}</p>
        {reading.ritual && (
          <div className="mx-auto mt-6 max-w-prose rounded-2xl bg-paper px-5 py-4 text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Um gesto para esta semana</p>
            <p className={`mt-2 ${body}`}>{reading.ritual}</p>
          </div>
        )}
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
