import { z } from "zod";
import { PLAN_INTERESTS, type PlanInterest } from "./consent";

/**
 * First-party visit statistics shared by the browser, /api/track, the server actions and /admin.
 * Everything here is anonymous: no IP address, no email, no visitor id. Pure functions, unit tested.
 */

export const ANALYTICS_EVENTS = [
  "page_view",
  "quiz_started",
  "quiz_completed",
  "waitlist_submitted",
  "pricing_clicked",
] as const;
export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

/**
 * Events the browser may send to /api/track. The quiz and waitlist events are recorded by the server
 * actions themselves, so they can't be inflated or blocked from the browser.
 */
export const CLIENT_EVENTS = ["page_view", "pricing_clicked"] as const;
export type ClientEventName = (typeof CLIENT_EVENTS)[number];

export const PLAN_PRICE: Record<PlanInterest, "$29" | "$49"> = {
  "question-bank": "$29",
  "full-prep": "$49",
};

export type Device = "mobile" | "desktop";

/** Tablets count as mobile: what matters here is "on a phone-sized touch screen or not". */
export function deviceFromUserAgent(ua: string | null | undefined): Device {
  return ua && /Mobi|Android|iPhone|iPad|iPod|Windows Phone|Silk/i.test(ua) ? "mobile" : "desktop";
}

/** Crawlers, link previews and headless browsers are not visitors. */
export function isBot(ua: string | null | undefined): boolean {
  if (!ua) return true;
  return /bot|crawl|spider|slurp|facebookexternalhit|headless|lighthouse|curl|wget|python|axios|node-fetch/i.test(
    ua,
  );
}

const KNOWN_REFERRERS: [RegExp, string][] = [
  [/(^|\.)reddit\.com$|(^|\.)redd\.it$/, "reddit"],
  [/(^|\.)whatsapp\.(com|net)$|^wa\.me$/, "whatsapp"],
  [/(^|\.)facebook\.com$|^fb\.me$|(^|\.)fb\.com$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "linkedin"],
  [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, "x"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "youtube"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/(^|\.)yahoo\.com$/, "yahoo"],
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, "chatgpt"],
];

/**
 * Turns a referrer URL into a short label. Only the host is kept, never the path or query, which can
 * contain personal data. Internal navigation and a missing referrer count as "direct".
 */
export function referrerLabel(
  referrer: string | null | undefined,
  ownHost?: string | null,
): string {
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host) return "direct";
  if (
    ownHost &&
    host ===
      ownHost
        .toLowerCase()
        .replace(/^www\./, "")
        .replace(/:\d+$/, "")
  ) {
    return "direct";
  }
  for (const [pattern, label] of KNOWN_REFERRERS) if (pattern.test(host)) return label;
  return host.slice(0, 100);
}

/** Normalises a utm_source value: lowercase, trimmed, limited to a short safe label. */
export function cleanUtmSource(value: string | null | undefined): string | undefined {
  const v = value
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return v || undefined;
}

/** utm_source wins; otherwise the referrer label. */
export function attributeSource(
  attribution: { utmSource?: string | null; referrer?: string | null } | undefined,
  ownHost?: string | null,
): string {
  return cleanUtmSource(attribution?.utmSource) ?? referrerLabel(attribution?.referrer, ownHost);
}

/** Keeps only a plain path ("/privacy"), never a query string or fragment. */
export function cleanPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  const path = value.split(/[?#]/)[0];
  return path.slice(0, 200) || "/";
}

/** What the browser remembers for the session to attribute later actions to the first visit. */
export const attributionSchema = z
  .object({
    utmSource: z.string().max(200).optional(),
    referrer: z.string().max(2000).optional(),
    path: z.string().max(2000).optional(),
  })
  .optional()
  .catch(undefined);
export type Attribution = z.infer<typeof attributionSchema>;

/** Body accepted by POST /api/track. Metadata is whitelisted per event, so nothing personal fits in it. */
export const trackBodySchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("page_view"),
    path: z.string().max(2000),
    attribution: attributionSchema,
  }),
  z.object({
    event: z.literal("pricing_clicked"),
    path: z.string().max(2000),
    attribution: attributionSchema,
    plan: z.enum(PLAN_INTERESTS),
    action: z.enum(["notify", "preorder"]),
  }),
]);
export type TrackBody = z.infer<typeof trackBodySchema>;
