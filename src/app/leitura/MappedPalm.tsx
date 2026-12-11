"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { PalmDiagram } from "@/components/PalmDiagram";
import { palmLines, type PalmLines } from "@/lib/palm-lines";

// A mão da própria pessoa, em dois atos:
// - "scan": enquanto a IA lê. Foto escurecida, os 21 pontos da mão acendendo como uma constelação,
//   uma faixa de luz varrendo a palma e a linha da etapa atual sendo tateada.
// - "reveal": o resultado. As quatro linhas são traçadas uma a uma em luz dourada, com um brilho
//   que percorre o traço, e o nome de cada linha aparece no fim. Depois a luz respira devagar.

type P = { x: number; y: number };
export type LineKey = keyof PalmLines;

const ORDER: { id: LineKey; label: string; anchorAt: number }[] = [
  { id: "coracao", label: "Coração", anchorAt: 0.08 },
  { id: "cabeca", label: "Cabeça", anchorAt: 0.97 },
  { id: "vida", label: "Vida", anchorAt: 0.62 },
  { id: "destino", label: "Destino", anchorAt: 0.12 },
];

// Ligações do MediaPipe Hands: o "esqueleto" da mão.
const BONES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11],
  [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

// Linha do tempo da revelação (ms).
const T = { constellation: 0, sweep: 900, firstLine: 1700, lineDur: 1250, lineGap: 700 };
const END = T.firstLine + T.lineGap * 3 + T.lineDur + 400;

const palmCenter = (p: P[]): P => ({
  x: (p[0].x + p[5].x + p[9].x + p[17].x) / 4,
  y: (p[0].y + p[5].y + p[9].y + p[17].y) / 4,
});
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function MappedPalm({
  photo,
  size,
  landmarks,
  mode = "reveal",
  activeLine,
  lines: givenLines,
  caption,
}: {
  photo: string;
  size?: { w: number; h: number };
  landmarks?: P[];
  mode?: "scan" | "reveal";
  activeLine?: LineKey;
  /** Traçados prontos (ex.: demonstração da página inicial); sem eles, saem dos pontos da mão. */
  lines?: PalmLines;
  caption?: string | null;
}) {
  const computed = useMemo(() => (size ? palmLines(landmarks, size.w, size.h) : null), [landmarks, size]);
  const lines = givenLines ?? computed;

  if (!lines || !size || !landmarks) {
    return (
      <figure className="mt-5 rounded-2xl border border-line bg-card p-4">
        <PalmDiagram className="mx-auto w-40" scanning={mode === "scan"} />
        <figcaption className="mt-2 text-center text-sm text-muted">As quatro linhas principais da palma</figcaption>
      </figure>
    );
  }
  return mode === "scan" ? (
    <ScanView photo={photo} size={size} landmarks={landmarks} lines={lines} activeLine={activeLine} />
  ) : (
    <RevealView photo={photo} size={size} landmarks={landmarks} lines={lines} caption={caption} />
  );
}

type ViewProps = { photo: string; size: { w: number; h: number }; landmarks: P[]; lines: PalmLines };

function Defs({ uid, unit }: { uid: string; unit: number }) {
  return (
    <defs>
      <filter id={`glow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation={unit * 1.6} />
      </filter>
      <radialGradient id={`vig-${uid}`} cx="50%" cy="48%" r="70%">
        <stop offset="55%" stopColor="#0b0710" stopOpacity="0" />
        <stop offset="100%" stopColor="#0b0710" stopOpacity="0.75" />
      </radialGradient>
      <linearGradient id={`sweep-${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6d28b" stopOpacity="0" />
        <stop offset="0.5" stopColor="#f6d28b" stopOpacity="0.22" />
        <stop offset="1" stopColor="#f6d28b" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

/** Enquanto a IA lê: constelação de pontos, varredura de luz e a linha da etapa sendo tateada. */
function ScanView({ photo, size, landmarks, lines, activeLine }: ViewProps & { activeLine?: LineKey }) {
  const uid = useId().replace(/:/g, "");
  const unit = Math.max(size.w, size.h) / 160;
  const pts = landmarks.map((p) => ({ x: p.x * size.w, y: p.y * size.h }));
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-line bg-[#0b0710]">
      <svg
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="block max-h-[360px] w-full"
        role="img"
        aria-label="Sua mão sendo lida"
      >
        <Defs uid={uid} unit={unit} />
        <image href={photo} width={size.w} height={size.h} className="palm-photo-scan" />
        <rect width={size.w} height={size.h} fill={`url(#vig-${uid})`} />
        <g stroke="#f6d28b" strokeWidth={unit * 0.35} strokeOpacity="0.28">
          {BONES.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} />
          ))}
        </g>
        <g fill="#fff3d6">
          {pts.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={unit * 0.9}
              className="palm-star"
              style={{ animationDelay: `${(i * 137) % 1900}ms` }}
            />
          ))}
        </g>
        {activeLine && (
          <g key={activeLine} fill="none" strokeLinecap="round">
            <path d={lines[activeLine]} stroke="#e9b85c" strokeWidth={unit * 2.2} filter={`url(#glow-${uid})`} opacity="0.5" pathLength={1} className="palm-trace" />
            <path d={lines[activeLine]} stroke="#fff3d6" strokeWidth={unit * 0.6} strokeDasharray="0.02 0.03" pathLength={1} className="palm-trace-dots" />
          </g>
        )}
        <rect
          y={-size.h * 0.25}
          width={size.w}
          height={size.h * 0.25}
          fill={`url(#sweep-${uid})`}
          className="palm-sweep"
          style={{ ["--sweep" as string]: `${size.h * 1.25}px` }}
        />
      </svg>
    </figure>
  );
}

