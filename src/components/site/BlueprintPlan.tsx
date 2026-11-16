import type { CSSProperties } from "react";

import { useLanguage } from "@/lib/i18n/language";

const draw = (delay: number): CSSProperties =>
  ({ "--dash": 1, animationDelay: `${delay}s` }) as CSSProperties;

const OUTER = [
  "M70 70 H130",
  "M250 70 H380",
  "M480 70 H530 V390 H400",
  "M350 390 H70 V360",
  "M70 300 V70",
];
const INNER = [
  "M330 70 V300",
  "M330 345 V390",
  "M70 270 H200",
  "M280 270 H330",
  "M330 280 H345",
  "M395 280 H530",
  "M420 280 V310",
  "M420 355 V390",
];
const DOORS = [
  "M330 300 H285 A45 45 0 0 0 330 345",
  "M345 280 V230 A50 50 0 0 1 395 280",
  "M420 310 H465 A45 45 0 0 1 420 355",
  "M400 390 V340 A50 50 0 0 0 350 390",
];

/** Architectural floor-plan line drawing with dimension lines; labels follow the UI language. */
export function BlueprintPlan() {
  const { t } = useLanguage();
  const h = t.home;
  return (
    <svg viewBox="0 0 600 450" className="h-auto w-full" role="img" aria-label={h.planTitle}>
      {/* highlighted room */}
      <rect x="333" y="73" width="194" height="204" className="fill-secondary/70" />
      <rect
        x="341"
        y="81"
        width="178"
        height="188"
        rx="4"
        className="fill-none stroke-primary/60"
        strokeDasharray="4 5"
        strokeWidth="1.2"
      />

      {/* windows */}
      {(
        [
          [130, 66, 120, 8],
          [380, 66, 100, 8],
        ] as const
      ).map(([x, y, w, hh]) => (
        <g key={x}>
          <rect
            x={x}
            y={y}
            width={w}
            height={hh}
            className="fill-card stroke-primary"
            strokeWidth="1.2"
          />
          <line
            x1={x}
            x2={x + w}
            y1={y + hh / 2}
            y2={y + hh / 2}
            className="stroke-primary"
            strokeWidth="1"
          />
        </g>
      ))}
      <rect
        x="66"
        y="300"
        width="8"
        height="60"
        className="fill-card stroke-primary"
        strokeWidth="1.2"
      />
      <line x1="70" x2="70" y1="300" y2="360" className="stroke-primary" strokeWidth="1" />

      {/* furniture */}
      <g className="fill-none stroke-muted-foreground/50" strokeWidth="1.2">
        <rect x="425" y="105" width="80" height="100" rx="4" />
        <rect x="432" y="111" width="30" height="18" rx="3" />
        <rect x="468" y="111" width="30" height="18" rx="3" />
        <path d="M425 140 H505" />
        <rect x="95" y="205" width="160" height="40" rx="8" />
        <path d="M95 220 H255" />
        <rect x="80" y="350" width="170" height="30" rx="2" />
        <circle cx="120" cy="365" r="9" />
        <circle cx="150" cy="365" r="9" />
        <rect x="200" y="356" width="34" height="18" rx="4" />
        <rect x="445" y="292" width="76" height="36" rx="10" />
        <rect x="490" y="345" width="30" height="32" rx="12" />
      </g>

      {/* walls */}
      <g className="fill-none stroke-navy" strokeLinecap="square">
        {OUTER.map((d, i) => (
          <path
            key={d}
            d={d}
            strokeWidth="7"
            pathLength={1}
            className="animate-draw"
            style={draw(i * 0.12)}
          />
        ))}
        {INNER.map((d, i) => (
          <path
            key={d}
            d={d}
            strokeWidth="3.5"
            pathLength={1}
            className="animate-draw"
            style={draw(0.5 + i * 0.08)}
          />
        ))}
      </g>

      {/* door swings */}
      <g className="fill-none stroke-primary" strokeWidth="1.2">
        {DOORS.map((d, i) => (
          <path key={d} d={d} pathLength={1} className="animate-draw" style={draw(1.1 + i * 0.1)} />
        ))}
      </g>

      {/* dimension lines */}
      <g className="stroke-muted-foreground" strokeWidth="1">
        <path d="M70 34 H530 M70 28 V40 M330 28 V40 M530 28 V40" />
        <path d="M34 70 V390 M28 70 H40 M28 270 H40 M28 390 H40" />
        <path
          d="M70 34 l5 -5 M330 34 l5 -5 M530 34 l5 -5 M34 70 l5 -5 M34 270 l5 -5 M34 390 l5 -5"
          className="stroke-foreground"
        />
      </g>
      <g className="fill-muted-foreground font-mono" fontSize="11" textAnchor="middle">
        <text x="200" y="25">
          5 200
        </text>
        <text x="430" y="25">
          4 000
        </text>
        <text x="22" y="170" transform="rotate(-90 22 170)">
          4 000
        </text>
        <text x="22" y="330" transform="rotate(-90 22 330)">
          2 400
        </text>
      </g>

      {/* room labels */}
      <g textAnchor="middle">
        {[
          { x: 200, y: 150, name: h.living, area: "20,8 м²" },
          { x: 430, y: 235, name: h.bedroom, area: "16,8 м²", strong: true },
          { x: 200, y: 318, name: h.kitchen, area: "12,5 м²" },
          { x: 375, y: 312, name: h.hall, area: "4,0 м²" },
        ].map((r) => (
          <g key={r.name}>
            <text
              x={r.x}
              y={r.y}
              fontSize="13"
              className={r.strong ? "fill-foreground font-semibold" : "fill-foreground"}
            >
              {r.name}
            </text>
            <text x={r.x} y={r.y + 17} fontSize="11" className="fill-primary font-mono">
              {r.area}
            </text>
          </g>
        ))}
        <text x="475" y="350" fontSize="11" className="fill-foreground">
          {h.bath}
        </text>
        <text x="475" y="367" fontSize="11" className="fill-primary font-mono">
          4,8 м²
        </text>
      </g>

      {/* north arrow */}
      <g transform="translate(568 410)" className="stroke-foreground" strokeWidth="1">
        <circle r="14" className="fill-card" />
        <path d="M0 -10 L5 6 L0 2 L-5 6 Z" className="fill-navy" />
        <text
          y="-19"
          textAnchor="middle"
          fontSize="10"
          className="fill-foreground stroke-none font-mono"
        >
          N
        </text>
      </g>
    </svg>
  );
}
