"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getTestCode, setTestCode } from "@/lib/test-code";

// Painel do dono: o funil dos últimos 14 dias. Protegido pelo código secreto (TESTE_CODIGO).

type Row = { day: string; counts: Record<string, number>; origem: Record<string, number> };

const STEPS: { key: string; label: string }[] = [
  { key: "visita", label: "Visitas" },
  { key: "inicio", label: "Começaram" },
  { key: "foto", label: "Foto" },
  { key: "previa", label: "Prévia" },
  { key: "pix", label: "Pix gerado" },
  { key: "pago", label: "Pagos" },
  { key: "completa", label: "Leram tudo" },
];
const EXTRA: { key: string; label: string }[] = [
  { key: "previa_email", label: "Prévia por e-mail" },
  { key: "pdf", label: "PDF por e-mail" },
  { key: "baixou", label: "Baixaram PDF" },
  { key: "indicar", label: "Indicaram" },
  { key: "pergunta", label: "Pergunta bônus" },
  { key: "convite", label: "Convites" },
  { key: "convidado", label: "Convidados" },
];
const PATH: { key: string; label: string }[] = [
  { key: "inicio", label: "Abriram o questionário" },
  { key: "q_topic", label: "1. Tema" },
  { key: "q_hand", label: "2. Mão" },
  { key: "q_heart", label: "3. Coração" },
  { key: "q_moment", label: "4. Momento" },
  { key: "q_birth", label: "5. Nascimento" },
  { key: "q_name", label: "6. Nome" },
  { key: "q_fim", label: "Tela final" },
  { key: "tela_foto", label: "Tela da foto" },
  { key: "foto_enviada", label: "Mandaram uma foto" },
  { key: "foto_recusada", label: "Foto recusada" },
  { key: "foto", label: "Foto aceita" },
];
const KEY = "um-sinal-painel";

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");

