import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import { SITE_NAME } from "@/lib/site.ts";
import "./globals.css";

// Downloaded at build time and served from this site, so visitors never contact Google.
const anton = Anton({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-anton" });
const inter = Inter({
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
});

const siteUrl = process.env.SITE_URL;
const description =
  "Handpicked events by city: jazz, theater, classical music, festivals and more, " +
  "with dates, programs, prices and ticket status.";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: SITE_NAME,
  description,
  alternates: { types: { "text/calendar": "/calendar.ics" } },
  openGraph: {
    title: SITE_NAME,
    description,
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    url: "/",
  },
  twitter: { card: "summary", title: SITE_NAME, description },
};

export const viewport: Viewport = {
  themeColor: "#171717",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
