"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Começa a leitura já na página inicial: quem digita o nome já entrou no questionário.
export const START_NAME_KEY = "um-sinal-nome";

export function StartForm({ cta = "Ver minha prévia grátis" }: { cta?: string }) {
  const [name, setName] = useState("");
  const router = useRouter();
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          if (name.trim()) sessionStorage.setItem(START_NAME_KEY, name.trim().slice(0, 40));
        } catch {
          // sem armazenamento: o questionário pergunta o nome de novo
        }
        router.push("/leitura");
      }}
    >
      <input
        aria-label="Seu primeiro nome"
        placeholder="Seu primeiro nome"
        autoComplete="given-name"
        value={name}
        maxLength={40}
        onChange={(e) => setName(e.target.value)}
        className="min-w-0 flex-1 rounded-full border border-line bg-card px-5 py-4 text-lg outline-none focus:border-henna"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-full bg-henna px-7 py-4 text-lg font-semibold text-henna-ink shadow-sm transition hover:brightness-110 active:brightness-95"
      >
        {cta}
      </button>
    </form>
  );
}
