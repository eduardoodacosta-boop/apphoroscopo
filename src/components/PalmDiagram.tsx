"use client";

import { useId } from "react";

// Mão estilizada para ilustrar a leitura: destaca uma linha, o contorno ou os montes.

export const PALM_LINES = {
  coracao: "M238 236 C210 224 168 220 104 230",
  cabeca: "M90 258 C132 254 180 266 224 290",
  vida: "M96 244 C124 280 120 330 148 372",
  destino: "M172 372 C170 322 166 290 160 238",
} as const;
export type LineId = keyof typeof PALM_LINES;

const SHAPES = (
  <>
    <rect x="80" y="64" width="38" height="170" rx="19" />
    <rect x="122" y="34" width="38" height="190" rx="19" />
    <rect x="164" y="52" width="36" height="176" rx="18" />
    <rect x="204" y="104" width="32" height="130" rx="16" />
    <rect x="26" y="196" width="40" height="124" rx="20" transform="rotate(-38 46 258)" />
    <path d="M72 206 C66 300 92 360 136 382 C164 396 204 390 228 366 C252 340 254 290 250 206 Z" />
  </>
);

const MOUNTS = [
  { n: "Júpiter", x: 99, y: 214, dy: 22 },
  { n: "Saturno", x: 141, y: 204, dy: -14 },
  { n: "Apolo", x: 182, y: 210, dy: 22 },
  { n: "Mercúrio", x: 222, y: 222, dy: -14 },
  { n: "Vênus", x: 104, y: 318, dy: 22 },
  { n: "Lua", x: 214, y: 330, dy: 22 },
];

export function PalmDiagram({
  active,
  scanning = false,
  outline = false,
  mounts = false,
  className,
}: {
  active?: LineId;
  scanning?: boolean;
  outline?: boolean;
  mounts?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const clip = `palm-clip-${uid}`;
  const grad = `scan-grad-${uid}`;
  return (
    <svg viewBox="0 0 320 420" className={className} aria-hidden>
      <defs>
        <clipPath id={clip}>{SHAPES}</clipPath>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--gold)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--gold)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--gold)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect x="0" y="0" width="320" height="420" fill="var(--skin)" />
        {scanning && <rect x="0" y="0" width="320" height="60" fill={`url(#${grad})`} className="palm-scan" />}
      </g>
      {outline && (
        <g fill="none" stroke="var(--henna)" strokeWidth="3" className="palm-active">
          {SHAPES}
        </g>
      )}
      <g fill="none" strokeLinecap="round">
        {(Object.keys(PALM_LINES) as LineId[]).map((id) => (
          <path
            key={id}
            d={PALM_LINES[id]}
            strokeWidth={id === active ? 6 : 4}
            stroke={id === active ? "var(--henna)" : "var(--gold)"}
            opacity={id === active ? 1 : active || outline || mounts ? 0.3 : 0.6}
            className={id === active ? "palm-active" : undefined}
          />
        ))}
      </g>
      {mounts && (
        <g fontSize="12" fontWeight="600" fontFamily="Figtree Variable, system-ui, sans-serif" textAnchor="middle">
          {MOUNTS.map((m) => (
            <g key={m.n}>
              <circle cx={m.x} cy={m.y} r="7" fill="var(--henna)" opacity="0.85" />
              <text x={m.x} y={m.y + m.dy} fill="var(--ink)">
                {m.n}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
