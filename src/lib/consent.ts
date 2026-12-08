/**
 * The exact consent wording shown next to the email checkbox. It is stored with each lead, so changing it
 * only affects new sign-ups. Shared by the form (client) and the server action.
 */
export const WAITLIST_CONSENT_TEXT =
  "Email me about the BoilerPass launch and pre-sale. I can unsubscribe at any time.";

export const PLAN_INTERESTS = ["question-bank", "full-prep"] as const;
export type PlanInterest = (typeof PLAN_INTERESTS)[number];

/** sessionStorage keys used to carry context from the quiz and pricing cards to the waitlist form. */
export const STORAGE_KEYS = {
  quizResultId: "boilerpass.quizResultId",
  planInterest: "boilerpass.planInterest",
} as const;
