"use client";

import { track } from "@/lib/track";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { checkPalmPhoto, preloadDetector, type CheckResult } from "@/lib/palm-check";
import { RELATION_TEXT, isMyInvite } from "@/lib/combo-client";
import { MappedPalm } from "@/app/leitura/MappedPalm";
import { ReadingWait, type WaitStage } from "@/app/leitura/ReadingWait";
import { PixCheckout, type PixOrder } from "@/app/leitura/PixCheckout";
import { ShareInvite } from "@/components/ShareInvite";
import { EmailOptIn } from "@/components/EmailOptIn";
import { ScoreRing } from "./ScoreRing";
import { Quiz, type QuizAnswers } from "@/app/leitura/Quiz";

type Preview = { score: number; title: string; hook: string; cliffhanger: string; locked: string[] };
type Full = {
  title: string;
  intro: string;
  signs: { title: string; text: string }[];
  strengths: string[];
  tensions: string[];
  advice: string;
};
type View = {
  id: string;
  relation: string;
  aName: string;
  bName: string | null;
  preview: Preview | null;
  paid: boolean;
  full: Full | null;
  /** Quem convidou já pagou a própria leitura: aqui só falta a diferença. */
  aPaid?: boolean;
  price?: string;
};

const MIN_MS = 15000;
const primaryBtn =
  "inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryBtn =
  "inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-4 text-lg font-semibold transition hover:border-muted disabled:cursor-not-allowed disabled:opacity-40";
const ORDER_KEY = (id: string) => `um-sinal-combo-pedido-${id}`;

const stages = (a: string): WaitStage[] => [
  { label: "Observando o formato da sua mão" },
  { label: "Lendo a sua linha do coração", line: "coracao" },
  { label: "Lendo a sua linha da cabeça", line: "cabeca" },
  { label: `Colocando a sua mão ao lado da de ${a}`, line: "vida" },
  { label: "Calculando a combinação" },
];

