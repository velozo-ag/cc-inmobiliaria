import ValuationLanding from "@/components/valuation/ValuationLanding";
import { SITE_CONFIG } from "@/data/properties";
import { fetchPublicTenant } from "@/lib/api";
import { getCanonicalOrigin, resolveAbsoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [origin, tenant] = await Promise.all([getCanonicalOrigin(), fetchPublicTenant()]);
  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const title = "Tasaciones de Propiedades MP 20 en Corrientes Capital";
  const description =
    "Tasación profesional en 24 horas en Corrientes Capital basada en valores reales de mercado, auditoría documental y estrategia de comercialización.";
  const ogImage = resolveAbsoluteUrl(origin, "/images/og/og_home_v2.jpg");

  return {
    title,
    description,
    alternates: {
      canonical: "/tasacion",
    },
    openGraph: {
      siteName: brandName,
      title: `${title} | ${brandName}`,
      description,
      url: `${origin}/tasacion`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${brandName}`,
      description,
      images: [ogImage],
    },
  };
}

export default function TasacionPage() {
  return <ValuationLanding />;
}
