import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createPrismaClient } from "@/server/prisma-client";
import { addToWaitlist, saveQuizResult } from "@/server/modules/leads/leads";
import { getDashboardStats, listLeads, recordEvent } from "@/server/modules/analytics/analytics";

const db = createPrismaClient();

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1";
const DESKTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36";
const headers = (ua: string) =>
  new Headers({
    "user-agent": ua,
    host: "boilerpass.vercel.app",
    "x-forwarded-for": "203.0.113.9",
  });

beforeEach(async () => {
  await db.analyticsEvent.deleteMany();
  await db.freeQuizResult.deleteMany();
  await db.lead.deleteMany();
});

afterAll(async () => {
  await db.$disconnect();
});

describe("analytics events", () => {
  it("stores only the path, a source label and the device, never the IP or User-Agent", async () => {
    await recordEvent(db, headers(PHONE), {
      event: "page_view",
      path: "/?email=someone@example.com",
      attribution: { referrer: "https://www.reddit.com/r/boilers/comments/abc" },
    });
    const rows = await db.analyticsEvent.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      event: "page_view",
      path: "/",
      source: "reddit",
      device: "mobile",
    });
    expect(JSON.stringify(rows[0])).not.toContain("203.0.113.9");
    expect(JSON.stringify(rows[0])).not.toContain("iPhone");
  });

  it("skips bots", async () => {
    expect(await recordEvent(db, headers("Googlebot/2.1"), { event: "page_view", path: "/" })).toBe(
      false,
    );
    expect(await db.analyticsEvent.count()).toBe(0);
  });

  it("builds the dashboard numbers", async () => {
    const view = (ua: string, attribution: { utmSource?: string; referrer?: string }) =>
      recordEvent(db, headers(ua), { event: "page_view", path: "/", attribution });
    await view(PHONE, { utmSource: "reddit" });
    await view(PHONE, { utmSource: "reddit" });
    await view(DESKTOP, { referrer: "https://www.google.com/" });
    await view(DESKTOP, {});
    for (const percent of [60, 80]) {
      await recordEvent(db, headers(PHONE), { event: "quiz_started", path: "/" });
      await recordEvent(db, headers(PHONE), {
        event: "quiz_completed",
        path: "/",
        metadata: { correct: percent / 10, total: 10, percent },
      });
    }
    await recordEvent(db, headers(PHONE), { event: "quiz_started", path: "/" });
    await recordEvent(db, headers(DESKTOP), {
      event: "pricing_clicked",
      path: "/",
      metadata: { plan: "$49", action: "notify" },
    });
    await recordEvent(db, headers(PHONE), {
      event: "waitlist_submitted",
      path: "/",
      attribution: { utmSource: "reddit" },
      metadata: { plan: "$49", tookQuiz: true },
    });

    const quiz = await saveQuizResult(db, {
      answers: { A: 1 },
      correctCount: 8,
      totalCount: 10,
      includedUnreviewed: false,
    });
    await addToWaitlist(db, {
      email: "pro@example.com",
      consent: "on",
      planInterest: "full-prep",
      utmSource: "reddit",
      quizResultId: quiz.id,
    });
    await addToWaitlist(db, {
      email: "basic@example.com",
      consent: "on",
      planInterest: "question-bank",
      referrer: "google",
    });
    await addToWaitlist(db, { email: "none@example.com", consent: "on" });

    const stats = await getDashboardStats(db);
    expect(stats.pageViews).toBe(4);
    expect(stats.quizStarted).toBe(3);
    expect(stats.quizCompleted).toBe(2);
    expect(stats.completionRate).toBe(67);
    expect(stats.averageScore).toBe(70);
    expect(stats.waitlist).toEqual({ total: 3, $29: 1, $49: 1, none: 1 });
    expect(stats.pricingClicks).toEqual({ total: 1, $29: 0, $49: 1 });
    expect(stats.devices).toEqual({ mobile: 2, desktop: 2 });
    expect(stats.sources[0]).toEqual({ source: "reddit", pageViews: 2, signups: 1 });
    expect(stats.sources.map((s) => s.source).sort()).toEqual(["direct", "google", "reddit"]);

    const leads = await listLeads(db);
    const pro = leads.find((l) => l.email === "pro@example.com");
    expect(pro).toMatchObject({ plan: "$49", source: "reddit", tookQuiz: true });
    expect(leads.find((l) => l.email === "basic@example.com")).toMatchObject({
      plan: "$29",
      source: "google",
      tookQuiz: false,
    });
    expect(leads.find((l) => l.email === "none@example.com")?.source).toBe("direct");

    const future = new Date(Date.now() + 60_000);
    expect((await getDashboardStats(db, future)).pageViews).toBe(0);
  });
});
