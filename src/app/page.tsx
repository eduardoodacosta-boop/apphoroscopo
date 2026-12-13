import Link from "next/link";
import { ResumeBanner } from "@/components/ResumeBanner";
import { HeroDemo } from "@/components/HeroDemo";
import { StartForm } from "@/components/StartForm";

const TRUST = ["Prévia grátis, sem cadastro", "Completa por R$ 9,90, só se quiser", "Foto apagada depois da leitura"];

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

const STEPS = [
  { t: "Conte um pouco de você", d: "Seis perguntas de um toque: nome, signo, momento de vida. Leva 40 segundos." },
  { t: "Fotografe a palma", d: "A sua mão aparece na tela e as linhas são traçadas em luz, uma a uma." },
  { t: "Leia a prévia grátis", d: "Medidas e linhas que você confere na própria palma, e o que a quiromancia diz delas. Se quiser tudo, a leitura completa custa R$ 9,90." },
];

const FAQ = [
  {
    q: "Quem faz a leitura?",
    a: "Uma inteligência artificial que segue os princípios da quiromancia tradicional e analisa os traços visíveis da sua mão. Por isso a leitura sai em um minuto e custa pouco.",
  },
  {
    q: "A leitura é mesmo da minha mão?",
    a: "Sim. O site mede a sua mão na foto (por exemplo, se o anelar é mais longo que o indicador) e cita traços que você confere na própria palma, como onde cada linha começa e termina. Duas mãos diferentes recebem leituras diferentes.",
  },
  {
    q: "É grátis mesmo?",
    a: "A prévia é grátis e não pede cadastro nem cartão. A leitura completa, com todos os sinais, as quatro linhas e o tema que você escolheu, custa R$ 9,90 por Pix. Você só paga se quiser.",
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
    q: "De onde vem a quiromancia?",
    a: "A leitura das mãos provavelmente nasceu na Índia antiga e se espalhou pela China, Pérsia, Egito e Grécia. Voltou a ser estudada na Europa no Renascimento e foi popularizada no Ocidente no século XIX por D'Arpentigny e Cheiro (fonte: Encyclopaedia Britannica, verbete “palmistry”).",
  },
  {
    q: "O que a leitura é, e o que não é?",
    a: "É uma leitura feita a partir das linhas e do formato da sua mão, fiel à tradição da quiromancia, e um convite para refletir. Não é previsão garantida do futuro, não é diagnóstico de saúde nem conselho financeiro, e não é ciência: é tradição e autoconhecimento.",
  },
  {
    q: "Como funciona a combinação de mãos?",
    a: "Depois da sua leitura, você manda um convite pelo WhatsApp. A outra pessoa tira a foto da palma dela e vocês dois veem, no mesmo link, a nota de compatibilidade no amor, no trabalho, na amizade ou em família. A combinação completa custa R$ 14,90: um paga e os dois leem.",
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
      Ver minha prévia grátis
    </Link>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16">
      <ResumeBanner />
      <section className="grid items-center gap-10 pt-8 pb-14 md:grid-cols-[1.15fr_1fr] md:pt-16">
        <div>
          <p className="text-sm tracking-wide text-gold">UM SINAL · LEITURA DE MÃO POR FOTO</p>
          <h1 className="mt-3 font-serif text-[2.6rem] leading-[1.04] md:text-[3.8rem]">
            O que a sua mão diz sobre você?
          </h1>
          <p className="mt-5 max-w-[44ch] text-lg text-muted">
            Tire uma foto da palma. Em um minuto, as suas linhas aparecem desenhadas na sua própria mão, e você lê o
            que elas dizem.
          </p>
          <div className="mt-7 max-w-md">
            <StartForm />
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {TRUST.map((t) => (
                <li key={t} className="flex gap-1.5">
                  <span aria-hidden className="text-ok">
                    ✓
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <HeroDemo />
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

      <section className="my-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a1830] to-[#4a2433] px-6 py-10 text-[#fff1cf] md:px-10">
        <div className="grid items-center gap-8 md:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="text-sm tracking-wide opacity-75">NOVO · COMBINAÇÃO DE MÃOS</p>
            <h2 className="mt-2 font-serif text-3xl leading-tight md:text-4xl">Será que as mãos de vocês combinam?</h2>
            <p className="mt-3 max-w-[46ch] opacity-85">
              Leia a sua mão e mande um convite pelo WhatsApp. A outra pessoa tira a foto da palma dela e vocês dois
              veem a nota de compatibilidade: no amor, no trabalho, na amizade ou em família.
            </p>
            <div className="mt-6">
              <Cta />
            </div>
          </div>
          <div className="mx-auto text-center" aria-hidden>
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full border-[10px] border-[#e9b85c]/80">
              <span className="font-serif text-5xl">83%</span>
            </div>
            <p className="mt-3 text-sm opacity-75">Ana + Pedro · no amor 💞</p>
          </div>
        </div>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Uma leitura das suas linhas, não um texto pronto</h2>
        <p className="mt-3 max-w-[65ch] text-muted">
          Toda leitura parte do que aparece na sua foto: comprimento, profundidade, curva e cruzamentos das linhas, o
          formato da palma e o tamanho dos dedos. Cada traço é interpretado pela tradição da quiromancia.
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-card">
          <p className="border-b border-line px-5 py-3 text-sm text-muted">Exemplo, tema Carreira</p>
          <ul className="divide-y divide-line">
            {EXAMPLE.map((e) => (
              <li key={e.seen} className="grid gap-1 px-5 py-4 md:grid-cols-2 md:gap-6">
                <span className="text-muted">{e.seen}</span>
                <span>{e.means}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-line py-12">
        <h2 className="font-serif text-3xl">Preço sem surpresa</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-card p-6">
            <p className="text-muted">Prévia</p>
            <p className="mt-1 font-serif text-4xl">Grátis</p>
            <p className="mt-3 text-muted">Uma revelação sobre você e os sinais que a sua mão guarda.</p>
          </div>
          <div className="rounded-2xl border-2 border-henna bg-card p-6">
            <p className="text-muted">Leitura completa</p>
            <p className="mt-1 font-serif text-4xl">R$ 9,90</p>
            <p className="mt-1 text-sm font-semibold text-henna">Preço de lançamento</p>
            <p className="mt-3 text-muted">Todos os sinais, as quatro linhas, a resposta à sua pergunta. Pagamento único no Pix.</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6">
            <p className="text-muted">Combinação de mãos</p>
            <p className="mt-1 font-serif text-4xl">R$ 14,90</p>
            <p className="mt-3 text-muted">Um paga e os dois leem, no mesmo link. Nada de assinatura escondida.</p>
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
        <h2 className="font-serif text-3xl">Todo mundo pede um sinal. Aqui você recebe.</h2>
        <div className="mx-auto mt-6 max-w-md text-left">
          <StartForm />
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
