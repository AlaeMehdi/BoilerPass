import type { PlanInterest } from "./consent";
import type { Attribution, TrackBody } from "./traffic";

/**
 * Browser side of the first-party statistics. The first page of a visit remembers where the visitor
 * came from (utm tags, referrer) in sessionStorage, so later actions in the same tab are attributed to it.
 * sessionStorage is cleared when the tab closes; nothing identifies the visitor.
 */

const KEY = "boilerpass.attribution";

export type StoredAttribution = Attribution & { utmMedium?: string; utmCampaign?: string };

export function getAttribution(): StoredAttribution {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as StoredAttribution;
  } catch {
    // Storage blocked or corrupt: fall through and use this page.
  }
  const params = new URLSearchParams(window.location.search);
  const attribution: StoredAttribution = {
    utmSource: params.get("utm_source") ?? undefined,
    utmMedium: params.get("utm_medium") ?? undefined,
    utmCampaign: params.get("utm_campaign") ?? undefined,
    referrer: document.referrer || undefined,
    path: window.location.pathname,
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(attribution));
  } catch {
    // Not fatal.
  }
  return attribution;
}

/** Only what the server needs to attribute an event (no utm_medium/campaign). */
export function attributionForEvent(): Attribution {
  const { utmSource, referrer, path } = getAttribution();
  return { utmSource, referrer, path };
}

function send(body: TrackBody) {
  try {
    const json = JSON.stringify(body);
    // text/plain keeps the beacon a "simple" request; the server parses the JSON itself.
    if (navigator.sendBeacon?.("/api/track", new Blob([json], { type: "text/plain" }))) return;
    void fetch("/api/track", { method: "POST", body: json, keepalive: true }).catch(() => {});
  } catch {
    // Statistics must never break the page.
  }
}

export function sendPageView(path: string) {
  send({ event: "page_view", path, attribution: attributionForEvent() });
}

export function sendPricingClick(plan: PlanInterest, action: "notify" | "preorder") {
  send({
    event: "pricing_clicked",
    path: window.location.pathname,
    attribution: attributionForEvent(),
    plan,
    action,
  });
}
