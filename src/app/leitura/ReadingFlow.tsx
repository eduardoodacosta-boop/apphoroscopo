"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  checkPalmPhoto,
  preloadDetector,
  type CheckResult,
} from "@/lib/palm-check";
import type { Preview } from "@/lib/reading";
import type { FullReading } from "@/lib/full-reading";
import { FullReadingView } from "./FullReadingView";
import { ReadingWait, type WaitStage } from "./ReadingWait";
import { MappedPalm } from "./MappedPalm";
import { PixCheckout, type PixOrder } from "./PixCheckout";
import { loadPending, storePending } from "@/lib/pending-order";
import { BonusQuestion } from "./BonusQuestion";
import { TrustBlock } from "./TrustBlock";
import { PreviewEmail } from "./PreviewEmail";
import { ComboInvite } from "./ComboInvite";
import { INDIVIDUAL_STEPS, Quiz, type QuizAnswers } from "./Quiz";
import { START_NAME_KEY } from "@/components/StartForm";
import { getSign, setSign, type SignName } from "@/lib/sign";
import { measureFacts, measureHand, type HandMeasures } from "@/lib/palm-measure";
import { PreviewProof } from "./PreviewProof";
import { SaveReading } from "./SaveReading";
import { captureTestCode, getTestCode } from "@/lib/test-code";
import { track } from "@/lib/track";
import type { MetricEvent } from "@/lib/metrics";
import { ShareReading } from "./ShareReading";

type Answers = QuizAnswers;
type Step = "sobre" | "foto" | "conferindo" | "resultado";
type Reading =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; data: Preview }
  | { status: "error"; message: string };
type Full =
  | { status: "locked" }
  | { status: "loading" }
  | { status: "done"; data: FullReading }
  | { status: "error"; message: string };


const PREVIEW_STAGES: WaitStage[] = [
  { label: "Observando o formato da mão" },
  { label: "Lendo a linha do coração", line: "coracao" },
  { label: "Lendo a linha da cabeça", line: "cabeca" },
  { label: "Lendo a linha da vida", line: "vida" },
  { label: "Escrevendo a sua prévia" },
];

const fullStages = (topic: string | null): WaitStage[] => [
  { label: "Abrindo os sinais bloqueados" },
  { label: "Medindo palma e dedos" },
  { label: "Aprofundando a linha do coração", line: "coracao" },
  { label: "Aprofundando a linha da cabeça", line: "cabeca" },
  { label: "Aprofundando a linha da vida", line: "vida" },
  { label: "Procurando a linha do destino", line: "destino" },
  { label: `Relacionando tudo com ${topic?.toLowerCase() ?? "o seu tema"}` },
  { label: "Escrevendo a sua leitura completa" },
];
const STORAGE_KEY = "palma-leitura";
// A prévia não aparece antes disso: a leitura precisa de tempo para ter peso.
const PREVIEW_MIN_MS = 16000;
// Pedido de Pix em andamento: ver src/lib/pending-order.ts.
type SavedOrder = {
  answers: Answers;
  photo: string;
  size?: CheckResult["size"];
  landmarks?: CheckResult["landmarks"];
  preview: Preview;
  order: PixOrder;
  sign?: SignName | null;
};
const loadOrder = () => {
  const v = loadPending<SavedOrder>();
  // Pedido salvo por uma versão antiga da prévia: não dá para retomar com a tela nova.
  return v && Array.isArray(v.preview?.locked) ? v : null;
};
const storeOrder = (v: SavedOrder | null) => storePending(v);

function save(data: object) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Sem armazenamento: a leitura segue só na memória desta página.
  }
}

const primaryBtn =
  "inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryBtn =
  "inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-4 text-lg font-semibold transition hover:border-muted disabled:cursor-not-allowed disabled:opacity-40";

