import { describe, expect, it } from "vitest";
import {
  attributeSource,
  cleanPath,
  cleanUtmSource,
  deviceFromUserAgent,
  isBot,
  referrerLabel,
  trackBodySchema,
} from "@/lib/traffic";
import { csvCell, leadsToCsv, parseRange, rangeStart } from "@/server/modules/analytics/analytics";
import {
  adminPassword,
  createSessionToken,
  passwordMatches,
  sessionTokenIsValid,
} from "@/server/admin-session";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const WINDOWS_CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";

describe("traffic attribution", () => {
  it("labels known referrers by host only", () => {
    expect(referrerLabel("https://www.reddit.com/r/boilers/comments/abc?user=x")).toBe("reddit");
    expect(referrerLabel("https://out.reddit.com/t3_abc")).toBe("reddit");
    expect(referrerLabel("https://l.facebook.com/l.php?u=...")).toBe("facebook");
    expect(referrerLabel("https://www.google.co.uk/")).toBe("google");
    expect(referrerLabel("https://wa.me/123")).toBe("whatsapp");
    expect(referrerLabel("https://t.co/xyz")).toBe("x");
    expect(referrerLabel("https://forum.example.org/thread/42?email=a@b.c")).toBe(
      "forum.example.org",
    );
  });

  it("counts no referrer, bad URLs and internal navigation as direct", () => {
    expect(referrerLabel(undefined)).toBe("direct");
    expect(referrerLabel("not a url")).toBe("direct");
    expect(referrerLabel("https://boilerpass.vercel.app/privacy", "boilerpass.vercel.app")).toBe(
      "direct",
    );
    expect(referrerLabel("http://localhost:3000/", "localhost:3000")).toBe("direct");
  });

  it("prefers a cleaned utm_source over the referrer", () => {
    expect(attributeSource({ utmSource: " Reddit ", referrer: "https://google.com" })).toBe(
      "reddit",
    );
    expect(attributeSource({ utmSource: "<script>", referrer: "https://google.com" })).toBe(
      "script",
    );
    expect(attributeSource({ referrer: "https://google.com" })).toBe("google");
    expect(attributeSource(undefined)).toBe("direct");
    expect(cleanUtmSource("   ")).toBeUndefined();
  });

  it("detects phones, computers and bots", () => {
    expect(deviceFromUserAgent(IPHONE)).toBe("mobile");
    expect(deviceFromUserAgent(WINDOWS_CHROME)).toBe("desktop");
    expect(deviceFromUserAgent(null)).toBe("desktop");
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("curl/8.0")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot(IPHONE)).toBe(false);
  });

  it("keeps only the path", () => {
    expect(cleanPath("/privacy?email=a@b.c#x")).toBe("/privacy");
    expect(cleanPath("https://evil.example/")).toBe("/");
    expect(cleanPath("//evil.example")).toBe("/");
  });

  it("accepts only whitelisted client events and fields", () => {
    expect(trackBodySchema.safeParse({ event: "page_view", path: "/" }).success).toBe(true);
    expect(
      trackBodySchema.safeParse({
        event: "pricing_clicked",
        path: "/",
        plan: "full-prep",
        action: "notify",
      }).success,
    ).toBe(true);
    expect(trackBodySchema.safeParse({ event: "waitlist_submitted", path: "/" }).success).toBe(
      false,
    );
    expect(
      trackBodySchema.safeParse({
        event: "pricing_clicked",
        path: "/",
        plan: "$1",
        action: "notify",
      }).success,
    ).toBe(false);
    const parsed = trackBodySchema.parse({ event: "page_view", path: "/", email: "a@b.c" });
    expect(parsed).not.toHaveProperty("email");
  });
});

describe("dashboard helpers", () => {
  it("parses the period", () => {
    expect(parseRange("7d")).toBe("7d");
    expect(parseRange("all")).toBe("all");
    expect(parseRange("1y")).toBe("30d");
    expect(parseRange(undefined)).toBe("30d");
    const now = new Date("2026-12-09T12:00:00Z");
    expect(rangeStart("7d", now)?.toISOString()).toBe("2026-12-02T12:00:00.000Z");
    expect(rangeStart("all", now)).toBeUndefined();
  });

  it("writes safe CSV cells", () => {
    expect(csvCell("a@b.c")).toBe("a@b.c");
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell(null)).toBe("");
    const csv = leadsToCsv([
      {
        email: "a@example.com",
        createdAt: new Date("2026-12-09T10:00:00Z"),
        plan: "$49",
        source: "reddit",
        utmSource: "reddit",
        utmMedium: null,
        utmCampaign: null,
        tookQuiz: true,
        unsubscribedAt: null,
      },
    ]);
    expect(csv.split("\r\n")[1]).toBe(
      "a@example.com,2026-12-09T10:00:00.000Z,$49,reddit,reddit,,,yes,",
    );
  });
});

describe("admin session", () => {
  const password = "correct horse battery staple";

  it("refuses a missing or short ADMIN_PASSWORD", () => {
    expect(adminPassword({})).toBeUndefined();
    expect(adminPassword({ ADMIN_PASSWORD: "short" })).toBeUndefined();
    expect(adminPassword({ ADMIN_PASSWORD: password })).toBe(password);
  });

  it("compares passwords", () => {
    expect(passwordMatches(password, password)).toBe(true);
    expect(passwordMatches("wrong", password)).toBe(false);
  });

  it("accepts a fresh token and rejects expired, forged or re-keyed ones", () => {
    const now = 1_800_000_000_000;
    const token = createSessionToken(password, now);
    expect(sessionTokenIsValid(token, password, now + 1000)).toBe(true);
    expect(sessionTokenIsValid(token, password, now + 13 * 60 * 60 * 1000)).toBe(false);
    expect(sessionTokenIsValid(token, "another long password", now)).toBe(false);
    const [exp] = token.split(".");
    expect(
      sessionTokenIsValid(`${Number(exp) + 999999}.${token.split(".")[1]}`, password, now),
    ).toBe(false);
    expect(sessionTokenIsValid(undefined, password, now)).toBe(false);
    expect(sessionTokenIsValid(token, undefined, now)).toBe(false);
  });
});
