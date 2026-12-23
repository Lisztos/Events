import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.SITE_URL;
const description =
  "Conciertos de música clásica en la Ciudad de México y Cuernavaca, con el piano primero: fechas, programas, precios y estado de la venta de boletos.";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "Cartelera Clásica",
  description,
  alternates: { types: { "text/calendar": "/calendar.ics" } },
  openGraph: {
    title: "Cartelera Clásica",
    description,
    type: "website",
    locale: "es_MX",
    siteName: "Cartelera Clásica",
    url: "/",
  },
  twitter: { card: "summary", title: "Cartelera Clásica", description },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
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
          href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
