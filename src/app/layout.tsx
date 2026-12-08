import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BoilerPass: NJ Black Seal Low Pressure exam practice",
  description:
    "Independent practice questions for the New Jersey Black Seal Low Pressure boiler operator exam. In development.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
