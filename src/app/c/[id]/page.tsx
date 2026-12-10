import type { Metadata } from "next";
import { Suspense } from "react";
import { ComboFlow } from "./ComboFlow";

export const metadata: Metadata = {
  title: "Será que as mãos de vocês combinam? | Um Sinal",
  description: "Tire uma foto da palma e descubra como a sua mão combina com a de quem te convidou.",
  robots: { index: false },
};

export default function ComboPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-16">
      <div className="pt-8">
        <Suspense fallback={<p className="text-muted">Carregando…</p>}>
          <ComboFlow />
        </Suspense>
      </div>
    </main>
  );
}
