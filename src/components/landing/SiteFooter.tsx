import Image from "next/image";
import Link from "next/link";
import { FACTS_CHECKED_ON } from "@/config/site";
import logo from "../../../public/brand/boilerpass-logo.png";

export function Disclaimer() {
  return (
    <p>
      BoilerPass is an independent study aid. It is not affiliated with or endorsed by the New
      Jersey Department of Labor and Workforce Development (NJDOL) or ASME. Our questions are
      original practice questions, not official exam questions. Buying a study product does not
      replace NJDOL&rsquo;s eligibility, experience or application requirements: NJDOL decides who
      may take the exam and who is licensed. Licensing facts on this site were checked against
      official NJDOL sources on {FACTS_CHECKED_ON} and can change, so always confirm with NJDOL.
    </p>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-face pb-24 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-[0.95rem] text-slate sm:px-5 md:grid-cols-[16rem_1fr]">
        <div>
          <Image src={logo} alt="BoilerPass, NJ Black Seal exam prep" className="h-auto w-56" />
          <p className="mt-3 text-sm">BoilerPass (working name)</p>
        </div>
        <div className="space-y-4">
          <Disclaimer />
          <nav aria-label="Footer" className="flex gap-4">
            <Link
              href="/privacy"
              className="font-bold text-navy underline decoration-orange decoration-2 underline-offset-4"
            >
              Privacy notice
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
