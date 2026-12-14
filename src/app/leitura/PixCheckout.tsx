"use client";

import { track } from "@/lib/track";
import { useEffect, useRef, useState } from "react";
import { OPT_IN_LABEL, subscribe } from "@/components/EmailOptIn";

/** E-mail digitado no Pix, para já preencher o envio do PDF depois da leitura. */
export const PIX_EMAIL_KEY = "um-sinal-email-pix";

export type PixOrder = { orderId: string; qrCode: string; qrCodeBase64: string; ticketUrl: string };

type Props = {
  /** Dados que o pagamento libera (na leitura: nome, mão, tema e foto). */
  payload?: Record<string, unknown>;
  /** Onde criar e consultar o Pix (padrão: leitura de mão individual). */
  createUrl?: string;
  statusUrl?: (orderId: string) => string;
  price?: string;
  cta?: string;
  emailHint?: string;
  /** O que abre sozinho depois do pagamento, ex.: "a leitura". */
  what?: string;
  /** Pedido já criado, quando a pessoa volta para a página depois de sair para pagar. */
  initialOrder?: PixOrder | null;
  onOrderCreated: (order: PixOrder) => void;
  onPaid: (orderId: string) => void;
};

type State =
  | { s: "form" }
  | { s: "creating" }
  | { s: "waiting"; order: PixOrder }
  | { s: "expired" }
  | { s: "error"; message: string };

const POLL_MS = 4000;
const MAX_WAIT_MS = 31 * 60 * 1000;

export function PixCheckout({
  payload,
  initialOrder,
  onOrderCreated,
  onPaid,
  createUrl = "/api/pagamento",
  statusUrl = (id) => `/api/pagamento/${id}`,
  price = "9,90",
  cta = "Desbloquear minha leitura",
  emailHint = "Para receber a sua leitura por e-mail e o comprovante do Pix.",
  what = "a leitura",
}: Props) {
  const statusUrlRef = useRef(statusUrl);
  const [email, setEmail] = useState("");
  const [optIn, setOptIn] = useState(false);
  const [state, setState] = useState<State>(initialOrder ? { s: "waiting", order: initialOrder } : { s: "form" });
  const [copied, setCopied] = useState(false);
  const paidRef = useRef(false);
  const onPaidRef = useRef(onPaid);
  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  async function createOrder(e: React.FormEvent) {
    e.preventDefault();
    setState({ s: "creating" });
    try {
      const res = await fetch(createUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, email: email.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.orderId) {
        setState({ s: "error", message: data?.error ?? "Não consegui gerar o Pix agora. Tente de novo." });
        return;
      }
      try {
        sessionStorage.setItem(PIX_EMAIL_KEY, email.trim());
      } catch {
        // sem armazenamento
      }
      if (optIn) void subscribe(email.trim(), "pagamento", typeof payload?.name === "string" ? payload.name : undefined);
      track("pix");
      onOrderCreated(data as PixOrder);
      setState({ s: "waiting", order: data as PixOrder });
    } catch {
      setState({ s: "error", message: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  const orderId = state.s === "waiting" ? state.order.orderId : null;

  useEffect(() => {
    if (!orderId) return;
    const started = Date.now();
    let stop = false;
    async function tick() {
      if (stop || paidRef.current) return;
      try {
        const res = await fetch(statusUrlRef.current(orderId!), { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (data?.state === "pago") {
          paidRef.current = true;
          track("pago");
          onPaidRef.current(orderId!);
          return;
        }
        if (data?.state === "expirado" || data?.state === "cancelado" || Date.now() - started > MAX_WAIT_MS) {
          setState({ s: "expired" });
          return;
        }
      } catch {
        // rede instável: tenta de novo no próximo ciclo
      }
      if (!stop) timer = setTimeout(tick, POLL_MS);
    }
    let timer = setTimeout(tick, 1500);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  const btn =
    "inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

  if (state.s === "form" || state.s === "creating") {
    return (
      <form onSubmit={createOrder} className="mt-5">
        <label htmlFor="email" className="font-semibold">
          Seu e-mail
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-lg outline-none focus:border-henna"
        />
        <p className="mt-1 text-sm text-muted">{emailHint}</p>
        <label className="mt-3 flex gap-2.5 text-sm">
          <input type="checkbox" checked={optIn} onChange={(e) => setOptIn(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" />
          <span className="text-muted">{OPT_IN_LABEL}</span>
        </label>
        <button type="submit" className={`${btn} mt-4`} disabled={state.s === "creating" || !email.includes("@")}>
          {state.s === "creating" ? "Gerando o Pix…" : `${cta} · R$ ${price}`}
        </button>
        <p className="mt-2 text-center text-sm text-muted">
          Pagamento único. Sem assinatura. Ao pagar, você concorda com os{" "}
          <a href="/termos" target="_blank" className="underline">
            termos de uso
          </a>
          .
        </p>
      </form>
    );
  }

  if (state.s === "error") {
    return (
      <div className="mt-5">
        <p className="text-bad">{state.message}</p>
        <button type="button" className={`${btn} mt-4`} onClick={() => setState({ s: "form" })}>
          Tentar de novo
        </button>
      </div>
    );
  }

  if (state.s === "expired") {
    return (
      <div className="mt-5">
        <p className="text-bad">Esse Pix expirou. Gere um novo para continuar.</p>
        <button type="button" className={`${btn} mt-4`} onClick={() => setState({ s: "form" })}>
          Gerar novo Pix
        </button>
      </div>
    );
  }

  const { order } = state;
  return (
    <div className="mt-5" aria-live="polite">
      <p className="font-semibold">Pague R$ {price} no app do seu banco</p>
      <ol className="mt-2 space-y-1 text-muted">
        <li>1. Toque em &ldquo;Copiar código Pix&rdquo;.</li>
        <li>2. No app do banco, escolha Pix Copia e Cola e cole.</li>
        <li>3. Volte para esta página: {what} abre sozinha.</li>
      </ol>
      <p className="mt-3 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-muted">
        No app do banco, o recebedor aparece com o nome oficial da empresa responsável pela Um Sinal, CNPJ{" "}
        <span className="whitespace-nowrap">70.538.690/0001-12</span>.
      </p>
      <button type="button" className={`${btn} mt-4`} onClick={() => copyCode(order.qrCode)}>
        {copied ? "Código copiado" : "Copiar código Pix"}
      </button>
      {order.qrCodeBase64 && (
        <figure className="mt-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/png;base64,${order.qrCodeBase64}`}
            alt="QR Code do Pix"
            className="mx-auto w-52 rounded-xl border border-line bg-white p-2"
          />
          <figcaption className="mt-2 text-sm text-muted">Ou leia o QR Code com outro celular.</figcaption>
        </figure>
      )}
      <p className="mt-5 flex items-center justify-center gap-2 text-muted">
        <span aria-hidden className="inline-block h-2 w-2 animate-pulse rounded-full bg-gold" />
        Esperando a confirmação do pagamento…
      </p>
      <p className="mt-2 text-center text-xs text-muted">O código vale por 30 minutos.</p>
      <p className="mt-4 text-center text-xs text-muted">
        Pode fechar esta página: ao voltar neste celular, {what} continua daqui. Algum problema? Escreva para
        contato@umsinal.com.br com o pedido <span className="font-mono">{order.orderId}</span>.
      </p>
    </div>
  );
}
