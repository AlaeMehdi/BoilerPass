import type { CSSProperties } from "react";
import { Gauge } from "./Gauge";
import { Tilt } from "./Tilt";

const z = (px: number) => ({ transform: `translateZ(${px}px)` }) as CSSProperties;

/** Steel rim layers behind the dial, so the bezel shows real thickness when the gauge turns. */
const RIM_LAYERS = 10;

/**
 * The hero gauge in 3D: an extruded navy bezel, the dial, a needle floating above the face and a
 * glass highlight on top, each at its own depth. It spins in on load and tilts toward the pointer
 * (or sways on phones), so the layers move against each other.
 */
export function Gauge3D({ value, max, unit }: { value: number; max: number; unit: string }) {
  return (
    <Tilt idle glare={false} max={22} className="gauge3d-scene">
      <div className="gauge3d spin-in relative aspect-[200/262] w-full">
        {/* Soft floor shadow far behind the gauge (a filter would flatten the 3D layers). */}
        <span
          aria-hidden
          className="absolute top-[30%] left-[8%] h-[46%] w-[84%] rounded-full bg-black/45 blur-2xl"
          style={z(-60)}
        />
        {Array.from({ length: RIM_LAYERS }, (_, i) => (
          <svg
            key={i}
            viewBox="0 0 200 262"
            aria-hidden
            className="absolute inset-0 h-full w-full"
            style={z(-(i + 1) * 1.6)}
          >
            <circle
              cx="100"
              cy="100"
              r="99"
              fill={i === RIM_LAYERS - 1 ? "#0c1d35" : i % 3 === 0 ? "#2b4c7a" : "#163056"}
            />
          </svg>
        ))}
        <Gauge
          id="hero-dial"
          layer="dial"
          value={value}
          max={max}
          unit={unit}
          mounted
          className="absolute inset-0 h-full w-full"
        />
        <Gauge
          id="hero-needle"
          layer="needle"
          value={value}
          max={max}
          unit={unit}
          settle
          mounted
          className="absolute inset-0 h-full w-full"
          style={z(14)}
        />
        <Gauge
          id="hero-glass"
          layer="glass"
          value={value}
          max={max}
          unit={unit}
          mounted
          className="absolute inset-0 h-full w-full"
          style={z(24)}
        />
      </div>
    </Tilt>
  );
}
