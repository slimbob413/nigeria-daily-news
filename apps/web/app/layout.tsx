import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { TRPCProvider } from "../lib/trpc/provider";

const baseUrl = process.env.APP_BASE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  title: {
    default: "Nigeria Daily — Nigerian News, Simplified",
    template: "%s | Nigeria Daily",
  },
  description:
    "Nigerian news rewritten for clarity. AI-powered, fact-grounded stories about politics, business, technology, sports, and entertainment.",
  metadataBase: new URL(baseUrl),
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: baseUrl,
    siteName: "Nigeria Daily Newsroom",
    title: "Nigeria Daily — Nigerian News, Simplified",
    description:
      "Nigerian news rewritten for clarity. AI-powered, fact-grounded stories.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nigeria Daily — Nigerian News, Simplified",
    description:
      "Nigerian news rewritten for clarity. AI-powered, fact-grounded stories.",
  },
  alternates: {
    canonical: baseUrl,
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  verification: {
    other: {
      "msvalidate.01": "",
    },
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Nigeria Daily",
  url: baseUrl,
  description: "Nigerian news rewritten for clarity. AI-powered, fact-grounded stories.",
  inLanguage: "en",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${baseUrl}/?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "NewsMediaOrganization",
  name: "Nigeria Daily Newsroom",
  url: baseUrl,
  sameAs: [],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:ital,wght@0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <TRPCProvider>
          <Header />
          {children}
          <Footer />
        </TRPCProvider>
      </body>
    </html>
  );
}
