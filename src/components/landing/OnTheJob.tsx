import Image, { type StaticImageData } from "next/image";
import type { CSSProperties } from "react";
import controls from "../../../public/photos/valve-actuator-controls.jpg";
import piping from "../../../public/photos/operator-piping-valves.jpg";
import technician from "../../../public/photos/technician-plant-room.jpg";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

// Stock photos from Unsplash (free to use under the Unsplash License). They show the trade, not
// BoilerPass users, so they never carry names, quotes or results.
type Photo = {
  src: StaticImageData;
  alt: string;
  caption: string;
  credit: string;
  creditUrl: string;
  position?: string;
};

const PHOTOS: Photo[] = [
  {
    src: technician,
    alt: "Technician in a hard hat and safety glasses checking equipment in a plant room",
    caption: "Checking equipment on a walkdown",
    credit: "ThisisEngineering",
    creditUrl: "https://unsplash.com/photos/9kYa--GkBPs",
    position: "92% 30%",
  },
  {
    src: piping,
    alt: "Operator looking up at piping and flanged valves",
    caption: "Tracing piping and valves",
    credit: "Hakan Çınar",
    creditUrl: "https://unsplash.com/photos/D8QERQMlfRs",
    position: "50% 40%",
  },
  {
    src: controls,
    alt: "Hand pressing a button on a valve actuator control panel",
    caption: "Working the controls",
    credit: "Raymond Sime",
    creditUrl: "https://unsplash.com/photos/rVTIsDcQaq4",
    position: "30% 35%",
  },
];

export function OnTheJob() {
  return (
    <section aria-labelledby="on-the-job" className="bg-face">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-20">
        <div className="grid gap-4 md:grid-cols-[1fr_24rem] md:items-end md:gap-12">
          <h2
            id="on-the-job"
            data-reveal
            className="text-[clamp(2.75rem,9vw,4rem)] font-extrabold"
          >
            Practice for the work, not just the test
          </h2>
          <p data-reveal style={step(1)} className="text-slate">
            A low pressure license means people trust you to run real equipment safely. The
            practice questions follow that work: controls, safety devices, water treatment and the
            New Jersey rules behind them.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr] md:gap-4">
          {PHOTOS.map((p, i) => (
            <figure
              key={p.creditUrl}
              data-reveal
              style={step(2 + i)}
              className={i === 0 ? "col-span-2 md:col-span-1" : undefined}
            >
              <div
                className={`relative overflow-hidden rounded-sm bg-paper ${
                  i === 0 ? "aspect-[3/2] md:aspect-auto md:h-80" : "aspect-[4/5] md:aspect-auto md:h-80"
                }`}
              >
                <Image
                  src={p.src}
                  alt={p.alt}
                  placeholder="blur"
                  fill
                  sizes={i === 0 ? "(min-width: 768px) 560px, 100vw" : "(min-width: 768px) 280px, 50vw"}
                  className="object-cover"
                  style={{ objectPosition: p.position }}
                />
              </div>
              <figcaption className="mt-2 border-l-2 border-orange pl-2.5">
                <span className="block font-bold leading-snug">{p.caption}</span>
                <span className="block text-xs text-slate">
                  Photo:{" "}
                  <a
                    href={p.creditUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-navy"
                  >
                    {p.credit} on Unsplash
                  </a>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
