import type { Metadata } from "next";
import Link from "next/link";
import { ReadingFlow } from "./ReadingFlow";

export const metadata: Metadata = {
  title: "Sua leitura de mão | Palma",
};

export default function LeituraPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-16">
      <header className="py-5">
        <Link href="/" className="font-serif text-2xl">
          Palma
        </Link>
      </header>
      <ReadingFlow />
    </main>
  );
}
