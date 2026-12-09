"use client";

import { useEffect, useRef, useState } from "react";
import { checkPalmPhoto, preloadDetector, type CheckResult } from "@/lib/palm-check";
import type { Preview } from "@/lib/reading";
import type { FullReading } from "@/lib/full-reading";
import { FullReadingView } from "./FullReadingView";
import { ReadingWait, type WaitStage } from "./ReadingWait";
import { PixCheckout, type PixOrder } from "./PixCheckout";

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
const ORDER_KEY = "um-sinal-pedido";

// Pedido de Pix em andamento, guardado só neste aparelho para a leitura abrir mesmo se a página recarregar
// enquanto a pessoa paga no app do banco. Apagado assim que a leitura completa é entregue.
type SavedOrder = { answers: Answers; photo: string; preview: Preview; order: PixOrder };

function loadOrder(): SavedOrder | null {
  try {
    const raw = sessionStorage.getItem(ORDER_KEY);
    return raw ? (JSON.parse(raw) as SavedOrder) : null;
  } catch {
    return null;
  }
}
function storeOrder(v: SavedOrder | null) {
  try {
    if (v) sessionStorage.setItem(ORDER_KEY, JSON.stringify(v));
    else sessionStorage.removeItem(ORDER_KEY);
  } catch {
    // sem armazenamento: o pagamento segue só nesta página
  }
}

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
    <div role="radiogroup" aria-label={label} className="mt-2 grid grid-cols-2 gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={`rounded-xl border px-4 py-3 text-left capitalize transition ${
            value === o ? "border-henna bg-card font-semibold" : "border-line hover:border-muted"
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
  const [answers, setAnswers] = useState<Answers>({ name: "", hand: null, topic: null });
  const [consent, setConsent] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [reading, setReading] = useState<Reading>({ status: "idle" });
  const [full, setFull] = useState<Full>({ status: "locked" });
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState("");
  const [pendingOrder, setPendingOrder] = useState<PixOrder | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step === "foto") void preloadDetector();
  }, [step]);

  // Retoma um Pix em andamento (por exemplo, se o celular recarregou a página durante o pagamento).
  useEffect(() => {
    const saved = loadOrder();
    if (!saved) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setAnswers(saved.answers);
    setPreview(saved.photo);
    setResult({ ok: true, problems: [], dataUrl: saved.photo, handChecked: true });
    setReading({ status: "done", data: saved.preview });
    setPendingOrder(saved.order);
    setStep("resultado");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const aboutDone = answers.name.trim().length > 0 && answers.hand && answers.topic;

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
      save({ name: answers.name.trim(), hand: answers.hand, topic: answers.topic });
      void requestReading(r.dataUrl);
    }
  }

  async function requestReading(photo: string) {
    setReading({ status: "loading" });
    try {
      const res = await fetch("/api/leitura", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: answers.name.trim(), hand: answers.hand, topic: answers.topic, photo }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setReading({ status: "error", message: data?.error ?? "Não consegui fazer a leitura agora. Tente de novo." });
        return;
      }
      setReading({ status: "done", data: data as Preview });
    } catch {
      setReading({ status: "error", message: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  async function requestFull(auth: { access?: string; orderId?: string }) {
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
          preview: { title: reading.data.title, paragraphs: reading.data.paragraphs },
          ...auth,
          sign: (() => {
            try {
              return sessionStorage.getItem("palma-signo") ?? undefined;
            } catch {
              return undefined;
            }
          })(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setFull({ status: "error", message: data?.error ?? "Não consegui escrever a leitura agora. Tente de novo." });
        return;
      }
      setFull({ status: "done", data: data as FullReading });
      storeOrder(null);
      setPendingOrder(null);
    } catch {
      setFull({ status: "error", message: "Sem conexão. Confira a internet e tente de novo." });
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
          <h1 ref={heading} tabIndex={-1} className="mt-1 font-serif text-3xl outline-none">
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

          <p className="mt-6 font-semibold">O que você mais quer entender agora?</p>
          <Choice
            label="Tema da leitura"
            options={TOPICS}
            value={answers.topic}
            onChange={(topic) => setAnswers({ ...answers, topic })}
          />

          <button type="button" className={`${primaryBtn} mt-8`} disabled={!aboutDone} onClick={() => setStep("foto")}>
            Continuar
          </button>
        </section>
      )}

      {step === "foto" && (
        <section>
          <h1 ref={heading} tabIndex={-1} className="mt-1 font-serif text-3xl outline-none">
            Agora, a foto da sua {handWord}
          </h1>
          <ul className="mt-5 space-y-2 text-muted">
            <li>Palma virada para a câmera, inteira na foto, do punho à ponta dos dedos.</li>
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
              Autorizo o uso desta foto só para gerar a minha leitura. Ela é apagada logo depois.
            </span>
          </label>

          <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
          <input ref={galleryInput} type="file" accept="image/*" hidden onChange={onFile} />

          <div className="mt-6 grid gap-3">
            <button type="button" className={primaryBtn} disabled={!consent} onClick={() => cameraInput.current?.click()}>
              Tirar foto
            </button>
            <button type="button" className={secondaryBtn} disabled={!consent} onClick={() => galleryInput.current?.click()}>
              Escolher da galeria
            </button>
          </div>
          <button type="button" className="mt-4 text-muted underline" onClick={() => setStep("sobre")}>
            Voltar
          </button>
        </section>
      )}

      {(step === "conferindo" || step === "resultado") && (
        <section>
          <h1 ref={heading} tabIndex={-1} className="mt-1 font-serif text-3xl outline-none" aria-live="polite">
            {step === "conferindo"
              ? "Conferindo a foto…"
              : !result?.ok || (reading.status === "done" && !reading.data.isPalm)
                ? "Essa foto não deu certo"
                : reading.status === "done"
                  ? reading.data.title
                  : `Lendo a sua mão, ${answers.name.trim()}…`}
          </h1>

          {preview && reading.status !== "loading" && (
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
              <button type="button" className={`${primaryBtn} mt-6`} onClick={retakePhoto}>
                Tentar outra foto
              </button>
            </>
          )}

          {step === "resultado" && result?.ok && reading.status === "loading" && (
            <ReadingWait stages={PREVIEW_STAGES} stageMs={2200} />
          )}

          {step === "resultado" && result?.ok && reading.status === "error" && (
            <>
              <p className="mt-5 text-bad">{reading.message}</p>
              <button
                type="button"
                className={`${primaryBtn} mt-6`}
                onClick={() => result.dataUrl && void requestReading(result.dataUrl)}
              >
                Tentar de novo
              </button>
            </>
          )}

          {step === "resultado" && reading.status === "done" && !reading.data.isPalm && (
            <>
              <p className="mt-5 text-bad">{reading.data.problem}</p>
              <button type="button" className={`${primaryBtn} mt-6`} onClick={retakePhoto}>
                Tentar outra foto
              </button>
            </>
          )}

          {step === "resultado" && reading.status === "done" && reading.data.isPalm && (
            <>
              <div className="mt-6 space-y-4 text-lg leading-relaxed">
                {reading.data.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <div className="mt-8 rounded-2xl border border-line bg-card p-5">
                <p className="font-serif text-xl">Na leitura completa</p>
                <ul className="mt-3 space-y-2">
                  {reading.data.teaser.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span aria-hidden className="text-gold">✦</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-muted">
                  As quatro linhas, o formato da sua mão e o que elas dizem sobre {answers.topic?.toLowerCase()}.
                </p>
                {full.status !== "done" && (
                  <>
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
                          storeOrder({ answers, photo: result.dataUrl!, preview: reading.data, order });
                        }}
                        onPaid={(orderId) => void requestFull({ orderId })}
                      />
                    )}
                    {full.status === "error" && pendingOrder && (
                      <button
                        type="button"
                        className={`${primaryBtn} mt-4`}
                        onClick={() => void requestFull({ orderId: pendingOrder.orderId })}
                      >
                        Tentar abrir a leitura de novo
                      </button>
                    )}
                    {!showCode ? (
                      <button
                        type="button"
                        className="mt-4 w-full text-center text-sm text-muted underline"
                        onClick={() => setShowCode(true)}
                      >
                        Tenho um código de teste
                      </button>
                    ) : (
                      <form
                        className="mt-4 flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void requestFull({ access: code });
                        }}
                      >
                        <label htmlFor="codigo" className="sr-only">
                          Código de teste
                        </label>
                        <input
                          id="codigo"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          autoCapitalize="none"
                          autoCorrect="off"
                          placeholder="Código de teste"
                          className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-4 py-3 outline-none focus:border-henna"
                        />
                        <button
                          type="submit"
                          disabled={!code.trim() || full.status === "loading"}
                          className="rounded-xl bg-ink px-4 py-3 font-semibold text-paper disabled:opacity-40"
                        >
                          Liberar
                        </button>
                      </form>
                    )}
                    {full.status === "loading" && (
                      <>
                        <p className="mt-4 text-muted">A leitura completa leva cerca de meio minuto.</p>
                        <ReadingWait stages={fullStages(answers.topic)} stageMs={4500} />
                      </>
                    )}
                    {full.status === "error" && <p className="mt-4 text-bad">{full.message}</p>}
                  </>
                )}
              </div>
              {full.status === "done" && <FullReadingView reading={full.data} />}
            </>
          )}
        </section>
      )}
    </div>
  );
}
