import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { contactEmail } from "@/config/site";

export const metadata: Metadata = { title: "Privacy notice · BoilerPass" };

export default function PrivacyPage() {
  const email = contactEmail();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-14 text-ink">
        <h1 className="text-5xl font-extrabold text-navy">Privacy notice</h1>
        <p className="mt-2 text-sm text-slate">BoilerPass (working name), during development.</p>

        <h2 className="mt-8 text-3xl font-extrabold text-navy">What we collect</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5">
          <li>
            <strong>Launch list:</strong> your email address, the consent you gave and when, which
            plan you were looking at (if any), and the campaign link you arrived from (UTM tags), if
            any, or else the site you came from as a short label (for example &ldquo;reddit&rdquo;).
          </li>
          <li>
            <strong>Free quiz:</strong> which questions you were shown, your answers and your score.
            This is anonymous unless you later join the launch list from the same browser session,
            in which case the result is linked to your email.
          </li>
          <li>
            <strong>Visit statistics:</strong> we record anonymous page views and a few actions
            (starting the quiz, finishing it with its score, joining the list with the plan you
            looked at, clicking an offer). Each record holds only the page, the site or campaign you
            came from as a short label (for example &ldquo;reddit&rdquo;), and whether you use a
            phone or a computer. We don&rsquo;t store your IP address or your email with these
            records, and they use no cookies. Your browser keeps where you came from in session
            storage until you close the tab, so later actions in the same visit are counted for that
            source.
          </li>
          <li>
            <strong>Vercel Web Analytics:</strong> our host also counts page views and the same
            actions without cookies. It doesn&rsquo;t identify you across sites and never receives
            your email address.
          </li>
        </ul>
        <p className="mt-3">
          We don&rsquo;t use advertising cookies or trackers. We don&rsquo;t sell or share your
          email.
        </p>

        <h2 className="mt-8 text-3xl font-extrabold text-navy">Why</h2>
        <p className="mt-3">
          To tell you when BoilerPass and pre-orders open, and to learn which questions and offers
          are useful while we decide what to build.
        </p>

        <h2 className="mt-8 text-3xl font-extrabold text-navy">Payments</h2>
        <p className="mt-3">
          If pre-orders open, payment happens on Gumroad. Gumroad handles your card details under
          its own privacy policy; we never see them.
        </p>

        <h2 className="mt-8 text-3xl font-extrabold text-navy">Your choices</h2>
        <p className="mt-3">
          You can unsubscribe from any email, and ask us to delete your data at any time
          {email ? (
            <>
              {" "}
              by writing to{" "}
              <a href={`mailto:${email}`} className="underline">
                {email}
              </a>
            </>
          ) : (
            " (contact address to be published before launch)"
          )}
          .
        </p>

        <p className="mt-10">
          <Link href="/" className="font-medium text-navy underline">
            Back to BoilerPass
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
