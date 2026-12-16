"use client";

import { track } from "@/lib/track";
import { useState } from "react";
import Link from "next/link";
import { ShareInvite } from "@/components/ShareInvite";
import { RELATION_TEXT, rememberInvite } from "@/lib/combo-client";
import { OPT_IN_LABEL, subscribe } from "@/components/EmailOptIn";

const RELATIONS = ["Amor", "Trabalho", "Amizade", "Família"] as const;

/** Depois da leitura: convidar alguém para combinar as mãos. A foto vira uma descrição em texto no servidor. */
export function ComboInvite({
  name,
  photo,
  profile,
  sign,
  paidOrderId,
}: {
  name: string;
  photo: string;
  /** Descrição da mão que veio com a prévia: com ela, o convite sai na hora. */
  profile?: string;
  sign?: string | null;
  /** Pedido pago da leitura completa: o convidado paga só a diferença. */
  paidOrderId?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [relation, setRelation] = useState<(typeof RELATIONS)[number] | null>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [optIn, setOptIn] = useState(false);
  const [state, setState] = useState<{ s: "form" } | { s: "creating" } | { s: "ready"; id: string } | { s: "error"; m: string }>({
    s: "form",
  });

  async function create() {
    if (!relation) return;
    setState({ s: "creating" });
    try {
      const res = await fetch("/api/combinar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          relation,
          email: email.trim() || undefined,
          consent,
          sign: sign ?? undefined,
          paidOrderId: paidOrderId ?? undefined,
          ...(profile ? { profile } : { photo }),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.id) {
        setState({ s: "error", m: data?.error ?? "Não consegui criar o convite. Tente de novo." });
        return;
      }
      rememberInvite(data.id);
      track("convite");
      if (optIn && email.trim()) void subscribe(email.trim(), "convite", name);
      setState({ s: "ready", id: data.id });
    } catch {
      setState({ s: "error", m: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-card">
      <div className="bg-gradient-to-br from-[#2a1830] to-[#4a2433] px-5 py-6 text-[#fff1cf]">
        <p className="text-sm tracking-wide opacity-80">NOVO</p>
        <p className="mt-1 font-serif text-2xl leading-tight">Será que a sua mão combina com a de alguém?</p>
        <p className="mt-2 opacity-85">
          Mande um convite pelo WhatsApp. A pessoa tira a foto da palma dela e as duas mãos são cruzadas: no amor, no
          trabalho, na amizade ou em família.
        </p>
        {paidOrderId && (
          <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-sm">
            Você já tem a sua leitura completa: para a outra pessoa, a combinação sai por só R$ 5,90.
          </p>
        )}
      </div>

      <div className="p-5">
        {state.s === "ready" ? (
          <div className="fact-in">
            <p className="font-semibold">Convite pronto ✓</p>
            <p className="mt-1 text-muted">
              Quando a pessoa tirar a foto, a combinação aparece para vocês dois no mesmo link.
            </p>
            <ShareInvite id={state.id} aName={name} relation={relation!} />
            <Link href={`/c/${state.id}`} className="mt-3 block text-center text-sm text-muted underline">
              Abrir a página da combinação
            </Link>
          </div>
        ) : !open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110"
          >
            Combinar com a mão de alguém
          </button>
        ) : (
          <div className="fact-in">
            <p className="font-semibold">Combinar em quê?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {RELATIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={relation === r}
                  onClick={() => setRelation(r)}
                  className={`rounded-xl border px-4 py-3 text-left transition ${
                    relation === r ? "border-henna bg-paper font-semibold" : "border-line hover:border-muted"
                  }`}
                >
                  {RELATION_TEXT[r].emoji} {r}
                </button>
              ))}
            </div>

            <label htmlFor="combo-email" className="mt-5 block font-semibold">
              Seu e-mail <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id="combo-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-lg outline-none focus:border-henna"
            />
            <p className="mt-1 text-sm text-muted">Para receber a combinação quando ela for aberta.</p>
            {email.includes("@") && (
              <label className="mt-3 flex gap-2.5 text-sm">
                <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
                <span className="text-muted">{OPT_IN_LABEL}</span>
              </label>
            )}

            <label className="mt-5 flex gap-3 text-sm">
              <input type="checkbox" className="mt-1 h-4 w-4" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                Autorizo guardar por 30 dias uma descrição em texto da minha mão (não a foto) para fazer a combinação.{" "}
                <a href="/privacidade" target="_blank" className="underline">
                  Privacidade
                </a>
              </span>
            </label>

            <button
              type="button"
              onClick={create}
              disabled={!relation || !consent || state.s === "creating"}
              className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {state.s === "creating" ? (
                <span className="flex items-center gap-2">
                  <span aria-hidden className="inline-block animate-spin [animation-duration:1.6s]">
                    ✦
                  </span>
                  Preparando o convite…
                </span>
              ) : (
                "Criar convite"
              )}
            </button>
            {state.s === "error" && <p className="mt-3 text-bad">{state.m}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
