import Link from "next/link";
import { PalmArt } from "@/components/PalmArt";

const STEPS = [
  { t: "Responda 3 perguntas", d: "Seu nome, sua mão dominante e o tema que mais te interessa agora." },
  { t: "Fotografe a palma", d: "Mão aberta, dedos esticados, boa luz. O site confere a foto na hora." },
  { t: "Leia a prévia grátis", d: "Se quiser a leitura completa, ela custa R$ 14,90 no Pix ou no cartão." },
];

const LINES = [
  { t: "Linha do coração", d: "Como você ama, se apega e lida com as emoções." },
  { t: "Linha da cabeça", d: "Seu jeito de pensar, decidir e aprender." },
  { t: "Linha da vida", d: "Sua energia, seus ritmos e as grandes mudanças de fase." },
  { t: "Linha do destino", d: "Trabalho, vocação e o rumo que você está construindo." },
];

const FAQ = [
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

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16">
      <header className="py-5">
        <span className="font-serif text-2xl">Palma</span>
      </header>

      <section className="grid items-center gap-6 pt-2 pb-14 md:grid-cols-[1.1fr_1fr] md:gap-10 md:pt-8">
        <div>
          <h1 className="font-serif text-[2.6rem] leading-[1.05] md:text-6xl">Leia a sua mão com uma foto.</h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted">
            Tire uma foto da palma e veja o que as linhas do coração, da cabeça, da vida e do destino dizem sobre
            você. A prévia é grátis e sai em um minuto.
          </p>
          <div className="mt-8">
            <Cta />
            <p className="mt-3 text-sm text-muted">Sem cadastro para a prévia. Sua foto é apagada depois da leitura.</p>
          </div>
        </div>
        <PalmArt className="mx-auto w-full max-w-[300px] md:max-w-[360px]" />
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
        <h2 className="font-serif text-3xl">O que cada linha conta</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
          {LINES.map((l) => (
            <div key={l.t}>
              <dt className="font-semibold">{l.t}</dt>
              <dd className="mt-1 text-muted">{l.d}</dd>
            </div>
          ))}
        </dl>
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
        Palma oferece conteúdo de entretenimento e autoconhecimento. As leituras não substituem orientação médica,
        psicológica, jurídica ou financeira.
      </footer>
    </main>
  );
}
