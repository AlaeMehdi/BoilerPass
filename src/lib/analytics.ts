import { track } from "@vercel/analytics";

/**
 * The three conversion events sent to Vercel Web Analytics. Properties never carry an email
 * address or any other personal data: only counts and the plan a visitor clicked.
 * Note: Vercel shows custom events only on paid plans; page views work on every plan.
 */
type Events = {
  quiz_started: { questions: number };
  quiz_completed: { correct: number; total: number; percent: number };
  waitlist_submitted: { plan: string; tookQuiz: boolean };
};

export function trackEvent<K extends keyof Events>(name: K, props: Events[K]): void {
  try {
    track(name, props);
  } catch {
    // Analytics must never break the page.
  }
}
