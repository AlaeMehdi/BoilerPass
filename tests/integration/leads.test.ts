import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { WAITLIST_CONSENT_TEXT } from "@/lib/consent";
import { addToWaitlist, saveQuizResult } from "@/server/modules/leads/leads";
import { createPrismaClient } from "@/server/prisma-client";

const db = createPrismaClient();

beforeEach(async () => {
  await db.freeQuizResult.deleteMany();
  await db.lead.deleteMany();
});

afterAll(async () => {
  await db.$disconnect();
});

describe("addToWaitlist", () => {
  it("stores the email with consent text, time and context", async () => {
    const now = new Date("2026-12-08T12:00:00Z");
    await addToWaitlist(
      db,
      { email: "pat@example.com", consent: "on", planInterest: "full-prep", utmSource: "google" },
      now,
    );
    const lead = await db.lead.findUniqueOrThrow({ where: { email: "pat@example.com" } });
    expect(lead).toMatchObject({
      consent: true,
      consentText: WAITLIST_CONSENT_TEXT,
      consentAt: now,
      planInterest: "full-prep",
      utmSource: "google",
      licenseInterest: "NJ_BLACK_SEAL_LP",
    });
  });

  it("is idempotent and keeps the first consent record", async () => {
    const first = new Date("2026-12-01T00:00:00Z");
    await addToWaitlist(db, { email: "pat@example.com", consent: "on" }, first);
    await addToWaitlist(db, {
      email: "pat@example.com",
      consent: "on",
      planInterest: "question-bank",
    });
    const leads = await db.lead.findMany();
    expect(leads).toHaveLength(1);
    expect(leads[0].consentAt).toEqual(first);
    expect(leads[0].planInterest).toBeNull();
  });

  it("links an unlinked quiz result to the lead", async () => {
    const result = await saveQuizResult(db, {
      answers: { "LP-SAF-0001": 1 },
      correctCount: 1,
      totalCount: 1,
      includedUnreviewed: false,
    });
    const lead = await addToWaitlist(db, {
      email: "pat@example.com",
      consent: "on",
      quizResultId: result.id,
    });
    const saved = await db.freeQuizResult.findUniqueOrThrow({ where: { id: result.id } });
    expect(saved.leadId).toBe(lead.id);
  });

  it("does not re-link a quiz result that already belongs to someone else", async () => {
    const result = await saveQuizResult(db, {
      answers: {},
      correctCount: 0,
      totalCount: 0,
      includedUnreviewed: false,
    });
    const owner = await addToWaitlist(db, {
      email: "owner@example.com",
      consent: "on",
      quizResultId: result.id,
    });
    await addToWaitlist(db, { email: "other@example.com", consent: "on", quizResultId: result.id });
    const saved = await db.freeQuizResult.findUniqueOrThrow({ where: { id: result.id } });
    expect(saved.leadId).toBe(owner.id);
  });

  it("ignores an unknown quiz result id", async () => {
    await expect(
      addToWaitlist(db, {
        email: "pat@example.com",
        consent: "on",
        quizResultId: "does-not-exist",
      }),
    ).resolves.toBeTruthy();
  });
});

describe("saveQuizResult", () => {
  it("records keys, answers, score and whether drafts were included", async () => {
    const answers = { "LP-REG-0001": 1, "LP-SAF-0001": 0 };
    const { id } = await saveQuizResult(db, {
      answers,
      correctCount: 1,
      totalCount: 2,
      includedUnreviewed: true,
    });
    const saved = await db.freeQuizResult.findUniqueOrThrow({ where: { id } });
    expect(saved).toMatchObject({
      questionKeys: ["LP-REG-0001", "LP-SAF-0001"],
      answers,
      correctCount: 1,
      totalCount: 2,
      includedUnreviewed: true,
      leadId: null,
    });
  });
});
