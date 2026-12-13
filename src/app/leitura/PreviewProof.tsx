import type { Evidence } from "@/lib/reading";
import type { MeasureFact } from "@/lib/palm-measure";

// "Confira na sua mão": primeiro as provas (medidas e linhas), depois a interpretação.
// Medidas vêm do detector de mão no navegador; as linhas, da leitura da foto.

function Badge({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-gold">
      {children}
    </span>
  );
}

export function PreviewProof({ facts, evidence }: { facts: MeasureFact[]; evidence: Evidence[] }) {
  if (facts.length === 0 && evidence.length === 0) return null;
  return (
    <section className="mt-6 rounded-3xl border border-line bg-card p-5 sm:p-6">
      <p className="font-serif text-xl leading-snug">Confira na sua mão</p>
      <p className="mt-1 text-sm text-muted">
        Olhe para a sua palma agora. É daqui que a leitura parte.
      </p>
      <ol className="mt-5 space-y-5">
        {facts.map((f) => (
          <li key={f.term} className="border-t border-line pt-5 first:border-0 first:pt-0">
            <Badge>Medido na foto</Badge>
            <p className="mt-2 text-[1.05rem] font-semibold leading-snug">{f.fact}</p>
            <p className="mt-1 text-sm text-muted">{f.check}</p>
            <p className="mt-3 text-[0.98rem] leading-relaxed">
              <span className="font-semibold text-gold">{f.term}. </span>
              {f.meaning}
            </p>
          </li>
        ))}
        {evidence.map((e) => (
          <li key={e.see} className="border-t border-line pt-5 first:border-0 first:pt-0">
            <Badge>Visto nas linhas</Badge>
            <p className="mt-2 text-[1.05rem] font-semibold leading-snug">{e.see}</p>
            <p className="mt-3 text-[0.98rem] leading-relaxed">
              {e.term && <span className="font-semibold text-gold">{e.term.replace(/[.]+$/, "")}. </span>}
              {e.means}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
