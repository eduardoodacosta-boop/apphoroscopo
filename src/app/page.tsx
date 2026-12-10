import Link from "next/link";
import { PalmArt } from "@/components/PalmArt";
import { ResumeBanner } from "@/components/ResumeBanner";

const TRUST = ["Sem cadastro", "Pronta em 1 minuto", "Foto apagada depois da leitura"];

const EXAMPLE = [
  {
    seen: "Linha da cabeça longa, descendo de leve em direção ao pulso",
    means: "Imaginação forte: você pensa nas possibilidades antes de decidir.",
  },
  {
    seen: "Linha do coração terminando entre o indicador e o médio",
    means: "Equilíbrio entre se entregar e se proteger nos afetos.",
  },
  {
    seen: "Linha do destino nítida a partir do meio da palma",
    means: "Um rumo profissional que ganhou forma com o tempo, não desde cedo.",
  },
  {
    seen: "Palma quadrada e dedos longos, a mão de ar da tradição",
    means: "Curiosidade e prazer em aprender, conversar e trocar ideias.",
  },
];

const LINES = [
  { t: "Linha do coração", d: "Como você ama, se apega e lida com as emoções." },
  { t: "Linha da cabeça", d: "Seu jeito de pensar, decidir e aprender." },
  { t: "Linha da vida", d: "Sua energia, seus ritmos e as grandes mudanças de fase." },
  { t: "Linha do destino", d: "Trabalho, vocação e o rumo que você está construindo." },
];

const HISTORY = [
  { when: "Índia antiga", what: "Onde a leitura das mãos provavelmente nasceu." },
  { when: "China, Pérsia, Egito e Grécia", what: "Por onde a prática se espalhou e ganhou método." },
  { when: "Renascimento", what: "Volta a ser estudada na Europa depois de séculos em baixa." },
  { when: "Século XIX", what: "D'Arpentigny e Cheiro popularizam a quiromancia no Ocidente." },
];

const STEPS = [
  { t: "Responda 3 perguntas", d: "Seu nome, sua mão dominante e o tema que mais te interessa agora." },
  { t: "Fotografe a palma", d: "Mão aberta, dedos esticados, boa luz. O site confere a foto na hora." },
  { t: "Leia a prévia grátis", d: "Se quiser a leitura completa, ela custa R$ 14,90 no Pix ou no cartão." },
];

const IS = [
  "Uma leitura feita a partir das linhas e do formato da sua mão",
  "Interpretação fiel à tradição da quiromancia",
  "Um convite para refletir sobre o tema que você escolheu",
];
const IS_NOT = [
  "Previsão garantida do futuro",
  "Diagnóstico de saúde ou conselho financeiro",
  "Ciência: é tradição e autoconhecimento",
];

const FAQ = [
  {
    q: "Quem faz a leitura?",
    a: "Uma inteligência artificial que segue os princípios da quiromancia tradicional e analisa os traços visíveis da sua mão. Por isso a leitura sai em um minuto e custa pouco.",
  },
  {
    q: "A leitura é mesmo da minha mão?",
    a: "Sim. Ela cita traços que aparecem na sua foto, como o comprimento e a curva das linhas e o formato da palma. Duas mãos diferentes recebem leituras diferentes.",
  },
  {
    q: "Isso é confiável?",
    a: "A quiromancia é uma tradição de autoconhecimento, não uma ciência. Use a leitura para refletir e se divertir, não para decidir sobre saúde, dinheiro ou relacionamentos.",
  },
  {
    q: "Minha foto fica guardada?",
    a: "Não. A foto serve só para gerar a sua leitura e é apagada em seguida.",
  },
  {
    q: "Qual mão eu fotografo?",
    a: "Comece pela mão dominante, a que você usa para escrever. Na tradição, ela mostra o que você construiu até aqui.",
  },
  {
    q: "E se eu não gostar da leitura completa?",
    a: "Você pode pedir o dinheiro de volta em até 7 dias após a compra.",
  },
];

function Cta() {
  return (
    <Link
      href="/leitura"
      className="inline-flex items-center justify-center rounded-full bg-henna px-7 py-4 text-lg font-semibold text-henna-ink shadow-sm transition hover:brightness-110 active:brightness-95"
    >
      Ler minha mão grátis
    </Link>
  );
}

