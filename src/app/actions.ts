"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { getDb } from "@/server/db";
import {
  loadCategories,
  loadQuestionBank,
  questionBankDir,
  QuizAnswerError,
  scoreQuiz,
  selectFreeQuiz,
  isEligibleForFreeQuiz,
  toPublicQuestion,
  unreviewedAllowed,
  type PublicQuestion,
  type QuizScore,
} from "@/server/modules/content/question-bank";
import { addToWaitlist, parseWaitlistForm, saveQuizResult } from "@/server/modules/leads/leads";
import {
  leadReferrer,
  recordEventSafely,
  type EventInput,
} from "@/server/modules/analytics/analytics";
import { createRateLimiter } from "@/server/rate-limit";
import { attributionSchema, PLAN_PRICE, type Attribution } from "@/lib/traffic";

// Public, unauthenticated actions for the landing page. Each one validates its own input.

const quizLimiter = createRateLimiter({ limit: 20, windowMs: 60_000 });
const waitlistLimiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Records an anonymous statistic after the response is sent, so it never slows the action down. */
async function recordAfter(input: EventInput) {
  const h = await headers();
  after(() => recordEventSafely(getDb, h, input));
}

export type StartQuizResult =
  | { status: "ready"; questions: PublicQuestion[]; includesUnreviewed: boolean }
  | { status: "unavailable" };

export async function startQuiz(attribution?: Attribution): Promise<StartQuizResult> {
  const categories = loadCategories();
  const includeUnreviewed = unreviewedAllowed();
  const quiz = selectFreeQuiz(loadQuestionBank(questionBankDir(), categories), includeUnreviewed);
  if (quiz.length === 0) return { status: "unavailable" };
  const questions = quiz.map((q) => toPublicQuestion(q, categories));
  await recordAfter({
    event: "quiz_started",
    attribution: attributionSchema.parse(attribution),
    metadata: { questions: questions.length },
  });
  return { status: "ready", questions, includesUnreviewed: questions.some((q) => q.isUnreviewed) };
}

export type SubmitQuizResult =
  | ({ status: "scored"; resultId: string | null } & QuizScore)
  | { status: "error"; message: string };

export async function submitQuiz(
  answers: Record<string, number>,
  attribution?: Attribution,
): Promise<SubmitQuizResult> {
  if (!quizLimiter(await clientIp())) {
    return { status: "error", message: "Too many attempts. Please wait a minute and try again." };
  }
  if (typeof answers !== "object" || answers === null || Array.isArray(answers)) {
    return { status: "error", message: "Invalid answers." };
  }

  const categories = loadCategories();
  const includeUnreviewed = unreviewedAllowed();
  const eligible = loadQuestionBank(questionBankDir(), categories).filter((q) =>
    isEligibleForFreeQuiz(q, includeUnreviewed),
  );

  let score: QuizScore;
  try {
    score = scoreQuiz(eligible, answers, categories);
  } catch (e) {
    if (e instanceof QuizAnswerError) {
      return {
        status: "error",
        message: "Your answers didn't match this quiz. Please start again.",
      };
    }
    throw e;
  }

  // Saving the result is useful for validation metrics but must never block showing the score.
  let resultId: string | null = null;
  try {
    const saved = await saveQuizResult(getDb(), {
      answers,
      correctCount: score.correctCount,
      totalCount: score.totalCount,
      includedUnreviewed: score.results.some((r) => r.isUnreviewed),
    });
    resultId = saved.id;
  } catch (e) {
    console.error("[submitQuiz] could not save quiz result", e);
  }

  await recordAfter({
    event: "quiz_completed",
    attribution: attributionSchema.parse(attribution),
    metadata: {
      correct: score.correctCount,
      total: score.totalCount,
      percent: score.totalCount ? Math.round((score.correctCount / score.totalCount) * 100) : 0,
    },
  });

  return { status: "scored", resultId, ...score };
}

export type WaitlistState =
  | { status: "idle" }
  | { status: "success" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: Partial<Record<"email" | "consent", string>>;
    };

export async function joinWaitlist(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  if (!waitlistLimiter(await clientIp())) {
    return { status: "error", message: "Too many attempts. Please wait a minute and try again." };
  }

  const parsed = parseWaitlistForm(formData);
  if (parsed.kind === "bot") return { status: "success" };
  if (parsed.kind === "invalid") return { status: "error", fieldErrors: parsed.fieldErrors };

  const input = parsed.input;
  const h = await headers();
  const fullReferrer = input.referrer;
  input.referrer = leadReferrer(fullReferrer, h.get("host"));

  try {
    await addToWaitlist(getDb(), input);
    await recordAfter({
      event: "waitlist_submitted",
      attribution: { utmSource: input.utmSource, referrer: fullReferrer, path: "/" },
      metadata: {
        plan: input.planInterest ? PLAN_PRICE[input.planInterest] : "none",
        tookQuiz: !!input.quizResultId,
      },
    });
    return { status: "success" };
  } catch (e) {
    console.error("[joinWaitlist] could not save lead", e);
    return { status: "error", message: "Something went wrong on our side. Please try again." };
  }
}
