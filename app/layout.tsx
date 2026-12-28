import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.SITE_URL;
const description =
  "Conciertos de música clásica por ciudad, con el piano primero: " +
  "fechas, programas, precios y estado de la venta de boletos.";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "Events",
  description,
  alternates: { types: { "text/calendar": "/calendar.ics" } },
  openGraph: {
    title: "Events",
    description,
    type: "website",
    locale: "es_MX",
    siteName: "Events",
    url: "/",
  },
  twitter: { card: "summary", title: "Events", description },
};

export const viewport: Viewport = {
  themeColor: "#171717",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