function Check({ ok }: { ok: boolean }) {
  return (
    <span aria-hidden className={`mt-0.5 w-5 flex-none font-semibold ${ok ? "text-ok" : "text-bad"}`}>
      {ok ? "✓" : "✕"}
    </span>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16">
      <ResumeBanner />
      <section className="grid items-center gap-6 pt-10 pb-14 md:grid-cols-[1.1fr_1fr] md:gap-10 md:pt-16">
        <div>
          <h1 className="font-serif text-[2.5rem] leading-[1.05] md:text-[3.6rem]">
            Nenhuma mão tem as mesmas linhas que a sua.
          </h1>
          <p className="mt-5 max-w-[48ch] text-lg text-muted">
            A quiromancia lê essas linhas há milhares de anos. Fotografe a palma e receba uma leitura feita a partir
            dos traços da sua mão, não um texto pronto. A prévia é grátis e sai em um minuto.
          </p>
          <div className="mt-8">
            <Cta />
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {TRUST.map((t) => (
                <li key={t} className="flex gap-1.5">
                  <span aria-hidden className="text-ok">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <PalmArt className="mx-auto w-full max-w-[300px] md:max-w-[360px]" />
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Uma leitura das suas linhas</h2>
        <p className="mt-3 max-w-[62ch] text-muted">
          Toda leitura parte do que aparece na sua foto: comprimento, profundidade, curva e cruzamentos das linhas,
          o formato da palma e o tamanho dos dedos. Cada traço é interpretado pela tradição da quiromancia e ligado
          ao tema que você escolheu.
        </p>

        <figure className="mt-8 rounded-2xl border border-line bg-card p-5 md:p-7">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-serif text-xl">Exemplo de prévia, tema Carreira</span>
            <span className="text-sm text-muted">Mão ilustrativa</span>
          </figcaption>
          <div className="mt-5 hidden grid-cols-2 gap-6 text-sm text-muted md:grid">
            <span>O que aparece na mão</span>
            <span>O que a tradição diz</span>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {EXAMPLE.map((e) => (
              <li key={e.seen} className="grid gap-1 py-4 md:grid-cols-2 md:gap-6">
                <span className="font-semibold">{e.seen}</span>
                <span className="text-muted">{e.means}</span>
              </li>
            ))}
          </ul>
        </figure>

        <dl className="mt-10 grid gap-x-10 gap-y-5 md:grid-cols-2">
          {LINES.map((l) => (
            <div key={l.t}>
              <dt className="font-semibold">{l.t}</dt>
              <dd className="mt-1 text-muted">{l.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Uma tradição de milhares de anos</h2>
        <ol className="relative mt-8 grid gap-6 md:grid-cols-4 md:gap-4">
          <span aria-hidden className="absolute top-[7px] right-0 left-0 hidden h-px bg-line md:block" />
          <span aria-hidden className="absolute top-0 bottom-0 left-[7px] w-px bg-line md:hidden" />
          {HISTORY.map((h) => (
            <li key={h.when} className="relative pl-8 md:pt-8 md:pl-0">
              <span
                aria-hidden
                className="absolute top-0 left-0 h-[15px] w-[15px] rounded-full border-2 border-gold bg-paper"
              />
              <p className="font-semibold">{h.when}</p>
              <p className="mt-1 text-muted">{h.what}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted">Fonte: Encyclopaedia Britannica, verbete &ldquo;palmistry&rdquo;.</p>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Como funciona</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="flex gap-4">
              <span className="w-6 flex-none font-serif text-3xl leading-none text-gold">{i + 1}</span>
              <div>
                <h3 className="font-semibold">{s.t}</h3>
                <p className="mt-1 text-muted">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">O que a leitura é, e o que não é</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <ul className="space-y-3">
            {IS.map((t) => (
              <li key={t} className="flex gap-2">
                <Check ok />
                {t}
              </li>
            ))}
          </ul>
          <ul className="space-y-3">
            {IS_NOT.map((t) => (
              <li key={t} className="flex gap-2">
                <Check ok={false} />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Preço sem surpresa</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-card p-6">
            <p className="text-muted">Prévia</p>
            <p className="mt-1 font-serif text-4xl">Grátis</p>
            <p className="mt-3 text-muted">Um trecho da sua leitura, logo depois da foto.</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6">
            <p className="text-muted">Leitura completa</p>
            <p className="mt-1 font-serif text-4xl">R$ 14,90</p>
            <p className="mt-3 text-muted">
              Pagamento único no Pix ou no cartão. Nada de teste grátis que vira cobrança depois.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Perguntas frequentes</h2>
        <div className="mt-4 divide-y divide-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                <span className="mr-2 inline-block text-gold transition group-open:rotate-45">+</span>
                {f.q}
              </summary>
              <p className="mt-2 max-w-[65ch] pl-6 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-line py-12 text-center">
        <h2 className="font-serif text-3xl">Sua mão está aí. Faltam dois minutos.</h2>
        <div className="mt-6">
          <Cta />
        </div>
      </section>

      <footer className="border-t border-line pt-6 text-sm text-muted">
        Um Sinal oferece conteúdo de entretenimento e autoconhecimento. As leituras são escritas por inteligência
        artificial e não substituem orientação médica, psicológica, jurídica ou financeira.
        <nav className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/termos" className="underline">
            Termos de uso
          </Link>
          <Link href="/privacidade" className="underline">
            Política de privacidade
          </Link>
          <a href="mailto:contato@umsinal.com.br" className="underline">
            Contato
          </a>
          <span>CNPJ 70.538.690/0001-12</span>
        </nav>
      </footer>
    </main>
  );
}
