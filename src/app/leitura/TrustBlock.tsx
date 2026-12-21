"use client";

import { useState } from "react";
import { SAMPLE_NAME, SAMPLE_READING } from "@/lib/sample-reading";
import { TESTIMONIALS } from "@/lib/testimonials";
import { track } from "@/lib/track";
import { FullReadingView } from "./FullReadingView";

// Bloco de confiança antes do Pix: quem não conhece o site precisa ver prova antes de pagar.
export function TrustBlock() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5 space-y-3">
      {TESTIMONIALS.length > 0 && (
        <div className="space-y-3">
          {TESTIMONIALS.slice(0, 3).map((t) => (
            <figure key={t.name + t.city} className="rounded-2xl border border-line bg-paper px-4 py-3">
              <blockquote className="text-[0.98rem] leading-snug">&ldquo;{t.text}&rdquo;</blockquote>
              <figcaption className="mt-1 text-sm text-muted">
                {t.name}, {t.city} · leitura completa
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-gold/60 bg-paper px-4 py-3 text-[0.95rem] leading-snug">
        <p>
          <span className="font-semibold">🛡️ Garantia de 7 dias.</span> Não gostou? Devolvemos os R$ 9,90. É só escrever
          para{" "}
          <a href="mailto:contato@umsinal.com.br" className="underline">
            contato@umsinal.com.br
          </a>
          .
        </p>
        <p className="mt-2 text-muted">
          Pix pelo Mercado Pago, no nome da empresa (CNPJ 70.538.690/0001-12).
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) track("exemplo");
        }}
        className="w-full rounded-2xl border border-line px-4 py-3 text-left font-semibold"
        aria-expanded={open}
      >
        {open ? "Fechar o exemplo ▲" : "👀 Ver um exemplo de leitura completa ▼"}
      </button>
      {open && (
        <div className="rounded-3xl border border-line bg-card p-4">
          <p className="mb-3 text-sm text-muted">
            Exemplo feito com uma mão de demonstração ({SAMPLE_NAME}). A sua leitura é feita a partir da sua foto, com
            os 7 sinais que você viu bloqueados.
          </p>
          <FullReadingView reading={SAMPLE_READING} />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-4 w-full rounded-full border border-line px-4 py-3 font-semibold"
          >
            Fechar o exemplo e voltar para a minha leitura
          </button>
        </div>
      )}
    </div>
  );
}
