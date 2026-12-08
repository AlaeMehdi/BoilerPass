"use client";

import { useState, type CSSProperties } from "react";
import {
  AFTER_YOU_APPLY,
  ELIGIBILITY_ITEMS,
  NJDOL_PROGRAM_URL,
  PENDING_CONFIRMATION,
} from "@/lib/eligibility";

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function EligibilityChecklist({ checkedOn }: { checkedOn: string }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const doneCount = ELIGIBILITY_ITEMS.filter((i) => checked[i.id]).length;
  const allDone = doneCount === ELIGIBILITY_ITEMS.length;
  const missing = ELIGIBILITY_ITEMS.filter((i) => !checked[i.id]);

  return (
    <section id="eligibility" className="ledger scroll-mt-16">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-5 sm:py-20">
        <h2 data-reveal className="text-[clamp(2.75rem,9vw,4rem)] font-extrabold">
          Am I eligible to apply?
        </h2>
        <p data-reveal style={step(1)} className="mt-4 max-w-[40rem] text-slate">
          Tick what applies to you. Each requirement comes from New Jersey&rsquo;s boiler regulation
          (N.J.A.C. 12:90) or NJDOL&rsquo;s application form, with the section shown. Checked
          against official sources on {checkedOn}. This is a guide, not legal advice: NJDOL decides
          who may take the exam.
        </p>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_19rem]">
          {/* The checklist is laid out like a log sheet: one ruled row per requirement. */}
          <fieldset
            data-reveal
            style={step(2)}
            className="overflow-hidden rounded-sm border-2 border-navy bg-face shadow-[0_18px_40px_-24px_rgba(26,54,93,0.45)]"
          >
            <legend className="sr-only">Low pressure black seal requirements</legend>
            <div
              aria-hidden
              className="hidden grid-cols-[3.5rem_1fr_11rem] border-b-2 border-navy bg-navy font-display text-lg font-bold text-face sm:grid"
            >
              <span className="py-2 text-center">Check</span>
              <span className="px-4 py-2">Requirement</span>
              <span className="px-4 py-2">Source</span>
            </div>
            <ul>
              {ELIGIBILITY_ITEMS.map((item) => {
                const on = !!checked[item.id];
                return (
                  <li key={item.id} className="border-b border-rule last:border-b-0">
                    <label
                      className={`grid cursor-pointer grid-cols-[3.5rem_1fr] transition-colors duration-300 sm:grid-cols-[3.5rem_1fr_11rem] ${
                        on ? "bg-ok-tint" : "hover:bg-paper"
                      }`}
                    >
                      <span className="flex justify-center border-r border-rule pt-4">
                        {/* The real checkbox sits invisibly on top of the drawn box, so it gets the click. */}
                        <span className="relative h-7 w-7">
                          <input
                            type="checkbox"
                            className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
                            checked={on}
                            onChange={(e) =>
                              setChecked((c) => ({ ...c, [item.id]: e.target.checked }))
                            }
                          />
                          <span
                            aria-hidden
                            className={`grid h-7 w-7 place-items-center rounded-sm border-2 transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-orange ${
                              on ? "border-ok bg-ok" : "border-slate/60 bg-face"
                            }`}
                          >
                            {on && (
                              <svg viewBox="0 0 24 24" className="pop h-5 w-5">
                                <path
                                  d="M5 12.5l4.5 4.5L19 7"
                                  fill="none"
                                  stroke="#fff"
                                  strokeWidth="3.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </span>
                        </span>
                      </span>
                      <span className="px-4 py-4">
                        <span className="block font-bold">{item.label}</span>
                        <span className="mt-1 block text-[0.95rem] text-slate">{item.detail}</span>
                        <span className="mt-2 block text-sm text-slate sm:hidden">
                          Source: {item.citation}
                        </span>
                      </span>
                      <span className="hidden border-l border-rule px-4 py-4 text-sm text-slate sm:block">
                        {item.citation}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <div
              role="status"
              aria-live="polite"
              className={`border-t-2 border-navy px-4 py-4 transition-colors duration-500 sm:pl-[4.5rem] ${
                allDone ? "bg-ok text-face" : "bg-paper"
              }`}
            >
              <div className="flex items-center gap-3">
                <p key={doneCount} className="pop font-display text-3xl font-extrabold">
                  {doneCount} of {ELIGIBILITY_ITEMS.length} checked
                </p>
                <span
                  aria-hidden
                  className="h-2 flex-1 overflow-hidden rounded-full bg-rule/70 sm:max-w-48"
                >
                  <span
                    className={`block h-full rounded-full transition-[width] duration-500 ease-out ${allDone ? "bg-face" : "bg-orange"}`}
                    style={{ width: `${(doneCount / ELIGIBILITY_ITEMS.length) * 100}%` }}
                  />
                </span>
              </div>
              {allDone ? (
                <p className="mt-1">
                  You appear to meet the published requirements for the low pressure black seal
                  exam. Confirm with NJDOL before you apply.
                </p>
              ) : (
                <p className="mt-1 text-[0.95rem] text-slate">
                  Still to confirm: {missing.map((m) => m.short).join("; ")}.
                </p>
              )}
            </div>
          </fieldset>

          <aside className="space-y-8">
            {/* Unconfirmed facts hang on a tag, like a note on equipment that isn't cleared yet. */}
            <div
              data-reveal
              style={step(3)}
              className="relative rounded-sm border-2 border-dashed border-orange bg-face p-5 pt-9"
            >
              <span
                aria-hidden
                className="absolute top-3 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-orange bg-paper"
              />
              <h3 className="text-2xl font-extrabold">Waiting for NJDOL confirmation</h3>
              <p className="mt-2 text-[0.95rem]">
                We couldn&rsquo;t confirm these from official sources, so we don&rsquo;t state them:
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.95rem] text-slate marker:text-orange">
                {PENDING_CONFIRMATION.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>

            <div data-reveal style={step(4)}>
              <h3 className="text-2xl font-extrabold">After you apply</h3>
              <ul className="mt-3 divide-y divide-rule border-y border-rule text-[0.95rem]">
                {AFTER_YOU_APPLY.map((f) => (
                  <li key={f.text} className="py-2.5">
                    {f.text} <span className="text-sm text-slate">({f.citation})</span>
                  </li>
                ))}
              </ul>
            </div>

            <p data-reveal style={step(5)} className="text-[0.95rem]">
              Official information:{" "}
              <a
                href={NJDOL_PROGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-navy underline decoration-orange decoration-2 underline-offset-4"
              >
                NJDOL Boiler and Pressure Vessel Compliance
              </a>
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
