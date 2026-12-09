import { describe, expect, it } from "vitest";
import { presaleConfig, presaleIsOpen } from "@/config/site";
import { createRateLimiter } from "@/server/rate-limit";
import { databaseUrl, migrationDatabaseUrl } from "@/server/database-url";

describe("createRateLimiter", () => {
  it("allows up to the limit per window, then blocks, then resets", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(check("ip", 0)).toBe(true);
    expect(check("ip", 10)).toBe(true);
    expect(check("ip", 20)).toBe(false);
    expect(check("other-ip", 20)).toBe(true);
    expect(check("ip", 1000)).toBe(true);
  });
});

describe("presale configuration", () => {
  const full = {
    NEXT_PUBLIC_GUMROAD_BASIC_URL: "https://example.gumroad.com/l/bank",
    NEXT_PUBLIC_GUMROAD_PRO_URL: "https://example.gumroad.com/l/full",
    NEXT_PUBLIC_PRESALE_DELIVERY_DATE: "March 2027",
    NEXT_PUBLIC_PRESALE_REFUND_TERMS: "Full refund until launch.",
  };

  it("is open only when links, delivery date and refund terms are all set", () => {
    expect(presaleIsOpen(presaleConfig(full))).toBe(true);
    for (const key of Object.keys(full)) {
      expect(presaleIsOpen(presaleConfig({ ...full, [key]: "" }))).toBe(false);
    }
  });

  it("requires https checkout links", () => {
    expect(
      presaleIsOpen(presaleConfig({ ...full, NEXT_PUBLIC_GUMROAD_PRO_URL: "http://x.test" })),
    ).toBe(false);
    expect(
      presaleIsOpen(presaleConfig({ ...full, NEXT_PUBLIC_GUMROAD_PRO_URL: "javascript:alert(1)" })),
    ).toBe(false);
  });

  it("is closed with no settings (the current state)", () => {
    expect(presaleIsOpen(presaleConfig({}))).toBe(false);
  });
});

describe("database URL", () => {
  it("reads the plain names first, then the integration's BOILERPASS_ prefix", () => {
    expect(databaseUrl({ DATABASE_URL: "plain", BOILERPASS_DATABASE_URL: "prefixed" })).toBe(
      "plain",
    );
    expect(databaseUrl({ BOILERPASS_DATABASE_URL: "prefixed" })).toBe("prefixed");
    expect(databaseUrl({ DATABASE_URL: "  " })).toBeUndefined();
  });

  it("prefers a direct URL for migrations", () => {
    expect(
      migrationDatabaseUrl({
        BOILERPASS_DATABASE_URL: "pooled",
        BOILERPASS_POSTGRES_URL_NON_POOLING: "direct",
      }),
    ).toBe("direct");
    expect(migrationDatabaseUrl({ BOILERPASS_DATABASE_URL: "pooled" })).toBe("pooled");
    expect(migrationDatabaseUrl({})).toBeUndefined();
  });
});
