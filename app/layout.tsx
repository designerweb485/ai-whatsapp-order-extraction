import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://YOUR-DEMO-DOMAIN.vercel.app")
).replace(/\/$/, "");

const ogTitle = "AI WhatsApp Order Extraction Demo";
const ogDescription =
  "AI prepares. Human confirms. System records. WhatsApp orders become clean dashboard data with human approval.";
const ogImage = `${siteUrl}/og-image.png`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${ogTitle} | Muhammad Qasim Afzal`,
  description: ogDescription,
  applicationName: ogTitle,
  authors: [{ name: "Muhammad Qasim Afzal", url: "https://qasim-afzal-portfolio.vercel.app/" }],
  openGraph: {
    title: ogTitle,
    description: ogDescription,
    type: "website",
    url: `${siteUrl}/`,
    siteName: ogTitle,
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: ogTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: ogTitle,
    description: ogDescription,
    images: [ogImage],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050b1a",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