/** O resultado: as quatro linhas traçadas em luz, uma a uma, com o nome de cada uma no fim. */
function RevealView({ photo, size, landmarks, lines, caption }: ViewProps & { caption?: string | null }) {
  const uid = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const unit = Math.max(size.w, size.h) / 160;
  const pts = landmarks.map((p) => ({ x: p.x * size.w, y: p.y * size.h }));
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);

  const glowRefs = useRef<(SVGPathElement | null)[]>([]);
  const coreRefs = useRef<(SVGPathElement | null)[]>([]);
  const cometRefs = useRef<(SVGGElement | null)[]>([]);
  const labelRefs = useRef<(SVGGElement | null)[]>([]);
  const starsRef = useRef<SVGGElement | null>(null);
  const photoRef = useRef<SVGImageElement | null>(null);
  const sweepRef = useRef<SVGRectElement | null>(null);

  // Onde cada nome aparece: num ponto do traço, empurrado para dentro da foto.
  const [anchors, setAnchors] = useState<P[]>([]);
  useEffect(() => {
    const a = ORDER.map((l, i) => {
      const path = coreRefs.current[i];
      if (!path) return { x: 0, y: 0 };
      const len = path.getTotalLength();
      const p = path.getPointAtLength(len * l.anchorAt);
      return { x: p.x, y: p.y };
    });
    setAnchors(a);
  }, [lines]);

  useEffect(() => {
    const lens = coreRefs.current.map((p) => p?.getTotalLength() ?? 1);
    const paint = (t: number) => {
      // Foto: sai do escuro e termina levemente apagada, para a luz das linhas ganhar.
      const ph = photoRef.current;
      if (ph) {
        const k = clamp01(t / 900);
        const settle = clamp01((t - (END - 300)) / 900);
        ph.style.filter = `grayscale(${0.7 - 0.4 * k - 0.15 * settle}) brightness(${0.3 + 0.35 * k + 0.15 * settle}) contrast(1.08)`;
      }
      // Constelação: acende e depois some, como andaime da medição.
      const st = starsRef.current;
      if (st) {
        const on = clamp01((t - T.constellation) / 500);
        const off = clamp01((t - T.firstLine) / 700);
        st.style.opacity = String(on * (1 - off) * 0.9);
      }
      // Varredura de luz de cima a baixo.
      const sw = sweepRef.current;
      if (sw) {
        const k = clamp01((t - T.sweep) / 1100);
        sw.style.opacity = k > 0 && k < 1 ? "1" : "0";
        sw.style.transform = `translateY(${easeInOut(k) * size.h * 1.25}px)`;
      }
      ORDER.forEach((_, i) => {
        const start = T.firstLine + i * T.lineGap;
        const raw = clamp01((t - start) / T.lineDur);
        const k = easeInOut(raw);
        const len = lens[i];
        for (const el of [glowRefs.current[i], coreRefs.current[i]]) {
          if (el) el.style.strokeDashoffset = String(1 - k);
        }
        const comet = cometRefs.current[i];
        const core = coreRefs.current[i];
        if (comet && core) {
          const p = core.getPointAtLength(len * k);
          comet.setAttribute("transform", `translate(${p.x} ${p.y})`);
          comet.style.opacity = raw > 0 && raw < 1 ? "1" : String(raw >= 1 ? Math.max(0, 1 - (t - start - T.lineDur) / 350) : 0);
        }
        const label = labelRefs.current[i];
        if (label) {
          const lk = clamp01((t - start - T.lineDur * 0.75) / 450);
          label.style.opacity = String(lk);
          label.style.transform = `translateY(${(1 - easeInOut(lk)) * unit * 2}px)`;
        }
      });
    };

    if (reduced) {
      paint(END + 2000);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDone(true);
      return;
    }
    setDone(false);
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = now - t0;
      paint(t);
      if (t < END + 900) raf = requestAnimationFrame(tick);
      else setDone(true);
    };
    paint(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced, size.h, unit, anchors.length]);

  const fs = unit * 3.6;
  return (
    <figure className="mt-5 overflow-hidden rounded-2xl border border-line bg-[#0b0710]">
      <svg
        viewBox={`0 0 ${size.w} ${size.h}`}
        className="block max-h-[440px] w-full"
        role="img"
        aria-label="Sua mão com as linhas do coração, da cabeça, da vida e do destino traçadas"
      >
        <Defs uid={uid} unit={unit} />
        <image ref={photoRef} href={photo} width={size.w} height={size.h} style={{ filter: "grayscale(.7) brightness(.3)" }} />
        <rect width={size.w} height={size.h} fill={`url(#vig-${uid})`} />

        <g ref={starsRef} style={{ opacity: 0 }}>
          <g stroke="#f6d28b" strokeWidth={unit * 0.35} strokeOpacity="0.35">
            {BONES.map(([a, b]) => (
              <line key={`${a}-${b}`} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} />
            ))}
          </g>
          <g fill="#fff3d6">
            {pts.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={unit * 0.9} />
            ))}
          </g>
        </g>

        <rect ref={sweepRef} y={-size.h * 0.25} width={size.w} height={size.h * 0.25} fill={`url(#sweep-${uid})`} style={{ opacity: 0 }} />

        <g fill="none" strokeLinecap="round" className={done ? "palm-breathe" : undefined}>
          {ORDER.map((l, i) => (
            <g key={l.id}>
              <path
                ref={(el) => {
                  glowRefs.current[i] = el;
                }}
                d={lines[l.id]}
                pathLength={1}
                strokeDasharray="1"
                style={{ strokeDashoffset: 1 }}
                stroke="#e9b85c"
                strokeWidth={unit * 3.2}
                strokeOpacity="0.55"
                filter={`url(#glow-${uid})`}
              />
              <path
                ref={(el) => {
                  coreRefs.current[i] = el;
                }}
                d={lines[l.id]}
                pathLength={1}
                strokeDasharray="1"
                style={{ strokeDashoffset: 1 }}
                stroke="#fff1cf"
                strokeWidth={unit * 0.9}
              />
            </g>
          ))}
        </g>

        {ORDER.map((l, i) => (
          <g
            key={l.id}
            ref={(el) => {
              cometRefs.current[i] = el;
            }}
            style={{ opacity: 0 }}
          >
            <circle r={unit * 3.4} fill="#f6d28b" opacity="0.35" filter={`url(#glow-${uid})`} />
            <circle r={unit * 1.1} fill="#ffffff" />
          </g>
        ))}

        {anchors.length === ORDER.length &&
          ORDER.map((l, i) => {
            const w = l.label.length * fs * 0.58 + fs * 1.4;
            const h = fs * 1.7;
            // Empurra o nome para fora do centro da palma, para não cobrir as outras linhas.
            const a = anchors[i];
            const c = palmCenter(pts);
            const dx = a.x - c.x;
            const dy = a.y - c.y;
            const d = Math.hypot(dx, dy) || 1;
            const push = unit * 7;
            const cx = a.x + (dx / d) * push;
            const cy = a.y + (dy / d) * push;
            const x = Math.min(Math.max(cx - w / 2, unit * 2), size.w - w - unit * 2);
            const y = Math.min(Math.max(cy - h / 2, unit * 2), size.h - h - unit * 2);
            return (
              <g
                key={l.id}
                ref={(el) => {
                  labelRefs.current[i] = el;
                }}
                style={{ opacity: 0 }}
              >
                <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#0b0710" fillOpacity="0.62" stroke="#e9b85c" strokeOpacity="0.6" strokeWidth={unit * 0.25} />
                <text
                  x={x + w / 2}
                  y={y + h / 2}
                  dominantBaseline="central"
                  textAnchor="middle"
                  fontSize={fs}
                  fill="#fff1cf"
                  fontFamily="Figtree Variable, system-ui, sans-serif"
                  letterSpacing={fs * 0.06}
                >
                  {l.label}
                </text>
              </g>
            );
          })}
      </svg>
      {caption !== null && (
      <figcaption className="flex items-center justify-between gap-3 bg-card px-4 py-2.5 text-sm text-muted">
        <span>{caption ?? "As linhas da sua palma, mapeadas a partir de 21 pontos da sua mão"}</span>
        {!reduced && (
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="shrink-0 rounded-full border border-line px-3 py-1 text-ink transition hover:border-henna"
          >
            Ver de novo
          </button>
        )}
      </figcaption>
      )}
    </figure>
  );
}
