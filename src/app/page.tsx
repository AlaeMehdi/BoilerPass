import { EligibilityChecklist } from "@/components/landing/EligibilityChecklist";
import { Hero } from "@/components/landing/Hero";
import { MobileActionBar } from "@/components/landing/MobileActionBar";
import { OnTheJob } from "@/components/landing/OnTheJob";
import { Pricing } from "@/components/landing/Pricing";
import { RevealOnScroll } from "@/components/landing/RevealOnScroll";
import { SampleQuiz } from "@/components/landing/SampleQuiz";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { WaitlistForm } from "@/components/landing/WaitlistForm";
import { FACTS_CHECKED_ON } from "@/config/site";

// M1 validation landing page (PRODUCT_REQUIREMENTS.md, LP-1 to LP-9).
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <OnTheJob />
        <EligibilityChecklist checkedOn={FACTS_CHECKED_ON} />
        <SampleQuiz />
        <Pricing />
        <WaitlistForm />
      </main>
      <SiteFooter />
      <MobileActionBar />
      <RevealOnScroll />
    </>
  );
}
