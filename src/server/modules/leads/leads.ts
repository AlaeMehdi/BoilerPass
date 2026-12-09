import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { PLAN_INTERESTS, WAITLIST_CONSENT_TEXT, type PlanInterest } from "@/lib/consent";

/** Landing-page launch list and free-quiz results. Functions take the client so tests can use the test DB. */

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const waitlistSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Enter a valid email address." }).max(254)),
  consent: z.literal("on", { error: "Please tick the box so we can email you." }),
  planInterest: z.enum(PLAN_INTERESTS).optional().catch(undefined),
  utmSource: optionalText(100),
  utmMedium: optionalText(100),
  utmCampaign: optionalText(100),
  /** Full referrer URL from the browser; reduced to a short label by the action before saving. */
  referrer: optionalText(2000),
  quizResultId: optionalText(40),
});

/** Validated waitlist fields (optional context fields may be absent). */
export type WaitlistInput = {
  email: string;
  consent: "on";
  planInterest?: PlanInterest;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  /** Short label ("reddit"), never a full URL, by the time it reaches addToWaitlist. */
  referrer?: string;
  quizResultId?: string;
};

export type ParsedWaitlist =
  | { kind: "bot" }
  | { kind: "invalid"; fieldErrors: Partial<Record<"email" | "consent", string>> }
  | { kind: "valid"; input: WaitlistInput };

/** Validates the waitlist form. A filled honeypot field ("company") means a bot. */
export function parseWaitlistForm(formData: FormData): ParsedWaitlist {
  if (String(formData.get("company") ?? "").trim() !== "") return { kind: "bot" };

  const raw = (name: string) => {
    const v = formData.get(name);
    return typeof v === "string" ? v : undefined;
  };
  const parsed = waitlistSchema.safeParse({
    email: raw("email") ?? "",
    consent: raw("consent"),
    planInterest: raw("planInterest") || undefined,
    utmSource: raw("utmSource"),
    utmMedium: raw("utmMedium"),
    utmCampaign: raw("utmCampaign"),
    referrer: raw("referrer"),
    quizResultId: raw("quizResultId"),
  });
  if (parsed.success) return { kind: "valid", input: parsed.data };

  const fieldErrors: Partial<Record<"email" | "consent", string>> = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if ((field === "email" || field === "consent") && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return { kind: "invalid", fieldErrors };
}

/**
 * Adds an email to the launch list. Idempotent: an existing email is left unchanged (first consent record kept),
 * and the caller can't tell whether the email was already there.
 * If a quiz result id is given and that result isn't linked yet, it is linked to the lead.
 */
export async function addToWaitlist(db: PrismaClient, input: WaitlistInput, now = new Date()) {
  const lead = await db.lead.upsert({
    where: { email: input.email },
    update: {},
    create: {
      email: input.email,
      consent: true,
      consentText: WAITLIST_CONSENT_TEXT,
      consentAt: now,
      planInterest: input.planInterest,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      referrer: input.referrer?.slice(0, 100),
    },
  });
  if (input.quizResultId) {
    await db.freeQuizResult.updateMany({
      where: { id: input.quizResultId, leadId: null },
      data: { leadId: lead.id },
    });
  }
  return lead;
}

export async function saveQuizResult(
  db: PrismaClient,
  result: {
    answers: Record<string, number>;
    correctCount: number;
    totalCount: number;
    includedUnreviewed: boolean;
  },
) {
  return db.freeQuizResult.create({
    data: {
      questionKeys: Object.keys(result.answers),
      answers: result.answers,
      correctCount: result.correctCount,
      totalCount: result.totalCount,
      includedUnreviewed: result.includedUnreviewed,
    },
    select: { id: true },
  });
}
