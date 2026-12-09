import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_HOURS,
  adminPassword,
  createSessionToken,
  sessionTokenIsValid,
} from "./admin-session";

/** Single-owner access to /admin, checked against the ADMIN_PASSWORD environment variable. */

export const ADMIN_COOKIE = "bp_admin";

/** True when the current request carries a valid admin session cookie. */
export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  await io(); // The expiry check reads the clock: keep it at request time.
  return sessionTokenIsValid(token, adminPassword());
}

export async function setAdminCookie(password: string) {
  (await cookies()).set(ADMIN_COOKIE, createSessionToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: ADMIN_SESSION_HOURS * 60 * 60,
  });
}

export async function clearAdminCookie() {
  (await cookies()).set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: 0,
  });
}