export default function Painel() {
  const [code, setCode] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [lista, setLista] = useState<{ total: number; ultimos7: number; porOrigem: Record<string, number>; clientes: number; pagantes?: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [testOn, setTestOn] = useState(false);

  async function downloadEmails() {
    const res = await fetch("/api/painel/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    if (!res.ok) {
      setError("Não consegui baixar a lista.");
      return;
    }
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = "um-sinal-emails.xlsx";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  async function load(c: string, enableTest = true) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/painel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: c }),
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Não consegui carregar.");
        return;
      }
      setRows(data.rows as Row[]);
      setLista(data.lista ?? null);
      try {
        localStorage.setItem(KEY, c);
      } catch {
        // sem armazenamento
      }
      // Entrar no painel já liga o modo teste neste aparelho.
      if (enableTest) setTestCode(c);
      setTestOn(!!getTestCode());
    } catch {
      setError("Sem conexão.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    try {
      const c = localStorage.getItem(KEY) ?? localStorage.getItem("um-sinal-teste");
      if (c) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCode(c);
        void load(c, false);
      }
    } catch {
      // sem armazenamento
    }
  }, []);

  const total = (k: string) => (rows ?? []).reduce((s, r) => s + (Number(r.counts[k]) || 0), 0);

  const bySource: Record<string, Record<string, number>> = {};
  for (const r of rows ?? []) {
    for (const [k, v] of Object.entries(r.origem)) {
      const [src, ev] = k.split("|");
      bySource[src] ??= {};
      bySource[src][ev] = (bySource[src][ev] ?? 0) + (Number(v) || 0);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10">
      <h1 className="font-serif text-3xl">Painel do Um Sinal</h1>
      <p className="mt-1 text-muted">Funil dos últimos 14 dias. Conta cada pessoa uma vez por visita, sem dados pessoais.</p>

      {!rows && (
        <form
          className="mt-6 flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void load(code.trim());
          }}
        >
          <input
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Código do dono"
            className="w-full rounded-xl border border-line bg-paper px-4 py-3"
          />
          <button className="rounded-xl bg-henna px-5 font-semibold text-henna-ink" disabled={loading}>
            Ver
          </button>
        </form>
      )}
      {error && <p className="mt-3 text-bad">{error}</p>}

      {rows && (
        <>
          <section className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-4">
            <p className="text-sm">
              <span className="font-semibold">Modo teste neste aparelho: {testOn ? "ligado" : "desligado"}.</span>{" "}
              <span className="text-muted">
                {testOn
                  ? "Você abre a leitura completa sem Pix, e as suas visitas não entram nos números."
                  : "Ligue para abrir a leitura completa sem Pix."}
              </span>
            </p>
            {testOn && (
              <Link href="/" className="rounded-xl bg-henna px-4 py-2 text-sm font-semibold text-henna-ink">
                Fazer uma leitura de teste
              </Link>
            )}
            <button
              type="button"
              className="rounded-xl border border-line px-4 py-2 text-sm"
              onClick={() => {
                const next = !testOn;
                setTestCode(next ? code.trim() : null);
                setTestOn(next && !!getTestCode());
              }}
            >
              {testOn ? "Desligar" : "Ligar"}
            </button>
          </section>
          <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {STEPS.map((s, i) => (
              <div key={s.key} className="rounded-2xl border border-line bg-card p-4">
                <p className="text-sm text-muted">{s.label}</p>
                <p className="mt-1 font-serif text-3xl">{total(s.key)}</p>
                {i > 0 && (
                  <p className="mt-1 text-xs text-muted">{pct(total(s.key), total(STEPS[i - 1].key))} da etapa anterior</p>
                )}
              </div>
            ))}
          </section>
          <p className="mt-3 text-sm text-muted">
            Da visita ao pagamento: <span className="font-semibold text-ink">{pct(total("pago"), total("visita"))}</span>
            {" · "}Da prévia ao pagamento: <span className="font-semibold text-ink">{pct(total("pago"), total("previa"))}</span>
          </p>

          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-6">
            {EXTRA.map((s) => (
              <div key={s.key} className="rounded-2xl border border-line bg-card p-4">
                <p className="text-sm text-muted">{s.label}</p>
                <p className="mt-1 font-serif text-2xl">{total(s.key)}</p>
              </div>
            ))}
          </section>

          {lista && (
            <>
              <h2 className="mt-10 font-serif text-2xl">Base de e-mails</h2>
              <p className="mt-1 text-sm text-muted">
                Lista de novidades: só quem marcou a caixinha (pode receber tarô e horóscopo). Pagaram: Pix confirmado (contando a partir de 21/12); sem a caixinha, só pode receber e-mail da própria compra.
              </p>
              <section className="mt-3 grid grid-cols-3 gap-3">
                {[
                  ["Lista de novidades", lista.total],
                  ["Novos em 7 dias", lista.ultimos7],
                  ["Pagaram (desde 21/12)", lista.pagantes ?? 0],
                ].map(([label, n]) => (
                  <div key={label} className="rounded-2xl border border-line bg-card p-4">
                    <p className="text-sm text-muted">{label}</p>
                    <p className="mt-1 font-serif text-2xl">{n}</p>
                  </div>
                ))}
              </section>
              <button
                type="button"
                onClick={downloadEmails}
                className="mt-3 w-full rounded-2xl border border-gold/60 bg-card px-4 py-3 font-medium text-gold"
              >
                ⬇️ Baixar a lista (planilha Excel)
              </button>
              {Object.keys(lista.porOrigem).length > 0 && (
                <p className="mt-2 text-sm text-muted">
                  De onde vieram:{" "}
                  {Object.entries(lista.porOrigem)
                    .sort((x, y) => y[1] - x[1])
                    .map(([k, v]) => `${k} ${v}`)
                    .join(" · ")}
                </p>
              )}
            </>
          )}

          <h2 className="mt-10 font-serif text-2xl">Do questionário até a foto</h2>
          <p className="mt-1 text-sm text-muted">Quantas pessoas viram cada tela. Desde 22/12 começa pelo tema; de 17 a 21/12 começava pela mão (passavam 21%).</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[22rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-2 pr-3 font-normal">Tela</th>
                  <th className="py-2 pr-3 font-normal">Pessoas</th>
                  <th className="py-2 pr-3 font-normal">Da anterior</th>
                  <th className="py-2 font-normal">Do início</th>
                </tr>
              </thead>
              <tbody>
                {PATH.map((s, i) => (
                  <tr key={s.key} className="border-b border-line/60">
                    <td className="py-2 pr-3">{s.label}</td>
                    <td className="py-2 pr-3 font-semibold">{total(s.key)}</td>
                    <td className="py-2 pr-3 text-muted">
                      {i > 0 && s.key !== "foto_recusada"
                        ? pct(total(s.key), total(s.key === "foto" ? "foto_enviada" : PATH[i - 1].key))
                        : ""}
                    </td>
                    <td className="py-2 text-muted">{i > 0 ? pct(total(s.key), total("inicio")) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 font-serif text-2xl">Por que a foto foi recusada</h2>
          <p className="mt-1 text-sm text-muted">Motivo principal de cada recusa (medido desde 21/12).</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            {[
              ["recusa_sem_mao", "Não achou a mão"],
              ["recusa_dedos", "Dedos dobrados"],
              ["recusa_cortada", "Mão cortada"],
              ["recusa_longe", "Mão longe"],
              ["recusa_escura", "Foto escura"],
              ["recusa_clara", "Foto clara demais"],
              ["recusa_tremida", "Foto tremida"],
              ["recusa_duas_maos", "Duas mãos"],
              ["recusa_outra", "Outro motivo"],
              ["exemplo", "Abriram o exemplo (antes do Pix)"],
            ].map(([k, label]) => (
              <div key={k} className="rounded-xl border border-line bg-card px-3 py-2">
                <span className="text-muted">{label}</span>
                <span className="float-right font-semibold">{total(k)}</span>
              </div>
            ))}
          </div>

          <h2 className="mt-10 font-serif text-2xl">Por origem</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-2 pr-4">Origem</th>
                  {STEPS.map((s) => (
                    <th key={s.key} className="py-2 pr-4">{s.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(bySource)
                  .sort((a, b) => (b[1].visita ?? b[1].inicio ?? 0) - (a[1].visita ?? a[1].inicio ?? 0))
                  .map(([src, c]) => (
                    <tr key={src} className="border-t border-line">
                      <td className="py-2 pr-4 font-semibold">{src}</td>
                      {STEPS.map((s) => (
                        <td key={s.key} className="py-2 pr-4">{c[s.key] ?? 0}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-10 font-serif text-2xl">Dia a dia</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-2 pr-4">Dia</th>
                  {STEPS.map((s) => (
                    <th key={s.key} className="py-2 pr-4">{s.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.day} className="border-t border-line">
                    <td className="py-2 pr-4 font-semibold">{r.day.split("-").reverse().slice(0, 2).join("/")}</td>
                    {STEPS.map((s) => (
                      <td key={s.key} className="py-2 pr-4">{Number(r.counts[s.key]) || 0}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
