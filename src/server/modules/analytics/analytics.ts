import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { PLAN_INTERESTS, type PlanInterest } from "@/lib/consent";
import {
  attributeSource,
  cleanPath,
  deviceFromUserAgent,
  isBot,
  PLAN_PRICE,
  referrerLabel,
  type AnalyticsEventName,
  type Attribution,
} from "@/lib/traffic";

/**
 * First-party visit statistics (anonymous) and the /admin dashboard queries.
 * Functions take the client so integration tests can use the test database.
 */

type HeaderReader = { get(name: string): string | null };

export type EventInput = {
  event: AnalyticsEventName;
  attribution?: Attribution;
  /** Path the event happened on; defaults to the attribution path, then "/". */
  path?: string;
  metadata?: Prisma.InputJsonObject;
};

/**
 * Records one event from the request headers (device, own host) and what the browser remembered
 * (utm_source, referrer). Never stores the IP address or the User-Agent itself. Bots are skipped.
 * Returns false when nothing was recorded.
 */
export async function recordEvent(
  db: PrismaClient,
  headers: HeaderReader,
  input: EventInput,
): Promise<boolean> {
  const ua = headers.get("user-agent");
  if (isBot(ua)) return false;
  await db.analyticsEvent.create({
    data: {
      event: input.event,
      path: cleanPath(input.path ?? input.attribution?.path),
      source: attributeSource(input.attribution, headers.get("host")),
      device: deviceFromUserAgent(ua),
      metadata: input.metadata,
    },
  });
  return true;
}

/** Same as recordEvent, but never throws: statistics must never break the page or an action. */
export async function recordEventSafely(
  db: () => PrismaClient,
  headers: HeaderReader,
  input: EventInput,
): Promise<void> {
  try {
    await recordEvent(db(), headers, input);
  } catch (e) {
    console.error(`[analytics] could not record ${input.event}`, e);
  }
}

// ── Dashboard ───────────────────────────────────────────────────────────────

export const RANGES = { "7d": 7, "30d": 30, all: null } as const;
export type Range = keyof typeof RANGES;

export function parseRange(value: string | string[] | undefined): Range {
  return typeof value === "string" && value in RANGES ? (value as Range) : "30d";
}

export function rangeStart(range: Range, now = new Date()): Date | undefined {
  const days = RANGES[range];
  return days === null ? undefined : new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export type PlanBreakdown = { $29: number; $49: number; none: number };

export type DashboardStats = {
  pageViews: number;
  quizStarted: number;
  quizCompleted: number;
  /** Completed ÷ started, 0–100, or null when nobody started. */
  completionRate: number | null;
  /** Average quiz score in percent, or null when nobody finished. */
  averageScore: number | null;
  waitlist: { total: number } & PlanBreakdown;
  pricingClicks: { total: number; $29: number; $49: number };
  /** Page views and sign-ups per source, most page views first. */
  sources: { source: string; pageViews: number; signups: number }[];
  devices: { mobile: number; desktop: number };
};

function planLabel(plan: unknown): "$29" | "$49" | "none" {
  return PLAN_INTERESTS.includes(plan as PlanInterest)
    ? PLAN_PRICE[plan as PlanInterest]
    : plan === "$29" || plan === "$49"
      ? plan
      : "none";
}

export async function getDashboardStats(db: PrismaClient, since?: Date): Promise<DashboardStats> {
  const createdAt = since ? { gte: since } : undefined;

  const [byEvent, bySource, byDevice, leadsByPlan, pricing, quizScores] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["event"], where: { createdAt }, _count: { _all: true } }),
    db.analyticsEvent.groupBy({
      by: ["event", "source"],
      where: { createdAt, event: { in: ["page_view", "waitlist_submitted"] } },
      _count: { _all: true },
    }),
    db.analyticsEvent.groupBy({
      by: ["device"],
      where: { createdAt, event: "page_view" },
      _count: { _all: true },
    }),
    db.lead.groupBy({ by: ["planInterest"], where: { createdAt }, _count: { _all: true } }),
    db.analyticsEvent.findMany({
      where: { createdAt, event: "pricing_clicked" },
      select: { metadata: true },
    }),
    db.analyticsEvent.findMany({
      where: { createdAt, event: "quiz_completed" },
      select: { metadata: true },
    }),
  ]);

  const count = (event: AnalyticsEventName) =>
    byEvent.find((r) => r.event === event)?._count._all ?? 0;
  const quizStarted = count("quiz_started");
  const quizCompleted = count("quiz_completed");

  const percents = quizScores
    .map((r) => (r.metadata as { percent?: unknown } | null)?.percent)
    .filter((p): p is number => typeof p === "number" && Number.isFinite(p));

  const waitlist = { total: 0, $29: 0, $49: 0, none: 0 };
  for (const row of leadsByPlan) {
    waitlist.total += row._count._all;
    waitlist[planLabel(row.planInterest)] += row._count._all;
  }

  const pricingClicks = { total: pricing.length, $29: 0, $49: 0 };
  for (const row of pricing) {
    const label = planLabel((row.metadata as { plan?: unknown } | null)?.plan);
    if (label !== "none") pricingClicks[label]++;
  }

  const sourceMap = new Map<string, { pageViews: number; signups: number }>();
  for (const row of bySource) {
    const entry = sourceMap.get(row.source) ?? { pageViews: 0, signups: 0 };
    if (row.event === "page_view") entry.pageViews += row._count._all;
    else entry.signups += row._count._all;
    sourceMap.set(row.source, entry);
  }
  const sources = [...sourceMap]
    .map(([source, v]) => ({ source, ...v }))
    .sort((a, b) => b.pageViews - a.pageViews || b.signups - a.signups);

  const devices = { mobile: 0, desktop: 0 };
  for (const row of byDevice) {
    if (row.device === "mobile" || row.device === "desktop") devices[row.device] += row._count._all;
  }

  return {
    pageViews: count("page_view"),
    quizStarted,
    quizCompleted,
    completionRate: quizStarted ? Math.round((quizCompleted / quizStarted) * 100) : null,
    averageScore: percents.length
      ? Math.round(percents.reduce((a, b) => a + b, 0) / percents.length)
      : null,
    waitlist,
    pricingClicks,
    sources,
    devices,
  };
}

