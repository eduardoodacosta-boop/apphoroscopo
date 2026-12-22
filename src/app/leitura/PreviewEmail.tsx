"use client";

import { useState } from "react";
import { OPT_IN_LABEL, subscribe } from "@/components/EmailOptIn";
import { track } from "@/lib/track";

// Para quem ainda não quer pagar: guarda a prévia no e-mail. A lista de novidades é outra caixinha, desmarcada.
export function PreviewEmail({ previewId, name }: { previewId: string; name: string }) {
  const [email, setEmail] = useState("");
  const [optIn, setOptIn] = useState(false);
  const [state, setState] = useState<"form" | "sending" | "done">("form");
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/previa-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ previewId, email: email.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Não consegui enviar agora. Tente de novo.");
        setState("form");
        return;
      }
      track("previa_email");
      if (optIn) void subscribe(email.trim(), "previa", name || undefined);
      setState("done");
    } catch {
      setError("Sem conexão. Tente de novo.");
      setState("form");
    }
  }

  if (state === "done") {
    return (
      <div className="mt-8 rounded-2xl border border-line bg-card p-5 text-center">
        <p className="font-serif text-xl">📩 Enviada!</p>
        <p className="mt-1 text-muted">
          A sua prévia está a caminho de <span className="font-medium text-ink">{email.trim()}</span>. Se não aparecer, olhe o spam.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="mt-8 rounded-2xl border border-line bg-card p-5">
      <p className="font-serif text-xl">Ainda não quer abrir?</p>
      <p className="mt-1 text-muted">Receba a sua prévia por e-mail para ler com calma. Grátis.</p>
      <label className="mt-4 block">
        <span className="sr-only">Seu e-mail</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="seu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-lg"
        />
      </label>
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
        <span className="text-muted">{OPT_IN_LABEL}</span>
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-bad">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-4 w-full rounded-full border-2 border-ink px-6 py-3 font-semibold disabled:opacity-60"
      >
        {state === "sending" ? "Enviando…" : "Mandar a prévia para o meu e-mail"}
      </button>
    </form>
  );
}
