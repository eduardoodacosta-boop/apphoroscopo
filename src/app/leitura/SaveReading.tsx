"use client";

import { useEffect, useState } from "react";
import { OPT_IN_LABEL } from "@/components/EmailOptIn";
import { palmImage } from "@/lib/palm-image";
import { track } from "@/lib/track";
import { PIX_EMAIL_KEY } from "./PixCheckout";

// "Guarde a sua leitura": PDF por e-mail (e para baixar). O e-mail serve para entregar o PDF;
// a lista de novidades só recebe quem marca a caixinha.

type Props = {
  orderId: string;
  photo?: string;
  landmarks?: { x: number; y: number }[];
};

export function SaveReading({ orderId, photo, landmarks }: Props) {
  const [email, setEmail] = useState("");
  const [optIn, setOptIn] = useState(false);
  const [mail, setMail] = useState<"idle" | "sending" | "sent" | { error: string }>("idle");
  const [down, setDown] = useState<"idle" | "making" | { error: string }>("idle");

  useEffect(() => {
    try {
      const e = sessionStorage.getItem(PIX_EMAIL_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (e) setEmail(e);
    } catch {
      // sem armazenamento
    }
  }, []);

  async function body(action: "email" | "download") {
    const image = photo ? await palmImage(photo, landmarks) : null;
    return JSON.stringify({ orderId, action, email: email.trim(), optIn, image: image ?? undefined });
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setMail("sending");
    try {
      const res = await fetch("/api/leitura-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await body("email"),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) track("pdf");
      setMail(res.ok ? "sent" : { error: data?.error ?? "Não consegui enviar agora. Tente de novo." });
    } catch {
      setMail({ error: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  async function download() {
    setDown("making");
    try {
      const res = await fetch("/api/leitura-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await body("download"),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDown({ error: data?.error ?? "Não consegui montar o PDF agora." });
        return;
      }
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "Leitura-de-mao.pdf";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      track("baixou");
      setDown("idle");
    } catch {
      setDown({ error: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  return (
    <section className="mt-10 rounded-3xl border border-gold/60 bg-card p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Guarde a sua leitura</p>
      <h3 className="mt-2 font-serif text-2xl leading-tight">
        Receba o PDF no seu <span className="whitespace-nowrap">e-mail</span>
      </h3>
      <p className="mt-2 text-muted">
        Um PDF bonito, com a foto da sua mão e as linhas em dourado, para reler quando quiser e mostrar para
        quem você quiser.
      </p>

      {mail === "sent" ? (
        <p className="mt-5 rounded-2xl bg-paper px-4 py-3 text-ok" role="status">
          Enviado para <span className="font-semibold">{email.trim()}</span>. Chega em instantes; se não
          aparecer, confira o spam ou as promoções.
        </p>
      ) : (
        <form onSubmit={send} className="mt-5">
          <label htmlFor="pdf-email" className="font-semibold">
            Seu e-mail
          </label>
          <input
            id="pdf-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-4 py-3 text-lg outline-none focus:border-henna"
          />
          <label className="mt-4 flex gap-3 text-sm leading-snug text-muted">
            <input
              type="checkbox"
              checked={optIn}
              onChange={(e) => setOptIn(e.target.checked)}
              className="mt-0.5 h-4 w-4 flex-none accent-[var(--henna)]"
            />
            <span>{OPT_IN_LABEL}</span>
          </label>
          <button
            type="submit"
            disabled={mail === "sending"}
            className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:opacity-50"
          >
            {mail === "sending" ? "Montando o seu PDF…" : "Enviar o PDF para o meu e-mail"}
          </button>
          {typeof mail === "object" && <p className="mt-3 text-bad">{mail.error}</p>}
        </form>
      )}

      <button
        type="button"
        onClick={download}
        disabled={down === "making"}
        className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-3.5 font-semibold transition hover:border-muted disabled:opacity-50"
      >
        {down === "making" ? "Montando o PDF…" : "Baixar o PDF agora"}
      </button>
      {typeof down === "object" && <p className="mt-3 text-bad">{down.error}</p>}
    </section>
  );
}
