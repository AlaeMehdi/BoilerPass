"use client";

import Link from "next/link";
import { useActionState, type CSSProperties } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions";
import { STORAGE_KEYS, WAITLIST_CONSENT_TEXT } from "@/lib/consent";
import { trackEvent } from "@/lib/analytics";
import { getAttribution } from "@/lib/track-client";

const initialState: WaitlistState = { status: "idle" };
const step = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Adds context the visitor already gave before submitting: where they first arrived from this visit
 * (UTM tags, referrer), their quiz result and the plan they clicked.
 */
function addContext(formData: FormData) {
  const a = getAttribution();
  for (const [field, value] of [
    ["utmSource", a.utmSource],
    ["utmMedium", a.utmMedium],
    ["utmCampaign", a.utmCampaign],
    ["referrer", a.referrer],
  ] as const) {
    if (value) formData.set(field, value);
  }
  const quizResultId = sessionStorage.getItem(STORAGE_KEYS.quizResultId);
  if (quizResultId) formData.set("quizResultId", quizResultId);
  const plan = sessionStorage.getItem(STORAGE_KEYS.planInterest);
  if (plan) formData.set("planInterest", plan);
}

export function WaitlistForm() {
  const [state, formAction, pending] = useActionState(
    async (prev: WaitlistState, formData: FormData) => {
      addContext(formData);
      const next = await joinWaitlist(prev, formData);
      if (next.status === "success") {
        trackEvent("waitlist_submitted", {
          plan: String(formData.get("planInterest") ?? "none"),
          tookQuiz: formData.has("quizResultId"),
        });
      }
      return next;
    },
    initialState,
  );
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <section id="waitlist" className="scroll-mt-16 bg-navy text-face">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 sm:px-5 sm:py-20 md:grid-cols-[1fr_26rem] md:gap-14">
        <div>
          <h2 data-reveal className="text-[clamp(2.75rem,9vw,4rem)] font-extrabold">
            Join the launch list
          </h2>
          <p data-reveal style={step(1)} className="mt-4 max-w-[30rem] text-lg text-face/80">
            Be first to know when the full question bank and pre-orders open. One or two emails, no
            spam.
          </p>
        </div>

        <div data-reveal style={step(2)}>
          {state.status === "success" ? (
            <div
              role="status"
              className="flip-up flex items-start gap-4 rounded-md bg-face p-6 text-navy"
              data-testid="waitlist-success"
            >
              <svg viewBox="0 0 48 48" aria-hidden className="h-12 w-12 shrink-0">
                <circle cx="24" cy="24" r="22" fill="var(--color-ok)" />
                <path
                  className="draw"
                  d="M14 25l7 7 13-15"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="text-lg font-bold">
                You&rsquo;re on the list. We&rsquo;ll email you when BoilerPass is ready.
              </p>
            </div>
          ) : (
            <form
              action={formAction}
              className="space-y-5 rounded-md bg-navy-deep p-5 ring-1 ring-navy-soft sm:p-6"
              noValidate
            >
              <div>
                <label htmlFor="waitlist-email" className="block font-bold">
                  Email address
                </label>
                <input
                  id="waitlist-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  aria-invalid={!!fieldErrors?.email}
                  aria-describedby={fieldErrors?.email ? "waitlist-email-error" : undefined}
                  className="mt-2 w-full rounded-sm border-2 border-navy-soft bg-face px-4 py-3.5 text-lg text-navy transition-colors placeholder:text-slate/70 focus:border-orange focus:outline-none aria-invalid:border-[#ff9b8f]"
                  placeholder="you@example.com"
                />
                {fieldErrors?.email && (
                  <p id="waitlist-email-error" className="mt-2 font-bold text-[#ffb4aa]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Honeypot: hidden from people, often filled by bots. */}
              <div className="hidden" aria-hidden>
                <label>
                  Company <input name="company" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] text-face/85">
                  <input
                    name="consent"
                    type="checkbox"
                    required
                    aria-invalid={!!fieldErrors?.consent}
                    className="mt-0.5 h-6 w-6 shrink-0 accent-orange"
                  />
                  <span>
                    {WAITLIST_CONSENT_TEXT} See our{" "}
                    <Link
                      href="/privacy"
                      className="font-bold underline decoration-orange decoration-2 underline-offset-4"
                    >
                      privacy notice
                    </Link>
                    .
                  </span>
                </label>
                {fieldErrors?.consent && (
                  <p className="mt-2 font-bold text-[#ffb4aa]">{fieldErrors.consent}</p>
                )}
              </div>

              {state.status === "error" && state.message && (
                <p role="alert" className="font-bold text-[#ffb4aa]">
                  {state.message}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="press w-full rounded-sm bg-orange px-5 py-4 text-lg font-bold text-navy-deep hover:bg-orange-soft disabled:opacity-60"
              >
                {pending ? "Joining…" : "Join the list"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
