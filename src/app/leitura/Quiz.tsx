"use client";

import { useEffect, useRef, useState } from "react";
import { setSign, MOMENTS, type SignName } from "@/lib/sign";
import { signFromDate, SIGN_GLYPH, elementOf } from "@/lib/zodiac";

// Questionário antes da foto: uma pergunta por tela, um toque por resposta.
// Cada resposta volta na leitura. A data de nascimento só serve para calcular o signo e não sai do aparelho.

export type Hand = "direita" | "esquerda";
export type Topic = "Amor" | "Carreira" | "Autoconhecimento" | "Família";
export type Relationship = "Solteiro(a)" | "Num relacionamento" | "É complicado" | "Prefiro não dizer";
export type QuizAnswers = {
  name: string;
  hand: Hand | null;
  topic: Topic | null;
  sign: SignName | null;
  relationship: Relationship | null;
  moment: (typeof MOMENTS)[number] | null;
};

const TOPICS: Topic[] = ["Amor", "Carreira", "Autoconhecimento", "Família"];
const TOPIC_ICON: Record<Topic, string> = { Amor: "💗", Carreira: "💼", Autoconhecimento: "🔮", Família: "🏡" };
const RELATIONSHIPS: Relationship[] = ["Solteiro(a)", "Num relacionamento", "É complicado", "Prefiro não dizer"];
const FOCUS: Record<Topic, string> = {
  Amor: "a sua linha do coração e o monte de Vênus",
  Carreira: "a sua linha do destino e o monte de Júpiter",
  Autoconhecimento: "a sua linha da cabeça e o monte da Lua",
  Família: "a sua linha da vida e o monte de Vênus",
};
const MOMENT_PHRASE: Record<(typeof MOMENTS)[number], string> = {
  "Começando algo novo": "esse começo",
  "Encerrando um ciclo": "esse fim de ciclo",
  "Em dúvida entre dois caminhos": "os dois caminhos à sua frente",
  "Esperando um sinal": "o sinal que você espera",
};
export type QuizStep = "name" | "birth" | "hand" | "heart" | "topic" | "moment";
const ALL_STEPS: QuizStep[] = ["name", "birth", "hand", "heart", "topic", "moment"];
/** Leitura individual: primeiro as perguntas de um toque, o nome por último (16/12: 96% saíam na tela do nome). */
export const INDIVIDUAL_STEPS: QuizStep[] = ["topic", "hand", "heart", "moment", "birth", "name"];

const optionCls = (on: boolean) =>
  `w-full rounded-2xl border px-5 py-4 text-left text-lg transition ${
    on ? "border-henna bg-card font-semibold" : "border-line bg-card/60 hover:border-muted"
  }`;
const primaryBtn =
  "inline-flex w-full items-center justify-center rounded-full bg-henna px-6 py-4 text-lg font-semibold text-henna-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40";

