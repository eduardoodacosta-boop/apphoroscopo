"use client";

import Link from "next/link";

// Página inicial: um botão direto para o questionário (o nome é a última pergunta, lá dentro).
export const START_NAME_KEY = "um-sinal-nome";

export function StartForm({ cta = "Ver minha prévia grátis" }: { cta?: string }) {
  return (
    <Link
      href="/leitura"
      className="inline-flex w-full items-center justify-center rounded-full bg-henna px-7 py-4 text-lg font-semibold text-henna-ink shadow-sm transition hover:brightness-110 active:brightness-95 sm:w-auto"
    >
      {cta}
    </Link>
  );
}
