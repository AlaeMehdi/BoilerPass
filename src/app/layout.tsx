import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Big_Shoulders } from "next/font/google";
import { SiteAnalytics } from "@/components/analytics/SiteAnalytics";
import "./globals.css";

// Headings: condensed and industrial. Body: chosen for unambiguous letters and numerals on phones.
const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-big-shoulders" });
const body = Atkinson_Hyperlegible_Next({ subsets: ["latin"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "BoilerPass: NJ Black Seal Low Pressure exam practice",
  description:
    "Independent practice questions for the New Jersey Black Seal Low Pressure boiler operator exam. In development.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

// Lets CSS hide scroll-reveal content only when JavaScript is running to reveal it again.
const markJs = "document.documentElement.classList.add('js')";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full scroll-smooth antialiased ${display.variable} ${body.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: markJs }} />
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        {/* Cookieless page views: Vercel Web Analytics and our own anonymous statistics (/admin). */}
        <SiteAnalytics />
      </body>
    </html>
  );
}
