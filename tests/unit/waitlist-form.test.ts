import { describe, expect, it } from "vitest";
import { parseWaitlistForm } from "@/server/modules/leads/leads";

function form(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

describe("parseWaitlistForm", () => {
  it("accepts a valid email with consent and normalises it", () => {
    const res = parseWaitlistForm(form({ email: "  Pat@Example.COM ", consent: "on" }));
    expect(res).toEqual({
      kind: "valid",
      input: expect.objectContaining({ email: "pat@example.com" }),
    });
  });

  it("keeps optional context fields", () => {
    const res = parseWaitlistForm(
      form({
        email: "pat@example.com",
        consent: "on",
        planInterest: "full-prep",
        utmSource: "google",
        quizResultId: "abc123",
      }),
    );
    expect(res.kind === "valid" && res.input).toMatchObject({
      planInterest: "full-prep",
      utmSource: "google",
      quizResultId: "abc123",
    });
  });

  it("drops an unknown plan instead of failing", () => {
    const res = parseWaitlistForm(
      form({ email: "pat@example.com", consent: "on", planInterest: "gold" }),
    );
    expect(res.kind === "valid" && res.input.planInterest).toBeUndefined();
  });

  it("requires consent", () => {
    const res = parseWaitlistForm(form({ email: "pat@example.com" }));
    expect(res.kind).toBe("invalid");
    expect(res.kind === "invalid" && res.fieldErrors.consent).toBeTruthy();
  });

  it("rejects an invalid email", () => {
    const res = parseWaitlistForm(form({ email: "not-an-email", consent: "on" }));
    expect(res.kind === "invalid" && res.fieldErrors.email).toBe("Enter a valid email address.");
  });

  it("treats a filled honeypot as a bot", () => {
    expect(
      parseWaitlistForm(form({ email: "pat@example.com", consent: "on", company: "Acme" })),
    ).toEqual({
      kind: "bot",
    });
  });
});