/** O sinal mais forte da mão: a primeira coisa que a pessoa lê na prévia. */
function WowCard({ wow, hook }: { wow: { see: string; reveal: string } | null; hook: string }) {
  if (!wow) return <p className="reveal-in mt-6 text-lg leading-relaxed">{hook}</p>;
  return (
    <section className="reveal-in mt-6 rounded-3xl border border-gold/60 bg-card p-5 sm:p-6" style={{ animationDelay: "3.6s" }}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">O sinal mais forte da sua mão</p>
      <p className="mt-3 text-[1.15rem] font-semibold leading-snug">{wow.see}</p>
      <p className="mt-1 text-sm text-muted">✋ Confira agora na sua palma.</p>
      <p className="mt-4 font-serif text-[1.35rem] leading-snug">{wow.reveal}</p>
    </section>
  );
}

/** Motivo principal da recusa da foto, para o painel. */
function rejectionEvent(problem: string): MetricEvent {
  const p = problem.toLowerCase();
  if (p.includes("escura")) return "recusa_escura";
  if (p.includes("clara")) return "recusa_clara";
  if (p.includes("tremida") || p.includes("desfocada")) return "recusa_tremida";
  if (p.includes("não encontrei")) return "recusa_sem_mao";
  if (p.includes("mais de uma")) return "recusa_duas_maos";
  if (p.includes("fora da foto")) return "recusa_cortada";
  if (p.includes("longe")) return "recusa_longe";
  if (p.includes("dedos")) return "recusa_dedos";
  return "recusa_outra";
}