// ── Waitlist list and CSV ───────────────────────────────────────────────────

export type LeadRow = {
  email: string;
  createdAt: Date;
  plan: "$29" | "$49" | "none";
  source: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  tookQuiz: boolean;
  unsubscribedAt: Date | null;
};

/** Newest first. `limit` undefined returns everyone (CSV export). */
export async function listLeads(
  db: PrismaClient,
  { since, limit }: { since?: Date; limit?: number } = {},
): Promise<LeadRow[]> {
  const leads = await db.lead.findMany({
    where: since ? { createdAt: { gte: since } } : undefined,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      email: true,
      createdAt: true,
      planInterest: true,
      utmSource: true,
      utmMedium: true,
      utmCampaign: true,
      referrer: true,
      unsubscribedAt: true,
      _count: { select: { quizResults: true } },
    },
  });
  return leads.map((l) => ({
    email: l.email,
    createdAt: l.createdAt,
    plan: planLabel(l.planInterest),
    source: l.utmSource ?? l.referrer ?? "direct",
    utmSource: l.utmSource,
    utmMedium: l.utmMedium,
    utmCampaign: l.utmCampaign,
    tookQuiz: l._count.quizResults > 0,
    unsubscribedAt: l.unsubscribedAt,
  }));
}

/** Label stored on a lead for where they came from when there were no UTM tags. */
export function leadReferrer(referrer: string | undefined, ownHost: string | null) {
  const label = referrerLabel(referrer, ownHost);
  return label === "direct" ? undefined : label;
}

/**
 * Quotes a CSV cell and neutralises spreadsheet formulas (a cell starting with = + - @ is prefixed
 * with an apostrophe), since emails and UTM tags come from visitors.
 */
export function csvCell(value: string | number | boolean | Date | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function leadsToCsv(rows: LeadRow[]): string {
  const header = [
    "email",
    "signed_up_at",
    "plan",
    "source",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "took_quiz",
    "unsubscribed_at",
  ];
  const lines = rows.map((r) =>
    [
      r.email,
      r.createdAt,
      r.plan,
      r.source,
      r.utmSource,
      r.utmMedium,
      r.utmCampaign,
      r.tookQuiz ? "yes" : "no",
      r.unsubscribedAt,
    ]
      .map(csvCell)
      .join(","),
  );
  // BOM so Excel opens UTF-8 correctly.
  return "﻿" + [header.join(","), ...lines].join("\r\n") + "\r\n";
}
