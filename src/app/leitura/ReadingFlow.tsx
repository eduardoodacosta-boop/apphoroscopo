"use client";

import { useEffect, useRef, useState } from "react";
import { checkPalmPhoto, preloadDetector, type CheckResult } from "@/lib/palm-check";

type Hand = "direita" | "esquerda";
type Topic = "Amor" | "Carreira" | "Autoconhecimento" | "Família";
type Answers = { name: string; hand: Hand | null; topic: Topic | null };
type Step = "sobre" | "foto" | "conferindo" | "resultado";

const TOPICS: Topic[] = ["Amor", "Carreira", "Autoconhecimento", "Família"];
const STORAGE_KEY = "palma-leitura";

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
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step === "foto") void preloadDetector();
  }, [step]);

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
    if (r.ok) save({ ...answers, name: answers.name.trim(), photo: r.dataUrl, handChecked: r.handChecked });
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
              : result?.ok
                ? `Foto aprovada, ${answers.name.trim()}`
                : "Essa foto não deu certo"}
          </h1>

          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Sua foto" className="mt-5 max-h-80 w-full rounded-2xl border border-line object-contain" />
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
              <button type="button" className={`${primaryBtn} mt-6`} onClick={() => setStep("foto")}>
                Tentar outra foto
              </button>
            </>
          )}

          {step === "resultado" && result?.ok && (
            <div className="mt-5 rounded-2xl border border-line bg-card p-5">
              <p className="text-ok">
                {result.handChecked
                  ? "A palma está nítida, bem iluminada e inteira na foto."
                  : "A foto está nítida e bem iluminada."}
              </p>
              <p className="mt-3 text-muted">Protótipo: a prévia da leitura entra aqui na próxima etapa.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
