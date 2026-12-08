"use client";

import { useRef, type ReactNode } from "react";

/**
 * 3D tilt: the child leans toward the pointer, with a soft glare that follows it, like light on a
 * gauge glass. With no pointer (phones) it sways gently on its own if `idle` is set. Reduced-motion
 * users get a still element (see globals.css).
 */
export function Tilt({
  children,
  max = 12,
  glare = true,
  idle = false,
  className = "",
}: {
  children: ReactNode;
  max?: number;
  glare?: boolean;
  idle?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--ry", `${(px - 0.5) * 2 * max}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * 2 * max}deg`);
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
      el.dataset.tilting = "";
    });
  }

  function leave() {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    delete el.dataset.tilting;
  }

  return (
    <div className={`tilt-scene ${className}`} onPointerMove={move} onPointerLeave={leave}>
      <div ref={ref} className={`tilt ${idle ? "tilt-idle" : ""}`}>
        {children}
        {glare && <span aria-hidden className="tilt-glare" />}
      </div>
    </div>
  );
}
