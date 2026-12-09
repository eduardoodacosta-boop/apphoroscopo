// Mão estilizada com as quatro linhas principais, desenhadas uma vez ao carregar a página.
const LINES = [
  { id: "coracao", label: "Coração", d: "M238 236 C210 224 168 220 104 230", lx: 244, ly: 232, anchor: "start", delay: 0 },
  { id: "cabeca", label: "Cabeça", d: "M90 258 C132 254 180 266 224 290", lx: 230, ly: 298, anchor: "start", delay: 0.35 },
  { id: "vida", label: "Vida", d: "M96 244 C124 280 120 330 148 372", lx: 92, ly: 392, anchor: "end", delay: 0.7 },
  { id: "destino", label: "Destino", d: "M172 372 C170 322 166 290 160 238", lx: 184, ly: 392, anchor: "start", delay: 1.05 },
] as const;

export function PalmArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 420"
      className={className}
      role="img"
      aria-label="Palma da mão com as linhas do coração, da cabeça, da vida e do destino"
    >
      <g fill="var(--skin)">
        <rect x="80" y="64" width="38" height="170" rx="19" />
        <rect x="122" y="34" width="38" height="190" rx="19" />
        <rect x="164" y="52" width="36" height="176" rx="18" />
        <rect x="204" y="104" width="32" height="130" rx="16" />
        <rect x="26" y="196" width="40" height="124" rx="20" transform="rotate(-38 46 258)" />
        <path d="M72 206 C66 300 92 360 136 382 C164 396 204 390 228 366 C252 340 254 290 250 206 Z" />
      </g>
      <g fill="none" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round">
        {LINES.map((l) => (
          <path key={l.id} d={l.d} className="palm-line" style={{ animationDelay: `${l.delay}s` }} />
        ))}
      </g>
      <g fill="var(--muted)" fontSize="15" fontFamily="Figtree Variable, system-ui, sans-serif">
        {LINES.map((l) => (
          <text
            key={l.id}
            x={l.lx}
            y={l.ly}
            textAnchor={l.anchor}
            className="palm-label"
            style={{ animationDelay: `${l.delay + 0.9}s` }}
          >
            {l.label}
          </text>
        ))}
      </g>
    </svg>
  );
}
