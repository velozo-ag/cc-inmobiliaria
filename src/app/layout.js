import { Suspense } from "react";
import localFont from "next/font/local";
import Script from "next/script";
import "lenis/dist/lenis.css";
import "./globals.css";
import ChunkErrorRecovery from "@/components/ui/ChunkErrorRecovery";
import NavigationProgress from "@/components/ui/NavigationProgress";
import SmoothScroll from "@/components/ui/SmoothScroll";
import { SITE_CONFIG } from "@/data/properties";
import { fetchPublicTenant } from "@/lib/api";
import { getCanonicalOrigin, resolveAbsoluteUrl } from "@/lib/seo";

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

export async function generateMetadata() {
  const [origin, tenant] = await Promise.all([getCanonicalOrigin(), fetchPublicTenant()]);
  const defaultTitle = `${tenant.brandName} | ${SITE_CONFIG.brandTagline}`;
  const ogImage = resolveAbsoluteUrl(origin, SITE_CONFIG.logoSocialUrl);

  return {
    metadataBase: new URL(origin),
    applicationName: tenant.brandName,
    title: {
      template: `%s | ${tenant.brandName}`,
      default: defaultTitle,
    },
    description: SITE_CONFIG.hero.subtitle,
    keywords: [
      "inmobiliaria corrientes",
      "ccinmobiliaria",
      "cc inmobiliaria",
      "corredora inmobiliaria mp 20",
      "propiedades en corrientes capital",
      "departamentos en venta corrientes",
      "casas en venta corrientes",
      "alquileres en corrientes capital",
      "tasaciones corrientes",
    ],
    authors: [{ name: tenant.brandName }],
    creator: tenant.brandName,
    publisher: tenant.brandName,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      siteName: tenant.brandName,
      title: defaultTitle,
      description: SITE_CONFIG.hero.subtitle,
      url: origin,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1024,
          height: 1024,
          alt: tenant.brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: SITE_CONFIG.hero.subtitle,
      images: [ogImage],
    },
  };
}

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
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <ChunkErrorRecovery />
        <SmoothScroll />
        {children}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "e439d72b368c47c3ab7967bde0884312"}'
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
