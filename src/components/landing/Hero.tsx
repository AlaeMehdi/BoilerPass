import Link from "next/link";
import type { CSSProperties } from "react";
import { Gauge3D } from "./Gauge3D";

const POINTS = [
  {
    title: "Written for New Jersey",
    text: "Built around the Black Seal Low Pressure license and N.J.A.C. 12:90, not a generic boiler quiz.",
  },
  {
    title: "Every answer explained",
    text: "Plain-English explanations, including why each wrong option is wrong.",
  },
  {
    title: "Sources you can check",
    text: "Each question names the regulation or code section it comes from.",
  },
];

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function Hero() {
  return (
    <section id="hero" className="overflow-hidden bg-navy text-face">
      <div className="mx-auto grid max-w-6xl items-end gap-6 px-5 pt-10 sm:pt-16 md:grid-cols-[1fr_15rem] md:gap-10 lg:grid-cols-[1fr_21rem] lg:gap-16">
        <div className="pb-6 sm:pb-14 lg:pb-16">
          <p className="rise text-orange-soft" style={step(0)}>
            In development. Independent: not affiliated with NJDOL.
          </p>
          <h1
            className="rise mt-3 max-w-[12ch] text-[clamp(3rem,10.5vw,6.25rem)] md:text-[clamp(3rem,7.4vw,6.25rem)] font-extrabold"
            style={step(1)}
          >
            Practice for the NJ Black Seal Low Pressure exam
          </h1>
          <p className="rise mt-5 max-w-[34rem] text-lg text-face/85" style={step(2)}>
            Original practice questions, organized by topic, with clear explanations tied to the
            regulation or code section they come from. Try 10 questions free, no sign-up needed.
          </p>
          <div className="rise mt-8 flex flex-col gap-3 sm:flex-row" style={step(3)}>
            <Link
              href="/#quiz"
              className="press rounded-sm bg-orange px-6 py-4 text-center text-lg font-bold text-navy-deep hover:bg-orange-soft"
            >
              Take the free quiz
            </Link>
            <Link
              href="/#eligibility"
              className="press rounded-sm border-2 border-face/35 px-6 py-4 text-center text-lg font-bold hover:border-face hover:bg-navy-soft"
            >
              Check if I can apply
            </Link>
          </div>
        </div>

        {/* The gauge reads the size of the free quiz: its needle sweeps up to 10 on load. */}
        <div className="relative -mb-px mx-auto w-44 self-end sm:w-56 md:w-full">
          <Gauge3D value={10} max={10} unit="free questions" />
        </div>
      </div>

      <div className="border-t border-navy-soft bg-navy-deep">
        <dl className="mx-auto grid max-w-6xl px-5 sm:grid-cols-3 sm:divide-x sm:divide-navy-soft">
          {POINTS.map((p, i) => (
            <div
              key={p.title}
              className="rise border-b border-navy-soft py-5 last:border-b-0 sm:border-b-0 sm:px-6 sm:first:pl-0"
              style={step(4 + i)}
            >
              <dt className="font-bold text-orange-soft">{p.title}</dt>
              <dd className="mt-1 text-[0.95rem] text-face/80">{p.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
