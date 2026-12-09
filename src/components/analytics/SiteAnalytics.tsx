"use client";

import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { getAttribution, sendPageView } from "@/lib/track-client";

// Module-level so React's development double-run of effects doesn't count a page twice.
let lastPath: string | null = null;

/** Vercel Web Analytics plus first-party page views. The /admin pages are never counted. */
export function SiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname === lastPath) return;
    lastPath = pathname;
    getAttribution(); // Remember the landing source before any internal navigation.
    sendPageView(pathname);
  }, [pathname]);

  return (
    <Analytics beforeSend={(e) => (new URL(e.url).pathname.startsWith("/admin") ? null : e)} />
  );
}