export function ReadingFlow() {
  const [step, setStep] = useState<Step>("sobre");
  const [answers, setAnswers] = useState<Answers>({
    name: "",
    hand: null,
    topic: null,
    sign: null,
    relationship: null,
    moment: null,
  });
  // Nome digitado na página inicial: o questionário começa na pergunta seguinte.
  const [quizStart, setQuizStart] = useState<number | null>(null);
  useEffect(() => {
    let n: string | null = null;
    try {
      n = sessionStorage.getItem(START_NAME_KEY);
    } catch {
      // sem armazenamento
    }
    /* eslint-disable react-hooks/set-state-in-effect */
    if (n) setAnswers((a) => ({ ...a, name: n }));
    setQuizStart(n ? 1 : 0);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const measures = useMemo(() => measureHand(result?.landmarks, result?.size), [result]);
  const [reading, setReading] = useState<Reading>({ status: "idle" });
  const [full, setFull] = useState<Full>({ status: "locked" });
  const [pendingOrder, setPendingOrder] = useState<PixOrder | null>(null);
  // Pedido pago cuja leitura completa já saiu (para o PDF).
  const [doneOrder, setDoneOrder] = useState<string | null>(null);
  // Modo de teste do dono do site (?teste=CODIGO): botão para abrir a completa sem Pix.
  const [testCode, setTestCode] = useState<string | null>(null);
  useEffect(() => {
    track("inicio");
    captureTestCode();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTestCode(getTestCode());
  }, []);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fullBusy = useRef(false);
  const [showAllLocked, setShowAllLocked] = useState(false);
  const galleryInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step === "foto") {
      track("tela_foto");
      void preloadDetector();
    }
  }, [step]);

  // Retoma um Pix em andamento (página fechada ou recarregada durante o pagamento, até 24 h).
  useEffect(() => {
    const saved = loadOrder();
    if (!saved) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setAnswers(saved.answers);
    setPreview(saved.photo);
    setResult({
      ok: true,
      problems: [],
      dataUrl: saved.photo,
      size: saved.size,
      landmarks: saved.landmarks,
      handChecked: true,
    });
    setReading({ status: "done", data: saved.preview });
    setPendingOrder(saved.order);
    if (saved.sign && !getSign()) setSign(saved.sign);
    setStep("resultado");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);


  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    track("foto_enviada");
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setStep("conferindo");
    const r = await checkPalmPhoto(file);
    setResult(r);
    setStep("resultado");
    if (!r.ok) {
      track("foto_recusada");
      track(rejectionEvent(r.problems[0] ?? ""));
    }
    if (r.ok && r.dataUrl) {
      save({
        name: answers.name.trim(),
        hand: answers.hand,
        topic: answers.topic,
      });
      void requestReading(r.dataUrl, measureHand(r.landmarks, r.size));
    }
  }

  async function requestReading(photo: string, m: HandMeasures | null) {
    setReading({ status: "loading" });
    track("foto");
    const started = Date.now();
    const hold = () => new Promise((r) => setTimeout(r, Math.max(0, PREVIEW_MIN_MS - (Date.now() - started))));
    try {
      const res = await fetch("/api/leitura", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: answers.name.trim(),
          hand: answers.hand,
          topic: answers.topic,
          photo,
          sign: answers.sign ?? getSign() ?? undefined,
          relationship: answers.relationship ?? undefined,
          moment: answers.moment ?? undefined,
          measures: m ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setReading({
          status: "error",
          message:
            data?.error ?? "Não consegui fazer a leitura agora. Tente de novo.",
        });
        return;
      }
      // Recusa de foto aparece logo; a prévia de verdade respeita o tempo mínimo da leitura.
      if ((data as Preview).isPalm) await hold();
      setReading({ status: "done", data: data as Preview });
      if ((data as Preview).isPalm) track("previa");
    } catch {
      setReading({
        status: "error",
        message: "Sem conexão. Confira a internet e tente de novo.",
      });
    }
  }

  async function requestFull(auth: { orderId: string }) {
    if (!result?.dataUrl || reading.status !== "done") return;
    // O aviso de pagamento pode chegar duas vezes (consulta + webhook): um pedido por vez.
    if (fullBusy.current) return;
    fullBusy.current = true;
    setFull({ status: "loading" });
    try {
      const res = await fetch("/api/leitura-completa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: answers.name.trim(),
          hand: answers.hand,
          topic: answers.topic,
          photo: result.dataUrl,
          measures: measures ?? undefined,
          preview: {
            title: reading.data.title,
            paragraphs: [
              ...(reading.data.wow ? [`${reading.data.wow.see} ${reading.data.wow.reveal}`] : []),
              ...(reading.data.evidence ?? []).map((e) => `${e.see} ${e.means}`),
              reading.data.hook,
              reading.data.cliffhanger,
            ],
            locked: reading.data.locked,
          },
          ...auth,
          testCode: auth.orderId.startsWith("teste-") ? testCode ?? undefined : undefined,
          sign: answers.sign ?? getSign() ?? undefined,
          relationship: answers.relationship ?? undefined,
          moment: answers.moment ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setFull({
          status: "error",
          message:
            data?.error ??
            "Não consegui escrever a leitura agora. Tente de novo.",
        });
        return;
      }
      setFull({ status: "done", data: data as FullReading });
      track("completa");
      setDoneOrder(auth.orderId);
      storeOrder(null);
      setPendingOrder(null);
    } catch {
      setFull({
        status: "error",
        message: "Sem conexão. Confira a internet e tente de novo.",
      });
    } finally {
      fullBusy.current = false;
    }
  }

  function retakePhoto() {
    storeOrder(null);
    setPendingOrder(null);
    setFull({ status: "locked" });
    setReading({ status: "idle" });
    setResult(null);
    setStep("foto");
  }

  const handWord = answers.hand ? `mão ${answers.hand}` : "mão dominante";

  return (
    <div>
      {step === "sobre" && quizStart !== null && (
        <Quiz
          initial={answers}
          steps={answers.name.trim() ? INDIVIDUAL_STEPS.filter((s) => s !== "name") : INDIVIDUAL_STEPS}
          startAt={0}
          hero={
            <div className="mb-5 flex items-center gap-3 rounded-2xl border border-line bg-card p-2 pr-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/demo/palma-linhas.jpg"
                alt="Palma de mão com as linhas do coração, da cabeça e da vida desenhadas em dourado"
                width={720}
                height={560}
                className="block h-16 w-16 flex-none rounded-xl object-cover"
              />
              <p className="text-sm leading-snug text-muted">
                <span className="font-medium text-ink">A sua mão, lida por foto.</span> Prévia grátis em 1 minuto, sem cadastro.
              </p>
            </div>
          }
          onScreen={(s) => track(`q_${s}` as MetricEvent)}
          onDone={(a) => {
            try {
              sessionStorage.removeItem(START_NAME_KEY);
            } catch {
              // sem armazenamento
            }
            setAnswers(a);
            setStep("foto");
          }}
        />
      )}

      {step === "foto" && (
        <section>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-1 font-serif text-3xl outline-none"
          >
            Agora, a foto da sua {handWord}
          </h1>
          <div className="mt-5 flex items-start gap-4">
            <figure className="w-28 flex-none">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/demo/palma.jpg"
                alt="Exemplo: palma aberta, inteira na foto, dedos esticados, fundo liso"
                width={760}
                height={1013}
                className="block w-full rounded-2xl border border-line"
              />
              <figcaption className="mt-1 text-center text-sm text-muted">Assim ✓</figcaption>
            </figure>
            <ul className="space-y-2 text-[1.0625rem] leading-snug">
              <li>✓ Palma inteira, do punho à ponta dos dedos</li>
              <li>✓ Dedos esticados</li>
              <li>✓ Boa luz, sem flash</li>
            </ul>
          </div>
          <p className="mt-4 text-muted">
            Dica: segure o celular com uma mão e fotografe a palma da outra. Se ficar difícil, peça ajuda a alguém.
          </p>

          <p className="mt-5 rounded-2xl border border-line bg-card px-4 py-3 text-sm leading-snug">
            🔒 A foto serve só para gerar a sua leitura e é apagada logo depois.{" "}
            <a href="/privacidade" target="_blank" className="underline">
              Política de privacidade
            </a>
            . Ao tocar no botão, você autoriza esse uso.
          </p>

          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={onFile}
          />
          <input
            ref={galleryInput}
            type="file"
            accept="image/*"
            hidden
            onChange={onFile}
          />

          <div className="mt-6 grid gap-3">
            <button
              type="button"
              className={primaryBtn}
              onClick={() => cameraInput.current?.click()}
            >
              📷 Autorizar e tirar a foto
            </button>
            <button
              type="button"
              className={secondaryBtn}
              onClick={() => galleryInput.current?.click()}
            >
              Autorizar e escolher da galeria
            </button>
          </div>
          <button
            type="button"
            className="mt-4 text-muted underline"
            onClick={() => setStep("sobre")}
          >
            Voltar
          </button>
        </section>
      )}

      {(step === "conferindo" || step === "resultado") && (
        <section>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-1 font-serif text-3xl outline-none"
            aria-live="polite"
          >
            {step === "conferindo"
              ? "Conferindo a foto…"
              : !result?.ok ||
                  (reading.status === "done" && !reading.data.isPalm)
                ? "Essa foto não deu certo"
                : reading.status === "done"
                  ? reading.data.title
                  : `Lendo a sua mão, ${answers.name.trim()}…`}
          </h1>

          {preview &&
            reading.status !== "loading" &&
            !(reading.status === "done" && reading.data.isPalm) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="Sua foto"
                className={`mt-5 w-full rounded-2xl border border-line object-contain ${reading.status === "done" ? "max-h-40" : "max-h-80"}`}
              />
            )}

          {step === "resultado" && result && !result.ok && (
            <>
              <ul className="mt-5 space-y-2">
                {result.problems.map((p) => (
                  <li key={p} className="flex gap-2 text-bad">
                    <span aria-hidden>✕</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`${primaryBtn} mt-6`}
                onClick={retakePhoto}
              >
                Tentar outra foto
              </button>
            </>
          )}

          {step === "resultado" &&
            result?.ok &&
            reading.status === "loading" && (
              <ReadingWait
                stages={PREVIEW_STAGES}
                stageMs={PREVIEW_MIN_MS / PREVIEW_STAGES.length}
                askSign
                optIn={{ name: answers.name.trim(), source: "espera-leitura" }}
                visual={(line) =>
                  result.dataUrl && (
                    <MappedPalm
                      mode="scan"
                      photo={result.dataUrl}
                      size={result.size}
                      landmarks={result.landmarks}
                      activeLine={line}
                    />
                  )
                }
              />
            )}

          {step === "resultado" && result?.ok && reading.status === "error" && (
            <>
              <p className="mt-5 text-bad">{reading.message}</p>
              <button
                type="button"
                className={`${primaryBtn} mt-6`}
                onClick={() =>
                  result.dataUrl && void requestReading(result.dataUrl, measures)
                }
              >
                Tentar de novo
              </button>
            </>
          )}

          {step === "resultado" &&
            reading.status === "done" &&
            !reading.data.isPalm && (
              <>
                <p className="mt-5 text-bad">{reading.data.problem}</p>
                <button
                  type="button"
                  className={`${primaryBtn} mt-6`}
                  onClick={retakePhoto}
                >
                  Tentar outra foto
                </button>
              </>
            )}

          {step === "resultado" &&
            reading.status === "done" &&
            reading.data.isPalm && (
              <>
                {result?.dataUrl && (
                  <MappedPalm
                    photo={result.dataUrl}
                    size={result.size}
                    landmarks={result.landmarks}
                  />
                )}

                <WowCard
                  wow={
                    reading.data.wow ??
                    (reading.data.evidence?.[0]
                      ? { see: reading.data.evidence[0].see, reveal: reading.data.evidence[0].means }
                      : null)
                  }
                  hook={reading.data.hook}
                />

                <details className="reveal-in mt-4 rounded-2xl border border-line" style={{ animationDelay: "4.4s" }}>
                  <summary className="cursor-pointer px-4 py-3 font-semibold">
                    Ver tudo o que eu medi na sua mão
                  </summary>
                  <div className="px-1 pb-4">
                    <PreviewProof facts={measureFacts(measures)} evidence={reading.data.evidence ?? []} />
                    {reading.data.wow && (
                      <p className="mt-5 px-4 text-lg leading-relaxed">{reading.data.hook}</p>
                    )}
                  </div>
                </details>

                {full.status !== "done" && reading.data.cliffhanger && (
                  <div
                    className="reveal-in relative mt-4"
                    style={{ animationDelay: "5s" }}
                  >
                    <p className="text-lg leading-relaxed">
                      {reading.data.cliffhanger}
                    </p>
                    <p
                      aria-hidden
                      className="blur-lines mt-1 text-lg leading-relaxed text-muted"
                    >
                      ▆▆▆▆ ▆▆ ▆▆▆▆▆▆ ▆▆▆ ▆▆▆▆▆ ▆▆ ▆▆▆▆▆▆▆ ▆▆▆▆ ▆▆▆ ▆▆▆▆▆▆
                    </p>
                  </div>
                )}

                <div
                  className="reveal-in mt-8 rounded-2xl border border-line bg-card p-5"
                  style={{ animationDelay: "5.8s" }}
                >
                  <p className="font-serif text-xl">
                    Encontramos {reading.data.signsTotal} sinais na sua mão
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {full.status === "done"
                      ? "Todos abertos na sua leitura completa, logo abaixo ↓"
                      : `1 revelado · ${reading.data.locked.length} bloqueados`}
                  </p>
                  <ul className="mt-4 space-y-3">
                    <li className="flex gap-3">
                      <span aria-hidden className="mt-0.5 text-ok">
                        ✓
                      </span>
                      <span className="text-muted">{reading.data.title}</span>
                    </li>
                    {(full.status === "done" || showAllLocked ? reading.data.locked : reading.data.locked.slice(0, 3)).map((t) => (
                      <li key={t} className="flex gap-3">
                        <span aria-hidden className="mt-0.5">
                          {full.status === "done" ? "🔓" : "🔒"}
                        </span>
                        <span>
                          <span className="font-semibold">{t}</span>
                          {full.status !== "done" && (
                            <span
                              aria-hidden
                              className="blur-lines mt-1 block h-3 w-4/5 rounded bg-line"
                            />
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {full.status !== "done" && !showAllLocked && reading.data.locked.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setShowAllLocked(true)}
                      className="mt-3 text-sm font-semibold text-gold underline"
                    >
                      + {reading.data.locked.length - 3} sinais bloqueados
                    </button>
                  )}
                  <p className="mt-5 text-muted">
                    A leitura completa abre todos os sinais e mais as quatro
                    linhas e o formato da sua mão.
                  </p>
                  {full.status === "locked" && (
                    <p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-[0.95rem] leading-snug">
                      <span className="font-semibold">Até aqui foi grátis.</span> A leitura
                      completa custa <span className="font-semibold">R$ 9,90</span>, por Pix,
                      e é opcional: você só paga se quiser continuar.
                    </p>
                  )}
                  {full.status === "locked" && <TrustBlock />}
                  {full.status !== "done" && (
                    <>
                      {full.status === "locked" && testCode && (
                        <button
                          type="button"
                          onClick={() => void requestFull({ orderId: `teste-${Date.now().toString(36)}` })}
                          className="mt-5 w-full rounded-full border-2 border-dashed border-gold px-6 py-3 font-semibold text-gold"
                        >
                          Modo teste: abrir a leitura completa sem Pix
                        </button>
                      )}
                      {full.status === "locked" && result?.dataUrl && (
                        <PixCheckout
                          payload={{
                            name: answers.name.trim(),
                            hand: answers.hand,
                            topic: answers.topic,
                            photo: result.dataUrl,
                          }}
                          initialOrder={pendingOrder}
                          onOrderCreated={(order) => {
                            setPendingOrder(order);
                            storeOrder({
                              answers,
                              photo: result.dataUrl!,
                              size: result.size,
                              landmarks: result.landmarks,
                              preview: reading.data,
                              order,
                              sign: getSign(),
                            });
                          }}
                          onPaid={(orderId) => void requestFull({ orderId })}
                        />
                      )}
                      {full.status === "locked" && !pendingOrder && reading.data.previewId && (
                        <PreviewEmail previewId={reading.data.previewId} name={answers.name.trim()} />
                      )}
                      {full.status === "error" && pendingOrder && (
                        <button
                          type="button"
                          className={`${primaryBtn} mt-4`}
                          onClick={() =>
                            void requestFull({ orderId: pendingOrder.orderId })
                          }
                        >
                          Tentar abrir a leitura de novo
                        </button>
                      )}
                      {full.status === "loading" && (
                        <>
                          {pendingOrder && (
                            <p className="mt-4 text-sm font-semibold text-ok">✓ Pagamento confirmado</p>
                          )}
                          <p className="mt-2 font-serif text-xl">
                            Abrindo os seus {reading.data.locked.length} sinais bloqueados
                          </p>
                          <p className="mt-1 text-muted">
                            E as quatro linhas da sua mão. Leva cerca de meio minuto.
                          </p>
                          <ReadingWait
                            stages={fullStages(answers.topic)}
                            stageMs={4500}
                            visual={(line) =>
                              result?.dataUrl && (
                                <MappedPalm
                                  mode="scan"
                                  photo={result.dataUrl}
                                  size={result.size}
                                  landmarks={result.landmarks}
                                  activeLine={line}
                                />
                              )
                            }
                          />
                        </>
                      )}
                      {full.status === "error" && (
                        <p className="mt-4 text-bad">{full.message}</p>
                      )}
                    </>
                  )}
                </div>
                {full.status === "done" && (
                  <FullReadingView reading={full.data} />
                )}
                {full.status === "done" && doneOrder && (
                  <BonusQuestion orderId={doneOrder} name={answers.name.trim()} />
                )}
                {full.status === "done" && doneOrder && (
                  <SaveReading orderId={doneOrder} photo={result?.dataUrl} landmarks={result?.landmarks} />
                )}
                {full.status === "done" && <ShareReading title={full.data.title} />}
                {result?.dataUrl && (
                  <div className="reveal-in" style={{ animationDelay: "6s" }}>
                    <ComboInvite
                      name={answers.name.trim()}
                      photo={result.dataUrl}
                      profile={reading.data.profile}
                      sign={answers.sign ?? getSign()}
                      paidOrderId={full.status === "done" ? doneOrder : null}
                    />
                  </div>
                )}
              </>
            )}
        </section>
      )}
    </div>
  );
}
