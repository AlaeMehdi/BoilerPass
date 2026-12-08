import Image from "next/image";
import Link from "next/link";
import lockup from "../../../public/brand/boilerpass-lockup.png";

const NAV = [
  { href: "/#eligibility", label: "Am I eligible?" },
  { href: "/#quiz", label: "Free quiz" },
  { href: "/#pricing", label: "Pricing" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-face/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-5">
        <Link href="/" className="shrink-0" aria-label="BoilerPass home">
          <Image src={lockup} alt="BoilerPass" priority className="h-8 w-auto sm:h-9" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-[0.95rem]">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hidden rounded-sm px-3 py-2 text-slate hover:bg-paper hover:text-navy md:block"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/#waitlist"
            className="press ml-1 rounded-sm bg-navy px-4 py-2.5 font-bold text-face hover:bg-navy-soft"
          >
            Join the list
          </Link>
        </nav>
      </div>
    </header>
  );
}
