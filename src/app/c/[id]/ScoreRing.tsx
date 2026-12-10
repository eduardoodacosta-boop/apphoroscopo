"use client";

import { useEffect, useState } from "react";

/** Nota de compatibilidade: o anel enche e o número sobe até a nota. */
export function ScoreRing({ score, label }: { score: number; label: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown(score);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1800;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(score * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    const start = setTimeout(() => (raf = requestAnimationFrame(tick)), 300);
    return () => {
      clearTimeout(start);
      cancelAnimationFrame(raf);
    };
  }, [score]);

  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <figure className="mx-auto mt-4 w-52 text-center" aria-label={`${score}% ${label}`}>
      <svg viewBox="0 0 180 180" className="w-full">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6d28b" />
            <stop offset="1" stopColor="var(--henna)" />
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke="url(#ring-grad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
          transform="rotate(-90 90 90)"
        />
        <text x="90" y="98" textAnchor="middle" fontSize="44" fontWeight="600" fill="var(--ink)" fontFamily="Young Serif, Georgia, serif">
          {shown}%
        </text>
      </svg>
      <figcaption className="-mt-2 text-sm text-muted">{label}</figcaption>
    </figure>
  );
}
