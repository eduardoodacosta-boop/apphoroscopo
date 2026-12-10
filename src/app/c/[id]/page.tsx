import type { Metadata } from "next";
import { ComboFlow } from "./ComboFlow";

export const metadata: Metadata = {
  title: "Será que as mãos de vocês combinam? | Um Sinal",
  description: "Tire uma foto da palma e descubra como a sua mão combina com a de quem te convidou.",
  robots: { index: false },
};

export default async function ComboPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-xl px-5 pb-16">
      <div className="pt-8">
        <ComboFlow id={id} />
      </div>
    </main>
  );
}