export function Quiz({
  initial,
  onDone,
  steps = ALL_STEPS,
  outro,
  startAt = 0,
  onScreen,
  hero,
}: {
  initial: QuizAnswers;
  onDone: (a: QuizAnswers) => void;
  steps?: QuizStep[];
  /** Texto da tela final; sem ele, mostra o foco da leitura individual. */
  outro?: (a: QuizAnswers) => React.ReactNode;
  /** Começa numa pergunta adiante (ex.: nome já digitado na página inicial). */
  startAt?: number;
  /** Avisa qual tela apareceu (medição do funil). */
  onScreen?: (step: QuizStep | "fim") => void;
  /** Mostrado acima da primeira pergunta (quem chega do anúncio vê o que vai receber). */
  hero?: React.ReactNode;
}) {
  const TOTAL = steps.length;
  const [a, setA] = useState<QuizAnswers>(initial);
  const [i, setI] = useState(startAt);
  // Data digitada: só números; as barras entram sozinhas (25/05/1984).
  const [dateText, setDateText] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  // Ano mais recente da lista (13 anos atrás), calculado no navegador.
  const [maxYear, setMaxYear] = useState(2013);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMaxYear(new Date().getFullYear() - 13);
  }, []);
  const first = a.name.trim().split(" ")[0] || "";

  useEffect(() => {
    onScreen?.(i < TOTAL ? steps[i] : "fim");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  // Leva o foco para a pergunta nova (leitores de tela), mas não na primeira tela.
  useEffect(() => {
    if (i > 0) heading.current?.focus({ preventScroll: true });
  }, [i]);

  const next = () => setI((v) => v + 1);
  const choose = <K extends keyof QuizAnswers>(k: K, v: QuizAnswers[K]) => {
    setA((x) => ({ ...x, [k]: v }));
    setTimeout(next, 260);
  };

  const digits = dateText.replace(/\D/g, "");
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  const daysInMonth = month >= 1 && month <= 12 ? new Date(year >= 1000 ? year : 2000, month, 0).getDate() : 0;
  const dayMonthOk = digits.length >= 4 && day >= 1 && day <= daysInMonth;
  const yearOk = digits.length === 8 && year >= maxYear - 99 && year <= maxYear;
  const dateSign = dayMonthOk ? signFromDate(month, day) : null;
  const dateError =
    digits.length >= 4 && !dayMonthOk
      ? "Confira o dia e o mês."
      : digits.length === 8 && !yearOk
        ? `Confira o ano (entre ${maxYear - 99} e ${maxYear}).`
        : null;
  const onDateChange = (raw: string) => {
    const d = raw.replace(/\D/g, "").slice(0, 8);
    const typingForward = d.length > digits.length;
    let out = d.slice(0, 2);
    if (d.length > 2 || (typingForward && d.length === 2)) out += "/";
    if (d.length > 2) out += d.slice(2, 4);
    if (d.length > 4 || (typingForward && d.length === 4)) out += "/";
    if (d.length > 4) out += d.slice(4);
    setDateText(out);
  };
  const confirmDate = () => {
    if (!dateSign || !yearOk) return;
    setSign(dateSign);
    setA({ ...a, sign: dateSign });
    next();
  };

  const H = (children: React.ReactNode) => (
    <h1 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight outline-none">
      {children}
    </h1>
  );

  return (
    <div>
      {i < TOTAL && (
        <div className="mb-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setI((v) => Math.max(0, v - 1))}
            className={`text-muted ${i === 0 ? "invisible" : ""}`}
            aria-label="Voltar"
          >
            ←
          </button>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-henna transition-all duration-500" style={{ width: `${((i + 1) / (TOTAL + 1)) * 100}%` }} />
          </div>
          <span className="text-sm text-muted">
            {i + 1}/{TOTAL}
          </span>
        </div>
      )}

      <div key={i} className="fact-in">
        {i === 0 && hero}
        {steps[i] === "name" && (
          <section>
            {H(i === 0 ? <>Para começar, como você se chama?</> : <>Por último, como você se chama?</>)}
            <p className="mt-2 text-muted">Só o primeiro nome. É assim que a leitura vai falar com você.</p>
            <input
              id="nome"
              autoComplete="given-name"
              autoFocus={i > 0}
              enterKeyHint="done"
              placeholder="Seu primeiro nome"
              value={a.name}
              maxLength={40}
              onChange={(e) => setA({ ...a, name: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && a.name.trim() && next()}
              className="mt-6 w-full rounded-2xl border border-line bg-card px-5 py-4 text-lg outline-none focus:border-henna"
            />
            <button type="button" className={`${primaryBtn} mt-6`} disabled={!a.name.trim()} onClick={next}>
              Continuar
            </button>
          </section>
        )}

        {steps[i] === "birth" && (
          <section>
            {H(first ? <>{first}, quando você nasceu?</> : <>Quando você nasceu?</>)}
            <p className="mt-2 text-muted">Para cruzar a sua mão com o seu signo. A data não sai do seu celular.</p>
            <input
              aria-label="Data de nascimento"
              inputMode="numeric"
              autoComplete="bday"
              placeholder="DD/MM/AAAA"
              value={dateText}
              onChange={(e) => onDateChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") confirmDate();
              }}
              autoFocus
              maxLength={10}
              className="mt-6 w-full rounded-2xl border border-line bg-card px-4 py-4 text-center font-serif text-3xl tracking-widest placeholder:text-muted/50"
            />
            {dateError && (
              <p role="alert" className="mt-3 text-center text-sm text-gold">
                {dateError}
              </p>
            )}
            {dateSign && (
              <div key={dateSign} className="fact-in mt-6 flex items-center gap-4 rounded-2xl border border-gold/50 bg-card p-5">
                <span aria-hidden className="text-5xl leading-none text-gold">
                  {SIGN_GLYPH[dateSign]}
                </span>
                <div>
                  <p className="font-serif text-2xl">{dateSign}</p>
                  <p className="text-muted">Signo de {elementOf(dateSign)}. Vamos ver se a sua mão concorda.</p>
                </div>
              </div>
            )}
            <button
              type="button"
              className={`${primaryBtn} mt-6`}
              disabled={!dateSign || !yearOk}
              onClick={confirmDate}
            >
              Continuar
            </button>
          </section>
        )}

        {steps[i] === "hand" && (
          <section>
            {H(<>Com qual mão você escreve?</>)}
            <p className="mt-2 text-muted">Na tradição, a mão dominante mostra o que você construiu até aqui.</p>
            <div className="mt-6 grid gap-3">
              {(["direita", "esquerda"] as Hand[]).map((h) => (
                <button key={h} type="button" className={optionCls(a.hand === h)} onClick={() => choose("hand", h)}>
                  Com a {h}
                </button>
              ))}
            </div>
          </section>
        )}

        {steps[i] === "heart" && (
          <section>
            {H(<>E o seu coração, como está?</>)}
            <p className="mt-2 text-muted">A linha do coração se lê de um jeito diferente em cada fase.</p>
            <div className="mt-6 grid gap-3">
              {RELATIONSHIPS.map((r) => (
                <button key={r} type="button" className={optionCls(a.relationship === r)} onClick={() => choose("relationship", r)}>
                  {r}
                </button>
              ))}
            </div>
          </section>
        )}

        {steps[i] === "topic" && (
          <section>
            {H(i === 0 ? <>O que você quer que a sua mão te responda?</> : <>O que você mais quer entender agora?</>)}
            {i === 0 && <p className="mt-2 text-muted">Escolha um tema. A leitura da sua palma vai focar nele.</p>}
            <div className="mt-6 grid gap-3">
              {TOPICS.map((t) => (
                <button key={t} type="button" className={optionCls(a.topic === t)} onClick={() => choose("topic", t)}>
                  <span aria-hidden className="mr-2">
                    {TOPIC_ICON[t]}
                  </span>
                  {t}
                </button>
              ))}
            </div>
          </section>
        )}

        {steps[i] === "moment" && (
          <section>
            {H(<>Que momento você está vivendo?</>)}
            <p className="mt-2 text-muted">Confie na primeira resposta que vier.</p>
            <div className="mt-6 grid gap-3">
              {MOMENTS.map((m) => (
                <button key={m} type="button" className={optionCls(a.moment === m)} onClick={() => choose("moment", m)}>
                  {m}
                </button>
              ))}
            </div>
          </section>
        )}

        {i >= TOTAL && (
          <section className="text-center">
            <p aria-hidden className="text-5xl text-gold">
              {a.sign ? SIGN_GLYPH[a.sign] : "✦"}
            </p>
            {H(first ? <>Tudo pronto, {first}.</> : <>Tudo pronto.</>)}
            {outro ? (
              <div className="mx-auto mt-4 max-w-sm text-lg leading-relaxed text-muted">{outro(a)}</div>
            ) : (
            <p className="mx-auto mt-4 max-w-sm text-lg leading-relaxed text-muted">
              Com o que você contou, vamos olhar com atenção {a.topic ? FOCUS[a.topic] : "as quatro linhas principais"}
              {a.moment ? `, e o que ela diz sobre ${MOMENT_PHRASE[a.moment]}` : ""}.
            </p>
            )}
            <p className="mt-6 text-muted">Agora falta o principal: a sua mão.</p>
            <button
              type="button"
              className={`${primaryBtn} mt-6`}
              onClick={() => onDone(a)}
              disabled={!a.name.trim() || !a.hand || (steps.includes("topic") && !a.topic)}
            >
              Ir para a foto
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
