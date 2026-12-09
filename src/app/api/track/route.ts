import type { NextRequest } from "next/server";
import { getDb } from "@/server/db";
import { recordEventSafely } from "@/server/modules/analytics/analytics";
import { createRateLimiter } from "@/server/rate-limit";
import { PLAN_PRICE, trackBodySchema } from "@/lib/traffic";

/**
 * POST /api/track: anonymous page views and pricing clicks sent by the browser (navigator.sendBeacon).
 * Always answers quickly with no body. The IP address is only used in memory for rate limiting.
 */

const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });
const MAX_BODY_BYTES = 4_096;

function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Older browsers omit it on same-origin beacons.
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (!limiter(ip)) return new Response(null, { status: 429 });

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = trackBodySchema.safeParse(json);
  if (!parsed.success) return new Response(null, { status: 400 });
  const body = parsed.data;

  await recordEventSafely(getDb, request.headers, {
    event: body.event,
    path: body.path,
    attribution: body.attribution,
    metadata:
      body.event === "pricing_clicked"
        ? { plan: PLAN_PRICE[body.plan], action: body.action }
        : undefined,
  });
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
