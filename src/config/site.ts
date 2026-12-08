/**
 * Business settings for the landing page, read from environment variables (see .env.example).
 * Pre-sale buttons only appear when every pre-sale setting is filled in, so nothing can be sold
 * without a delivery date and refund terms on the page (requirement LP-6).
 */

type Env = Record<string, string | undefined>;

export type PresaleConfig = {
  questionBankUrl?: string;
  fullPrepUrl?: string;
  deliveryDate?: string;
  refundTerms?: string;
};

export function presaleConfig(env: Env = process.env): PresaleConfig {
  return {
    questionBankUrl: env.NEXT_PUBLIC_GUMROAD_QUESTION_BANK_URL?.trim() || undefined,
    fullPrepUrl: env.NEXT_PUBLIC_GUMROAD_FULL_PREP_URL?.trim() || undefined,
    deliveryDate: env.NEXT_PUBLIC_PRESALE_DELIVERY_DATE?.trim() || undefined,
    refundTerms: env.NEXT_PUBLIC_PRESALE_REFUND_TERMS?.trim() || undefined,
  };
}

function isHttpsUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Pre-sale is open only with both checkout links (https), a delivery date and refund terms. */
export function presaleIsOpen(c: PresaleConfig): boolean {
  return (
    isHttpsUrl(c.questionBankUrl) &&
    isHttpsUrl(c.fullPrepUrl) &&
    !!c.deliveryDate &&
    !!c.refundTerms
  );
}

export function contactEmail(env: Env = process.env): string | undefined {
  return env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || undefined;
}

/** Date the licensing facts on the page were last checked against official sources. */
export const FACTS_CHECKED_ON = "December 8, 2026";
