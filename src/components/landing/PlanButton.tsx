"use client";

import Link from "next/link";
import { STORAGE_KEYS, type PlanInterest } from "@/lib/consent";
import { sendPricingClick } from "@/lib/track-client";

/** "Notify me" button for a plan: remembers which plan interested the visitor, then goes to the form. */
export function PlanButton({
  plan,
  children,
  className,
}: {
  plan: PlanInterest;
  children: React.ReactNode;
  className: string;
}) {
  return (
    <Link
      href="/#waitlist"
      className={className}
      onClick={() => {
        sessionStorage.setItem(STORAGE_KEYS.planInterest, plan);
        sendPricingClick(plan, "notify");
      }}
    >
      {children}
    </Link>
  );
}
