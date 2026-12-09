import type { CSSProperties } from "react";
import { presaleConfig, presaleIsOpen } from "@/config/site";
import type { PlanInterest } from "@/lib/consent";
import { PlanButton } from "./PlanButton";
import { PreorderLink } from "./PreorderLink";
import { Tilt } from "./Tilt";

type Plan = {
  id: PlanInterest;
  name: string;
  price: string;
  access: string;
  features: string[];
  highlighted?: boolean;
};

const PLANS: Plan[] = [
  {
    id: "question-bank",
    name: "Question Bank",
    price: "$29",
    access: "One-time payment",
    features: [
      "Original NJ Black Seal Low Pressure practice questions",
      "Explanation and source for every answer",
      "Practice by topic and difficulty",
    ],
  },
  {
    id: "full-prep",
    name: "Full Prep",
    price: "$49",
    access: "90 days of access",
    highlighted: true,
    features: [
      "Everything in the Question Bank",
      "Timed practice exams (format not confirmed as official)",
      "Progress and weak-topic tracking",
      "Study modules for each topic",
    ],
  },
];

const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function Pricing() {
  const config = presaleConfig();
  const open = presaleIsOpen(config);
  const checkout: Record<PlanInterest, string | undefined> = {
    "question-bank": config.questionBankUrl,
    "full-prep": config.fullPrepUrl,
  };

  return (
    <section id="pricing" className="ledger scroll-mt-16">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-5 sm:py-20">
        <h2 data-reveal className="text-[clamp(2.75rem,9vw,4rem)] font-extrabold">
          {open ? "Pricing" : "Planned pricing"}
        </h2>
        <p data-reveal style={step(1)} className="mt-4 max-w-[40rem] text-slate">
          BoilerPass is still in development. These are the launch prices we plan to offer.{" "}
          {open
            ? "Pre-orders are open through Gumroad; see the delivery date and refund terms below."
            : "Nothing is for sale yet: join the list and we’ll tell you when pre-orders open."}
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {PLANS.map((plan, i) => (
            <div key={plan.id} data-reveal style={step(2 + i)}>
              <Tilt max={6} className="h-full">
                <div
                  className={`flex h-full flex-col overflow-hidden rounded-md border-2 ${
                    plan.highlighted
                      ? "border-navy bg-navy text-face shadow-[0_30px_60px_-28px_rgba(26,54,93,0.7)]"
                      : "border-navy/20 bg-face shadow-[0_20px_40px_-30px_rgba(26,54,93,0.5)]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3 px-6 pt-6">
                    <h3 className="text-3xl font-extrabold">{plan.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                        plan.highlighted ? "bg-navy-soft text-orange-soft" : "bg-paper text-slate"
                      }`}
                    >
                      {open ? "Pre-order" : "Planned"}
                    </span>
                  </div>
                  <p className="px-6 pt-4">
                    <span className="font-display text-6xl leading-none font-extrabold">
                      {plan.price}
                    </span>{" "}
                    <span className={plan.highlighted ? "text-face/75" : "text-slate"}>
                      {plan.access}
                    </span>
                  </p>
                  <ul
                    className={`mt-6 flex-1 divide-y border-t px-6 ${
                      plan.highlighted
                        ? "divide-navy-soft border-navy-soft"
                        : "divide-rule border-rule"
                    }`}
                  >
                    {plan.features.map((f) => (
                      <li key={f} className="flex gap-3 py-3">
                        <svg
                          viewBox="0 0 24 24"
                          aria-hidden
                          className="mt-0.5 h-5 w-5 shrink-0 text-orange"
                        >
                          <path
                            d="M5 12.5l4.5 4.5L19 7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="px-6 pb-6">
                    {open ? (
                      <PreorderLink
                        plan={plan.id}
                        href={checkout[plan.id]}
                        className="press block rounded-sm bg-orange px-5 py-3.5 text-center font-bold text-navy-deep hover:bg-orange-soft"
                      >
                        Pre-order on Gumroad
                      </PreorderLink>
                    ) : (
                      <PlanButton
                        plan={plan.id}
                        className={`press block rounded-sm px-5 py-3.5 text-center font-bold ${
                          plan.highlighted
                            ? "bg-orange text-navy-deep hover:bg-orange-soft"
                            : "bg-navy text-face hover:bg-navy-soft"
                        }`}
                      >
                        Notify me when pre-orders open
                      </PlanButton>
                    )}
                  </div>
                </div>
              </Tilt>
            </div>
          ))}
        </div>

        {open && (
          <div className="mt-6 rounded-sm border-2 border-rule bg-face p-5 text-[0.95rem]">
            <p>
              <strong>Expected delivery:</strong> {config.deliveryDate}
            </p>
            <p className="mt-2">
              <strong>Refunds:</strong> {config.refundTerms}
            </p>
            <p className="mt-2">
              Payments are processed by Gumroad. We never see your card details.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
