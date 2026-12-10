"use client";

import { useEffect, useRef, useState } from "react";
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
import { AfterPayQuestion } from "./AfterPayQuestion";
import { ComboInvite } from "./ComboInvite";
import { getSign, setSign, type Moment, type SignName } from "@/lib/sign";

type Hand = "direita" | "esquerda";
type Topic = "Amor" | "Carreira" | "Autoconhecimento" | "Família";
type Answers = { name: string; hand: Hand | null; topic: Topic | null };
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

const TOPICS: Topic[] = ["Amor", "Carreira", "Autoconhecimento", "Família"];

const PREVIEW_STAGES: WaitStage[] = [
  { label: "Observando o formato da mão" },
  { label: "Lendo a linha do coração", line: "coracao" },
  { label: "Lendo a linha da cabeça", line: "cabeca" },
  { label: "Lendo a linha da vida", line: "vida" },
  { label: "Escrevendo a sua prévia" },
];

const fullStages = (topic: string | null): WaitStage[] => [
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

function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: T[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="mt-2 grid grid-cols-2 gap-2"
    >
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`rounded-xl border px-4 py-3 text-left capitalize transition ${
            value === o
              ? "border-henna bg-card font-semibold"
              : "border-line hover:border-muted"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

const primaryBtn =
  "inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";
const secondaryBtn =
  "inline-flex w-full items-center justify-center rounded-full border border-line px-6 py-4 text-lg font-semibold transition hover:border-muted disabled:cursor-not-allowed disabled:opacity-40";

export function ReadingFlow() {
  const [step, setStep] = useState<Step>("sobre");
  const [answers, setAnswers] = useState<Answers>({
    name: "",
    hand: null,
    topic: null,
  });
  const [consent, setConsent] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [reading, setReading] = useState<Reading>({ status: "idle" });
  const [full, setFull] = useState<Full>({ status: "locked" });
  const [pendingOrder, setPendingOrder] = useState<PixOrder | null>(null);
  const [paidOrder, setPaidOrder] = useState<string | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step === "foto") void preloadDetector();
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

  const aboutDone =
    answers.name.trim().length > 0 && answers.hand && answers.topic;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setResult(null);
    setStep("conferindo");
    const r = await checkPalmPhoto(file);
    setResult(r);
    setStep("resultado");
    if (r.ok && r.dataUrl) {
      save({
        name: answers.name.trim(),
        hand: answers.hand,
        topic: answers.topic,
      });
      void requestReading(r.dataUrl);
    }
  }

  async function requestReading(photo: string) {
    setReading({ status: "loading" });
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
    } catch {
      setReading({
        status: "error",
        message: "Sem conexão. Confira a internet e tente de novo.",
      });
    }
  }

  async function requestFull(auth: { orderId: string }, extra: { moment?: Moment } = {}) {
    if (!result?.dataUrl || reading.status !== "done") return;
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
          preview: {
            title: reading.data.title,
            paragraphs: [reading.data.hook, reading.data.cliffhanger],
            locked: reading.data.locked,
          },
          ...auth,
          sign: getSign() ?? undefined,
          moment: extra.moment,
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
      storeOrder(null);
      setPendingOrder(null);
    } catch {
      setFull({
        status: "error",
        message: "Sem conexão. Confira a internet e tente de novo.",
      });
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
      <p className="text-sm text-muted">
        Passo {step === "sobre" ? 1 : 2} de 2
      </p>

      {step === "sobre" && (
        <section>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-1 font-serif text-3xl outline-none"
          >
            Antes da foto, três perguntas
          </h1>

          <label className="mt-6 block font-semibold" htmlFor="nome">
            Seu primeiro nome
          </label>
          <input
            id="nome"
            autoComplete="given-name"
            value={answers.name}
            onChange={(e) => setAnswers({ ...answers, name: e.target.value })}
            className="mt-2 w-full rounded-xl border border-line bg-card px-4 py-3 text-lg outline-none focus:border-henna"
            maxLength={40}
          />

          <p className="mt-6 font-semibold">Com qual mão você escreve?</p>
          <Choice
            label="Mão dominante"
            options={["direita", "esquerda"] as Hand[]}
            value={answers.hand}
            onChange={(hand) => setAnswers({ ...answers, hand })}
          />

          <p className="mt-6 font-semibold">
            O que você mais quer entender agora?
          </p>
          <Choice
            label="Tema da leitura"
            options={TOPICS}
            value={answers.topic}
            onChange={(topic) => setAnswers({ ...answers, topic })}
          />

          <button
            type="button"
            className={`${primaryBtn} mt-8`}
            disabled={!aboutDone}
            onClick={() => setStep("foto")}
          >
            Continuar
          </button>
        </section>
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
          <ul className="mt-5 space-y-2 text-muted">
            <li>
              Palma virada para a câmera, inteira na foto, do punho à ponta dos
              dedos.
            </li>
            <li>Mão aberta, dedos esticados e um pouco afastados.</li>
            <li>Boa luz, de preferência natural, sem flash.</li>
            <li>Fundo liso, sem outras mãos ou pessoas.</li>
          </ul>

          <label className="mt-6 flex cursor-pointer gap-3 rounded-xl border border-line bg-card p-4">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-5 w-5 flex-none accent-[var(--henna)]"
            />
            <span>
              Autorizo o uso desta foto só para gerar a minha leitura. Ela é
              apagada logo depois.{" "}
              <a href="/privacidade" target="_blank" className="underline">
                Política de privacidade
              </a>
            </span>
          </label>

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
              disabled={!consent}
              onClick={() => cameraInput.current?.click()}
            >
              Tirar foto
            </button>
            <button
              type="button"
              className={secondaryBtn}
              disabled={!consent}
              onClick={() => galleryInput.current?.click()}
            >
              Escolher da galeria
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
                  result.dataUrl && void requestReading(result.dataUrl)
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

                <p
                  className="reveal-in mt-6 text-lg leading-relaxed"
                  style={{ animationDelay: "3.6s" }}
                >
                  {reading.data.hook}
                </p>

                {full.status !== "done" && reading.data.cliffhanger && (
                  <div
                    className="reveal-in relative mt-4"
                    style={{ animationDelay: "4.6s" }}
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
                  style={{ animationDelay: "5.4s" }}
                >
                  <p className="font-serif text-xl">
                    Encontramos {reading.data.signsTotal} sinais na sua mão
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    1 revelado · {reading.data.locked.length} bloqueados
                  </p>
                  <ul className="mt-4 space-y-3">
                    <li className="flex gap-3">
                      <span aria-hidden className="mt-0.5 text-ok">
                        ✓
                      </span>
                      <span className="text-muted">{reading.data.title}</span>
                    </li>
                    {reading.data.locked.map((t) => (
                      <li key={t} className="flex gap-3">
                        <span aria-hidden className="mt-0.5">
                          🔒
                        </span>
                        <span>
                          <span className="font-semibold">{t}</span>
                          <span
                            aria-hidden
                            className="blur-lines mt-1 block h-3 w-4/5 rounded bg-line"
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 text-muted">
                    A leitura completa abre todos os sinais e mais as quatro
                    linhas e o formato da sua mão.
                  </p>
                  {full.status !== "done" && (
                    <>
                      {full.status === "locked" && paidOrder && (
                        <AfterPayQuestion
                          name={answers.name.trim()}
                          knownSign={getSign()}
                          onAnswer={({ moment }) => {
                            const id = paidOrder;
                            setPaidOrder(null);
                            void requestFull({ orderId: id }, { moment });
                          }}
                        />
                      )}
                      {full.status === "locked" && !paidOrder && result?.dataUrl && (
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
                          onPaid={(orderId) => setPaidOrder(orderId)}
                        />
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
                          <p className="mt-4 text-muted">
                            A leitura completa leva cerca de meio minuto.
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
                {result?.dataUrl && (
                  <div className="reveal-in" style={{ animationDelay: "6s" }}>
                    <ComboInvite
                      name={answers.name.trim()}
                      photo={result.dataUrl}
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
