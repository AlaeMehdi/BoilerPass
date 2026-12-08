import type { CSSProperties } from "react";

/** The dial sweeps 270 degrees, from -135 (zero) to +135 (full scale), like a pressure gauge. */
const SWEEP = 270;
const START = -135;

const round = (n: number) => Math.round(n * 100) / 100;

function polar(angleDeg: number, r: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: round(100 + r * Math.cos(rad)), y: round(100 + r * Math.sin(rad)) };
}

export function angleFor(value: number, max: number) {
  const clamped = Math.min(Math.max(value, 0), max);
  return START + (clamped / max) * SWEEP;
}

type GaugeProps = {
  value: number;
  max: number;
  /** Small text printed on the dial face, under the hub. */
  unit: string;
  /** Sweep the needle up from zero once on page load (hero only). */
  settle?: boolean;
  /** Draw the gauge on a short pipe stub, as if mounted on a boiler. */
  mounted?: boolean;
  /** Hide the numbers, for small sizes. */
  compact?: boolean;
  /** Unique per gauge on the page (used for its SVG gradient). */
  id: string;
  /**
   * Which part to draw. "all" is the flat gauge; the 3D hero gauge stacks "dial", "needle" and
   * "glass" as separate layers at different depths.
   */
  layer?: "all" | "dial" | "needle" | "glass";
  className?: string;
  style?: CSSProperties;
};

/**
 * The pressure gauge from the BoilerPass logo: thick navy ring, white face, orange needle.
 * Purely visual: callers give it an accessible role and text alternative (see the quiz progress
 * meter), or hide it when the same information is in nearby text.
 */
export function Gauge({
  value,
  max,
  unit,
  settle,
  mounted,
  compact,
  id,
  layer = "all",
  className,
  style,
}: GaugeProps) {
  const dial = layer === "all" || layer === "dial";
  const needle = layer === "all" || layer === "needle";
  const glass = layer === "all" || layer === "glass";
  const marks = [];
  for (let i = 0; i <= max * 2; i++) {
    const major = i % 2 === 0;
    const a = angleFor(i / 2, max);
    const outer = polar(a, 80);
    const inner = polar(a, major ? 68 : 74);
    marks.push(
      <line
        key={`t${i}`}
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
        stroke="var(--color-navy)"
        strokeWidth={major ? 3.2 : 1.6}
        strokeLinecap="round"
      />,
    );
    if (major && !compact) {
      const p = polar(a, 55);
      marks.push(
        <text
          key={`n${i}`}
          x={p.x}
          y={p.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="var(--font-display)"
          fontSize="14"
          fontWeight="800"
          fill="var(--color-navy)"
        >
          {i / 2}
        </text>,
      );
    }
  }

  const needleStyle = {
    "--needle-from": `${START}deg`,
    "--needle-to": `${angleFor(value, max)}deg`,
  } as CSSProperties;

  return (
    <svg
      viewBox={mounted ? "0 0 200 262" : "0 0 200 200"}
      className={className}
      style={style}
      aria-hidden
      focusable="false"
    >
      {dial && mounted && (
        <g fill="var(--color-slate)">
          <rect x="86" y="194" width="28" height="16" rx="2" />
          <rect x="78" y="208" width="44" height="12" rx="3" />
          <rect x="90" y="220" width="20" height="42" />
          <rect x="90" y="220" width="6" height="42" fill="#ffffff" opacity=".18" />
        </g>
      )}
      {dial && (
        <>
          <circle cx="100" cy="100" r="99" fill="var(--color-navy)" />
          <circle cx="100" cy="100" r="85" fill="var(--color-face)" />
          {marks}
        </>
      )}
      {dial && !compact && (
        <text
          x="100"
          y="168"
          textAnchor="middle"
          fontFamily="var(--font-display)"
          fontSize="12"
          fontWeight="700"
          fill="var(--color-slate)"
        >
          {unit}
        </text>
      )}
      {needle && (
        <>
          <g className={`needle ${settle ? "needle-settle" : ""}`} style={needleStyle}>
            <path d="M 100 24 L 104 100 L 100 114 L 96 100 Z" fill="var(--color-orange)" />
          </g>
          <circle cx="100" cy="100" r="11" fill="var(--color-orange)" />
          <circle cx="100" cy="100" r="4.5" fill="var(--color-face)" />
        </>
      )}
      {/* Gauge glass: a curved highlight across the upper left of the face. */}
      {glass && (
        <>
          <defs>
            <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M 30 100 A 70 70 0 0 1 150 50 Q 100 70 30 100 Z"
            fill={`url(#${id}-glass)`}
            pointerEvents="none"
          />
        </>
      )}
    </svg>
  );
}
