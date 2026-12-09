import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure helpers for the /admin session (no Next.js imports, so they can be unit tested).
 * The cookie holds an expiry and an HMAC signature, never the password. Changing ADMIN_PASSWORD
 * signs everyone out.
 */

export const ADMIN_SESSION_HOURS = 12;
/** Shorter passwords are refused so a weak value can't open the dashboard. */
export const ADMIN_PASSWORD_MIN_LENGTH = 12;

type Env = Record<string, string | undefined>;

export function adminPassword(env: Env = process.env): string | undefined {
  const value = env.ADMIN_PASSWORD;
  return value && value.length >= ADMIN_PASSWORD_MIN_LENGTH ? value : undefined;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Constant-time comparison (hashing first makes the lengths equal). */
export function passwordMatches(candidate: string, expected: string): boolean {
  return timingSafeEqual(digest(candidate), digest(expected));
}

function signature(expiresAt: number, password: string) {
  return createHmac("sha256", digest(`boilerpass-admin:${password}`))
    .update(`admin:${expiresAt}`)
    .digest("base64url");
}

export function createSessionToken(password: string, now = Date.now()): string {
  const expiresAt = now + ADMIN_SESSION_HOURS * 60 * 60 * 1000;
  return `${expiresAt}.${signature(expiresAt, password)}`;
}

export function sessionTokenIsValid(
  token: string | undefined,
  password: string | undefined,
  now = Date.now(),
): boolean {
  if (!token || !password) return false;
  const [expires, sig] = token.split(".");
  const expiresAt = Number(expires);
  if (!sig || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  const expected = Buffer.from(signature(expiresAt, password));
  const given = Buffer.from(sig);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
