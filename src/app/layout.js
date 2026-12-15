import localFont from "next/font/local";
import Script from "next/script";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "@/components/ui/SmoothScroll";
import { SITE_CONFIG } from "@/data/properties";

const jakarta = localFont({
  src: "./fonts/PlusJakartaSans-Variable.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  style: "normal",
  display: "swap",
});

const newsreader = localFont({
  src: "./fonts/Newsreader-Variable.woff2",
  variable: "--font-newsreader",
  weight: "200 800",
  style: "normal",
  display: "swap",
});

export const metadata = {
  title: {
    template: `%s | ${SITE_CONFIG.brandName}`,
    default: `${SITE_CONFIG.brandName} | ${SITE_CONFIG.brandTagline}`,
  },
  description: SITE_CONFIG.hero.subtitle,
  openGraph: {
    title: `${SITE_CONFIG.brandName} | ${SITE_CONFIG.brandTagline}`,
    description: SITE_CONFIG.hero.subtitle,
    locale: "es_AR",
    type: "website",
    images: [
      {
        url: SITE_CONFIG.logoSocialUrl,
        width: 1024,
        height: 1024,
        alt: SITE_CONFIG.brandName,
      },
    ],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${newsreader.variable}`}
      suppressHydrationWarning
    >
      <body
        suppressHydrationWarning
        className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312] antialiased selection:bg-[#A80038]/15"
      >
        <a
          href="#contenido-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#121312] focus:text-white focus:text-xs focus:font-semibold"
        >
          Saltar al contenido principal
        </a>
        <div className="paper-grain" aria-hidden="true" />
        <SmoothScroll />
        {children}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          type="module"
          data-cf-beacon='{"token": "e439d72b368c47c3ab7967bde0884312"}'
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
