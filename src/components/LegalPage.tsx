import Link from "next/link";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pt-10 pb-16">
      <Link href="/" className="text-sm text-muted underline">
        Voltar para o início
      </Link>
      <h1 className="mt-4 font-serif text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-muted">Última atualização: {updated}</p>
      <div className="legal mt-8 space-y-4 leading-relaxed">{children}</div>
    </main>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="pt-4 font-serif text-2xl">{children}</h2>;
}

export function Ul({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc space-y-1 pl-6">{children}</ul>;
}
