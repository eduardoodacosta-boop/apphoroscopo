"use client";

import { useEffect, useState } from "react";
import { MappedPalm } from "@/app/leitura/MappedPalm";

// Demonstração da página inicial: uma mão ilustrada recebendo as linhas em luz, dentro de um celular,
// com um trecho de prévia aparecendo. Repete sozinha.

const R = [
  [0.5, 0.9], [0.62, 0.82], [0.72, 0.72], [0.79, 0.63], [0.85, 0.55], [0.62, 0.48], [0.64, 0.35], [0.65, 0.27],
  [0.66, 0.2], [0.52, 0.46], [0.52, 0.31], [0.52, 0.22], [0.52, 0.14], [0.42, 0.48], [0.4, 0.34], [0.39, 0.26],
  [0.38, 0.19], [0.33, 0.53], [0.3, 0.43], [0.28, 0.37], [0.27, 0.31],
].map(([x, y]) => ({ x, y }));
const W = 600;
const H = 800;
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13],
  [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const pts = R.map((p) => [p.x * W, p.y * H]);
const poly = [0, 1, 2, 5, 9, 13, 17].map((i) => pts[i].join(",")).join(" ");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="g" cx="50%" cy="55%" r="60%"><stop offset="0" stop-color="#5b4a52"/><stop offset="1" stop-color="#2a2027"/></radialGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecc8b1"/><stop offset="1" stop-color="#d9a98d"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/><g fill="url(#s)" stroke="url(#s)" stroke-linecap="round" stroke-linejoin="round"><polygon points="${poly}" stroke-width="64"/>${BONES.map(([a, b]) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke-width="48"/>`).join("")}</g></svg>`;
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export function HeroDemo() {
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setCycle((c) => c + 1), 11000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[300px]" aria-label="Demonstração: uma mão sendo lida pelo Um Sinal" role="img">
      <div className="absolute -inset-6 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,rgba(233,184,92,0.35),transparent)] blur-2xl" />
      <div className="rounded-[2.4rem] border border-line bg-[#120c16] p-2.5 shadow-2xl">
        <div className="overflow-hidden rounded-[1.9rem] bg-paper">
          <div className="px-4 pt-4 pb-1 text-[11px] text-muted">umsinal.com.br</div>
          <div key={cycle} className="px-3 [&_figure]:mt-1 [&_figcaption]:hidden">
            <MappedPalm photo={PHOTO} size={{ w: W, h: H }} landmarks={R} />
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
      <p className="mt-3 text-center text-xs text-muted">Ilustração. Na sua leitura, as linhas aparecem na foto da sua mão.</p>
    </div>
  );
}
