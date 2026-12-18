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
  let origin = "https://ccinmobiliaria.com.ar";
  let tenant = SITE_CONFIG;
  try {
    const [resolvedOrigin, resolvedTenant] = await Promise.all([
      getCanonicalOrigin(),
      fetchPublicTenant(),
    ]);
    if (resolvedOrigin) origin = resolvedOrigin;
    if (resolvedTenant) tenant = resolvedTenant;
  } catch (err) {
    if (typeof err?.digest === "string" && err.digest.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
  }

  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const defaultTitle = `Inmobiliaria en Corrientes Capital | ${brandName}`;
  const defaultDescription =
    "Compra, venta, alquiler y tasaciones MP 20 en Corrientes Capital. Casas, departamentos, lotes y quintas con atención directa en Don Bosco 1180.";
  const ogImage = resolveAbsoluteUrl(origin, "/images/og/og_home_v2.jpg");

  let metadataBase;
  try {
    metadataBase = new URL(origin);
  } catch {
    metadataBase = new URL("https://ccinmobiliaria.com.ar");
  }

  return {
    metadataBase,
    applicationName: brandName,
    title: {
      template: `%s | ${brandName}`,
      default: defaultTitle,
    },
    description: defaultDescription,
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
    authors: [{ name: brandName }],
    creator: brandName,
    publisher: brandName,
    icons: {
      icon: [
        { url: "/cc-192.png", type: "image/png", sizes: "192x192" },
        { url: "/cc-32.png", type: "image/png", sizes: "32x32" },
        { url: "/cc-16.png", type: "image/png", sizes: "16x16" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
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
      siteName: brandName,
      title: defaultTitle,
      description: defaultDescription,
      url: `${origin}/`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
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
        <style>{`
          #cc-intro { display: none; }
          html[data-cc-intro] #cc-intro {
            display: grid;
            place-items: center;
            position: fixed;
            inset: 0;
            z-index: 1000;
            background: #F4F1EA;
            overflow: hidden;
            touch-action: none;
          }
          @media (prefers-color-scheme: dark) {
            html[data-cc-intro] #cc-intro { background: #121312; }
          }
        `}</style>
        <script dangerouslySetInnerHTML={{ __html: `
          (() => {
            if (location.pathname.startsWith('/admin') || location.pathname === '/login') return;
            try {
              if (location.pathname !== '/' && sessionStorage.getItem('cc.intro')) return;
              sessionStorage.setItem('cc.intro', '1');
            } catch {}
            document.documentElement.setAttribute('data-cc-intro', '');
            setTimeout(() => document.documentElement.removeAttribute('data-cc-intro'), 8000);
          })();
        ` }} />
        <NavigationProgress />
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
