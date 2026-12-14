import type { Metadata } from "next";
import { Track } from "@/components/Track";
import { ReadingFlow } from "./ReadingFlow";

export const metadata: Metadata = {
  title: "Sua leitura de mão | Um Sinal",
};

export default function LeituraPage() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-16">
      <Track event="visita" />
      <div className="pt-8">
        <ReadingFlow />
      </div>
    </main>
  );
}
