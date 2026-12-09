"use client";

import type { PlanInterest } from "@/lib/consent";
import { sendPricingClick } from "@/lib/track-client";

/** Gumroad pre-order link that records an anonymous pricing click before leaving the site. */
export function PreorderLink({
  plan,
  href,
  className,
  children,
}: {
  plan: PlanInterest;
  href: string | undefined;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => sendPricingClick(plan, "preorder")}
    >
      {children}
    </a>
  );
}
