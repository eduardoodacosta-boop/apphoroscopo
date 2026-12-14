"use client";

import { useState } from "react";
import { track } from "@/lib/track";

// "Gostou? Mande para alguém": indica o site (a pessoa faz a própria leitura), além da combinação de mãos.

const LINK = "https://www.umsinal.com.br/?utm_source=indicacao&utm_medium=whatsapp";

export function ShareReading({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Fiz a leitura da minha mão no Um Sinal e ela disse: “${title}”. A prévia é grátis, faz a sua e me conta o que deu: ${LINK}`;

  async function share() {
    track("indicar");
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // cancelado: segue para copiar
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-line bg-card p-5 sm:p-6">
      <p className="font-serif text-2xl leading-tight">Gostou? Mande para alguém</p>
      <p className="mt-2 text-muted">
        Sabe aquela amiga que ia amar ler a própria mão? Mande o site para ela. A prévia é grátis.
      </p>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("indicar")}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1f8f4e] px-6 py-4 text-lg font-semibold text-white transition hover:brightness-110"
      >
        Mandar no WhatsApp
      </a>
      <button
        type="button"
        onClick={share}
        className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-3.5 font-semibold transition hover:border-muted"
      >
        {copied ? "Mensagem copiada" : "Compartilhar de outro jeito"}
      </button>
    </section>
  );
}