export function ComboFlow() {
  const id = String(useParams<{ id: string }>().id ?? "");
  const [view, setView] = useState<View | null>(null);
  const [missing, setMissing] = useState(false);
  const [mine, setMine] = useState(false);

  // Pessoa convidada (B)
  const [answers, setAnswers] = useState<QuizAnswers>({
    name: "",
    hand: null,
    topic: null,
    sign: null,
    relationship: null,
    moment: null,
  });
  const [quizDone, setQuizDone] = useState(false);
  const name = answers.name;
  const [consent, setConsent] = useState(false);
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [phase, setPhase] = useState<"form" | "checking" | "reading" | "error">("form");
  const [error, setError] = useState("");
  const [justRevealed, setJustRevealed] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  // Pagamento
  const [order, setOrder] = useState<PixOrder | null>(null);
  const [waitingFull, setWaitingFull] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/combinar/${id}`, { cache: "no-store" }).catch(() => null);
    if (!res || res.status === 404) {
      setMissing(true);
      return null;
    }
    const data = (await res.json().catch(() => null)) as View | null;
    if (data) setView(data);
    return data;
  }, [id]);

  useEffect(() => {
     
    setMine(isMyInvite(id));
    if (!isMyInvite(id)) track("convidado");
    void load();
    try {
      const saved = localStorage.getItem(ORDER_KEY(id));
      if (saved) setOrder(JSON.parse(saved) as PixOrder);
    } catch {
      // sem armazenamento
    }
  }, [id, load]);

  // Quem convidou fica esperando a outra pessoa; depois do pagamento, todos esperam o texto completo.
  useEffect(() => {
    if (!view) return;
    const waitingB = !view.bName && mine;
    const waitingText = view.paid && !view.full;
    if (!waitingB && !waitingText) return;
    const t = setInterval(() => void load(), waitingText ? 4000 : 10000);
    return () => clearInterval(t);
  }, [view, mine, load]);

  useEffect(() => {
    if (view && !view.bName && !mine) void preloadDetector();
  }, [view, mine]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !view) return;
    setPhase("checking");
    const r = await checkPalmPhoto(file);
    setCheck(r);
    if (!r.ok || !r.dataUrl) {
      setPhase("error");
      setError(r.problems.join(" ") || "Essa foto não deu certo. Tente outra.");
      return;
    }
    setPhase("reading");
    const started = Date.now();
    try {
      const res = await fetch(`/api/combinar/${id}/previa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          photo: r.dataUrl,
          consent,
          sign: answers.sign ?? undefined,
          hand: answers.hand ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409 && data?.view) {
        setView(data.view);
        return;
      }
      if (!res.ok || !data) {
        setPhase("error");
        setError(data?.error ?? "Não consegui cruzar as mãos agora. Tente de novo.");
        return;
      }
      await new Promise((ok) => setTimeout(ok, Math.max(0, MIN_MS - (Date.now() - started))));
      setJustRevealed(true);
      setView(data as View);
    } catch {
      setPhase("error");
      setError("Sem conexão. Confira a internet e tente de novo.");
    }
  }

  if (missing) {
    return (
      <section>
        <h1 className="font-serif text-3xl">Esse convite não existe mais</h1>
        <p className="mt-3 text-muted">Os convites ficam no ar por 30 dias. Que tal fazer a sua própria leitura?</p>
        <Link href="/leitura" className={`${primaryBtn} mt-6`}>
          Ler a minha mão
        </Link>
      </section>
    );
  }
  if (!view) return <p className="text-muted">Carregando…</p>;

  const rel = RELATION_TEXT[view.relation] ?? { em: "", emoji: "✨" };

  // 1) Ainda sem a segunda mão
  if (!view.bName) {
    if (mine) {
      return (
        <section>
          <p className="text-sm text-muted">
            Combinação {rel.em} {rel.emoji}
          </p>
          <h1 className="mt-1 font-serif text-3xl">Esperando a outra mão…</h1>
          <p className="mt-3 text-muted">
            Assim que a pessoa tirar a foto da palma, a combinação aparece aqui. Se ainda não mandou, mande agora:
          </p>
          <ShareInvite id={id} aName={view.aName} relation={view.relation} />
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted">
            <span aria-hidden className="inline-block h-2 w-2 animate-pulse rounded-full bg-gold" />
            Esta página se atualiza sozinha.
          </p>
        </section>
      );
    }

    if (phase === "reading" && check?.dataUrl) {
      return (
        <section>
          <h1 className="font-serif text-3xl">Lendo a sua mão, {name.trim()}…</h1>
          <ReadingWait
            stages={stages(view.aName)}
            stageMs={MIN_MS / 5}
            optIn={{ name: name.trim(), source: "convidado" }}
            visual={(line) => (
              <MappedPalm mode="scan" photo={check.dataUrl!} size={check.size} landmarks={check.landmarks} activeLine={line} />
            )}
          />
        </section>
      );
    }

    if (!quizDone) {
      return (
        <section>
          <div className="mb-8 rounded-2xl border border-line bg-card p-5">
            <p className="text-sm text-muted">Um Sinal · leitura de mão</p>
            <p className="mt-1 font-serif text-2xl leading-tight">
              {view.aName} quer saber se as mãos de vocês combinam {rel.em} {rel.emoji}
            </p>
            <p className="mt-2 text-muted">
              A mão de {view.aName} já foi lida. Três perguntas rápidas e a foto da sua palma, e vocês veem a nota de
              compatibilidade na hora.
            </p>
          </div>
          <Quiz
            initial={answers}
            steps={["name", "birth", "hand"]}
            outro={(a) => (
              <p>
                Agora a sua mão, {a.name.trim().split(" ")[0]}, vai ser colocada ao lado da de {view.aName}.
              </p>
            )}
            onDone={(a) => {
              setAnswers(a);
              setQuizDone(true);
            }}
          />
        </section>
      );
    }

    return (
      <section>
        <h1 className="font-serif text-3xl leading-tight">A foto da sua palma, {name.trim().split(" ")[0]}</h1>
        <p className="mt-3 text-muted">
          Use a mão {answers.hand ?? "com que você escreve"}: aberta, virada para a câmera, inteira na foto.
        </p>

        <ul className="mt-5 space-y-1.5 text-sm text-muted">
          <li>Dedos esticados e um pouco afastados.</li>
          <li>Boa luz, de preferência natural, e fundo liso.</li>
        </ul>

        <label className="mt-5 flex cursor-pointer gap-3 rounded-xl border border-line bg-card p-4 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 flex-none accent-[var(--henna)]"
          />
          <span>
            Autorizo usar a foto da minha palma para esta combinação. A foto é apagada logo depois; fica guardada por 30
            dias só uma descrição em texto da minha mão.{" "}
            <a href="/privacidade" target="_blank" className="underline">
              Privacidade
            </a>
          </span>
        </label>

        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
        <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
        <div className="mt-6 grid gap-3">
          <button type="button" className={primaryBtn} disabled={!consent || !name.trim() || phase === "checking"} onClick={() => camera.current?.click()}>
            {phase === "checking" ? "Conferindo a foto…" : "Tirar foto da palma"}
          </button>
          <button type="button" className={secondaryBtn} disabled={!consent || !name.trim() || phase === "checking"} onClick={() => gallery.current?.click()}>
            Escolher da galeria
          </button>
        </div>
        {phase === "error" && <p className="mt-4 text-bad">{error}</p>}
      </section>
    );
  }

  // 2) As duas mãos lidas: prévia, pagamento e combinação completa
  const p = view.preview!;
  return (
    <section>
      <p className="text-sm text-muted">
        {view.aName} + {view.bName} · {view.relation} {rel.emoji}
      </p>
      <ScoreRing score={p.score} label={`de compatibilidade ${rel.em}`} />
      <h1 className="reveal-in mt-4 text-center font-serif text-3xl leading-tight" style={{ animationDelay: "1.6s" }}>
        {view.full?.title ?? p.title}
      </h1>

      {justRevealed && check?.dataUrl && (
        <div className="reveal-in" style={{ animationDelay: "2s" }}>
          <MappedPalm photo={check.dataUrl} size={check.size} landmarks={check.landmarks} />
        </div>
      )}

      {view.full ? (
        <FullView full={view.full} />
      ) : (
        <>
          <p className="reveal-in mt-6 text-lg leading-relaxed" style={{ animationDelay: "2.4s" }}>
            {p.hook}
          </p>
          <div className="reveal-in relative mt-4" style={{ animationDelay: "3s" }}>
            <p className="text-lg leading-relaxed">{p.cliffhanger}</p>
            <p aria-hidden className="blur-lines mt-1 text-lg leading-relaxed text-muted">
              ▆▆▆▆ ▆▆ ▆▆▆▆▆▆ ▆▆▆ ▆▆▆▆▆ ▆▆ ▆▆▆▆▆▆▆ ▆▆▆▆ ▆▆▆ ▆▆▆▆▆▆
            </p>
          </div>

          <div className="reveal-in mt-8 rounded-2xl border border-line bg-card p-5" style={{ animationDelay: "3.6s" }}>
            <p className="font-serif text-xl">A combinação completa abre {p.locked.length} sinais</p>
            <ul className="mt-4 space-y-3">
              {p.locked.map((t) => (
                <li key={t} className="flex gap-3">
                  <span aria-hidden className="mt-0.5">
                    🔒
                  </span>
                  <span>
                    <span className="font-semibold">{t}</span>
                    <span aria-hidden className="blur-lines mt-1 block h-3 w-4/5 rounded bg-line" />
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-muted">
              Mais onde as mãos de vocês se completam, onde podem se desencontrar e um conselho para os dois. Um paga e
              os dois veem, neste mesmo link.
            </p>
            {view.aPaid && !view.paid && (
              <p className="mt-3 rounded-2xl bg-paper px-4 py-3 text-[0.95rem] leading-snug">
                <span className="font-semibold">{view.aName} já pagou a própria leitura.</span> Para abrir a combinação de
                vocês, falta só <span className="font-semibold">R$ {view.price ?? "5,90"}</span>.
              </p>
            )}

            {view.paid || waitingFull ? (
              <div className="mt-5">
                <p className="font-semibold text-ok">✓ Pagamento confirmado</p>
                <p className="mt-2 flex items-center gap-2 text-muted">
                  <span aria-hidden className="inline-block animate-spin text-gold [animation-duration:2.4s]">
                    ✦
                  </span>
                  Cruzando as duas mãos, linha por linha… leva cerca de meio minuto.
                </p>
              </div>
            ) : (
              <PixCheckout
                createUrl={`/api/combinar/${id}/pagamento`}
                statusUrl={(o) => `/api/combinar/${id}/pagamento/${o}`}
                price={view.price ?? "14,90"}
                cta="Abrir a combinação completa"
                emailHint="Para o comprovante e para receber a combinação."
                what="a combinação"
                initialOrder={order}
                onOrderCreated={(o) => {
                  setOrder(o);
                  try {
                    localStorage.setItem(ORDER_KEY(id), JSON.stringify(o));
                  } catch {
                    // sem armazenamento
                  }
                }}
                onPaid={() => {
                  setWaitingFull(true);
                  try {
                    localStorage.removeItem(ORDER_KEY(id));
                  } catch {
                    // sem armazenamento
                  }
                  void load();
                }}
              />
            )}
          </div>
        </>
      )}

      {!mine && (
        <TellInviter
          aName={view.aName}
          score={p.score}
          full={Boolean(view.full)}
          link={`https://www.umsinal.com.br/c/${id}`}
        />
      )}

      <EmailOptIn source="convidado" />
      <div className="mt-8 rounded-2xl border border-line bg-card p-5">
        <p className="font-semibold">E a sua mão sozinha, o que diz?</p>
        <p className="mt-1 text-muted">A leitura individual mostra os sinais só da sua palma.</p>
        <Link href="/leitura" className={`${secondaryBtn} mt-4`}>
          Ler a minha mão
        </Link>
      </div>
      <p className="mt-6 text-center text-xs text-muted">
        Leitura para autoconhecimento e entretenimento, feita com inteligência artificial a partir da tradição da
        quiromancia. A nota de compatibilidade não é científica.
      </p>
    </section>
  );
}

/** Quem respondeu ao convite avisa quem convidou, pelo próprio WhatsApp. */
function TellInviter({ aName, score, full, link }: { aName: string; score: number; full: boolean; link: string }) {
  const first = aName.split(" ")[0];
  const msg = full
    ? `${first}, abri a nossa combinação de mãos no Um Sinal: deu ${score}% ✋✨ Está tudo aqui: ${link}`
    : `${first}, fiz a minha parte da combinação de mãos no Um Sinal: deu ${score}% ✋✨ Olha o resultado: ${link}`;
  return (
    <div className="mt-8 rounded-2xl border border-gold/60 bg-card p-5">
      <p className="font-semibold">Avise {first} do resultado</p>
      <p className="mt-1 text-muted">
        {full
          ? `A combinação completa já está aberta para vocês dois neste link. Mande para ${first} ver também.`
          : `${first} ainda não sabe que você respondeu. Mande o resultado pelo WhatsApp.`}
      </p>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(msg)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("indicar")}
        className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[#1f8f4e] px-6 py-4 text-lg font-semibold text-white transition hover:brightness-110"
      >
        Mandar para {first} no WhatsApp
      </a>
    </div>
  );
}

function FullView({ full }: { full: Full }) {
  const h = "mt-8 font-serif text-2xl";
  return (
    <article className="fact-in">
      <p className="mt-6 text-lg leading-relaxed">{full.intro}</p>
      <h2 className={h}>Os sinais dessa combinação</h2>
      {full.signs.map((s) => (
        <div key={s.title} className="mt-4">
          <p className="font-semibold">{s.title}</p>
          <p className="mt-1 leading-relaxed">{s.text}</p>
        </div>
      ))}
      <h2 className={h}>Onde as mãos se completam</h2>
      {full.strengths.map((t) => (
        <p key={t} className="mt-3 leading-relaxed">
          {t}
        </p>
      ))}
      <h2 className={h}>Onde podem se desencontrar</h2>
      {full.tensions.map((t) => (
        <p key={t} className="mt-3 leading-relaxed">
          {t}
        </p>
      ))}
      <div className="mt-8 rounded-2xl border border-line bg-card p-5">
        <p className="leading-relaxed">{full.advice}</p>
      </div>
    </article>
  );
}
