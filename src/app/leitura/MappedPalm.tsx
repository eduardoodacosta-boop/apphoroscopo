"use client";

import { PalmDiagram } from "@/components/PalmDiagram";
import { palmLines } from "@/lib/palm-lines";

type P = { x: number; y: number };

const LINES = [
  { id: "coracao", label: "Coração", color: "#ff6b8a" },
  { id: "cabeca", label: "Cabeça", color: "#ffd166" },
  { id: "vida", label: "Vida", color: "#6ee7b7" },
  { id: "destino", label: "Destino", color: "#a5b4fc" },
] as const;

/** A foto da própria pessoa com as quatro linhas traçadas por cima. Sem os pontos da mão, mostra a mão ilustrada. */
export function MappedPalm({
  photo,
  size,
  landmarks,
}: {
  photo: string;
  size?: { w: number; h: number };
  landmarks?: P[];
}) {
  const lines = size ? palmLines(landmarks, size.w, size.h) : null;

  if (!lines || !size) {
    return (
      <figure className="mt-5 rounded-2xl border border-line bg-card p-4">
        <PalmDiagram className="mx-auto w-40" />
        <figcaption className="mt-2 text-center text-sm text-muted">As quatro linhas principais da palma</figcaption>
      </figure>
    );
  }

  const stroke = Math.max(size.w, size.h) / 110;
  return (
    <figure className="mt-5 overflow-hidden rounded-2xl border border-line bg-black">
      <svg
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="block max-h-[420px] w-full"
        role="img"
        aria-label="Sua mão com as linhas do coração, da cabeça, da vida e do destino traçadas"
      >
        <image href={photo} x="0" y="0" width={size.w} height={size.h} />
        <rect x="0" y="0" width={size.w} height={size.h} fill="black" opacity="0.18" />
        <g fill="none" strokeLinecap="round">
          {LINES.map((l, i) => (
            <g key={l.id}>
              <path d={lines[l.id]} stroke="black" strokeOpacity="0.35" strokeWidth={stroke * 2.2} />
              <path
                d={lines[l.id]}
                stroke={l.color}
                strokeWidth={stroke}
                pathLength={1}
                className="palm-map-line"
                style={{ animationDelay: `${0.3 + i * 0.45}s` }}
              />
            </g>
          ))}
        </g>
      </svg>
      <figcaption className="flex flex-wrap justify-center gap-x-4 gap-y-1 bg-card px-3 py-2 text-sm">
        {LINES.map((l) => (
          <span key={l.id} className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />
            {l.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
