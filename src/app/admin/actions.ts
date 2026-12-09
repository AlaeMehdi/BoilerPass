"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clearAdminCookie, setAdminCookie } from "@/server/admin-auth";
import { adminPassword, passwordMatches } from "@/server/admin-session";
import { createRateLimiter } from "@/server/rate-limit";

// Slows down password guessing: 10 tries per 15 minutes per address (kept in memory only).
const loginLimiter = createRateLimiter({ limit: 10, windowMs: 15 * 60_000 });

export type LoginState = { error?: string };

export async function adminLogin(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!loginLimiter(ip)) return { error: "Too many attempts. Wait 15 minutes and try again." };

  const expected = adminPassword();
  if (!expected)
    return { error: "Admin access isn't set up: ADMIN_PASSWORD is missing or too short." };

  const candidate = formData.get("password");
  if (typeof candidate !== "string" || !passwordMatches(candidate, expected)) {
    return { error: "Wrong password." };
  }
  await setAdminCookie(expected);
  redirect("/admin");
}

export async function adminLogout() {
  await clearAdminCookie();
  redirect("/admin");
}
