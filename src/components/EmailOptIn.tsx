"use client";

import { useEffect, useState } from "react";
import { getSign } from "@/lib/sign";

// Convite para a base de e-mails: horóscopo do mês e novidades. Consentimento separado e desmarcado.
const DONE_KEY = "um-sinal-inscrito";

export const OPT_IN_LABEL =
  "Quero receber por e-mail o meu horóscopo do mês (mudanças que vêm, cores e vibe do mês) e novidades do Um Sinal, como tarô e horóscopo completo. Posso cancelar quando quiser.";

export async function subscribe(email: string, source: string, name?: string) {
  try {
    const res = await fetch("/api/inscrever", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, consent: true, source, name, sign: getSign() ?? undefined }),
    });
    if (res.ok) localStorage.setItem(DONE_KEY, "1");
    return res.ok;
  } catch {
    return false;
  }
}

export function EmailOptIn({ name, source, title }: { name?: string; source: string; title?: string }) {
  const [hidden, setHidden] = useState(true);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"form" | "sending" | "done" | "error">("form");
  const sign = typeof window !== "undefined" ? getSign() : null;

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHidden(localStorage.getItem(DONE_KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, []);

  if (hidden && state !== "done") return null;

  return (
    <div className="mt-4 rounded-2xl border border-gold/50 bg-card p-5">
      {state === "done" ? (
        <p className="fact-in">
          <span className="font-semibold">Combinado ✓</span>{" "}
          <span className="text-muted">O seu horóscopo do mês vai chegar no seu e-mail.</span>
        </p>
      ) : (
        <>
          <p className="font-semibold">{title ?? `O seu horóscopo do mês${sign ? ` para ${sign}` : ""}, de graça`}</p>
          <p className="mt-1 text-sm text-muted">
            Todo começo de mês: as mudanças que vêm pela frente, as suas cores e a vibe do mês. E você fica sabendo
            antes quando o tarô e o horóscopo completo chegarem.
          </p>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-3 w-full rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-henna"
          />
          <label className="mt-3 flex gap-2.5 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
            <span className="text-muted">{OPT_IN_LABEL}</span>
          </label>
          <button
            type="button"
            disabled={!consent || !email.includes("@") || state === "sending"}
            onClick={async () => {
              setState("sending");
              setState((await subscribe(email.trim(), source, name)) ? "done" : "error");
            }}
            className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-henna px-5 py-3 font-semibold text-henna transition hover:bg-henna hover:text-henna-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {state === "sending" ? "Enviando…" : "Quero receber"}
          </button>
          {state === "error" && <p className="mt-2 text-sm text-bad">Não deu certo agora. Confira o e-mail e tente de novo.</p>}
        </>
      )}
    </div>
  );
}
