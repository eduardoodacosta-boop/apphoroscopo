"use client";

import { useEffect, useState } from "react";
import { MappedPalm } from "@/app/leitura/MappedPalm";

// Demonstração da página inicial: uma palma real (imagem ilustrativa) recebendo as linhas em luz,
// dentro de um celular, com um trecho de prévia aparecendo. Repete sozinha.

const W = 1086;
const H = 1448;
const PTS: [number, number][] = [
  [560, 1185], [380, 960], [250, 800], [150, 680], [70, 600],
  [420, 545], [400, 400], [395, 280], [390, 150],
  [560, 530], [555, 345], [557, 215], [565, 75],
  [690, 555], [690, 390], [695, 280], [700, 165],
  [800, 640], [830, 520], [855, 430], [875, 340],
];
const LANDMARKS = PTS.map(([x, y]) => ({ x: x / W, y: y / H }));
const c = (...p: number[]) => `M${p[0]} ${p[1]} C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`;
const LINES = {
  coracao: c(850, 705, 720, 690, 600, 640, 475, 580),
  cabeca: c(392, 692, 520, 705, 680, 745, 805, 800),
  vida: c(395, 690, 505, 745, 585, 930, 555, 1170),
  destino: c(650, 1160, 640, 1000, 625, 850, 600, 670),
};

export function HeroDemo() {
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setCycle((n) => n + 1), 11000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[310px]">
      <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgba(233,184,92,0.35),transparent)] blur-2xl" />
      <div className="rounded-[2.4rem] border border-line bg-[#120c16] p-2.5 shadow-2xl">
        <div className="overflow-hidden rounded-[1.9rem] bg-paper">
          <div className="px-4 pt-4 pb-1 text-[11px] text-muted">umsinal.com.br</div>
          <div key={cycle} className="px-3 [&_figure]:mt-1">
            <MappedPalm photo="/demo/palma.jpg" size={{ w: W, h: H }} landmarks={LANDMARKS} lines={LINES} caption={null} />
          </div>
          <div key={`t${cycle}`} className="reveal-in px-4 pt-3 pb-5" style={{ animationDelay: "5.2s" }}>
            <p className="font-serif text-lg leading-tight">Uma mão que pensa duas vezes</p>
            <p className="mt-1.5 text-[13px] leading-snug text-muted">
              Ana, a sua linha da cabeça desce em curva suave em direção ao monte da Lua. Na tradição, é sinal de
              quem decide pela intuição…
            </p>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Imagem ilustrativa. Na sua leitura, as linhas aparecem na foto da sua mão.</p>
    </div>
  );
}
