import FullScreenMapExplorer from "@/components/map/FullScreenMapExplorer";
import { SITE_CONFIG } from "@/data/properties";
import { fetchPublicProperties, fetchPublicTenant } from "@/lib/api";
import {
  buildCatalogGraph,
  getCanonicalOrigin,
  resolveAbsoluteUrl,
  safeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [origin, tenant] = await Promise.all([getCanonicalOrigin(), fetchPublicTenant()]);
  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const ogImage = resolveAbsoluteUrl(origin, SITE_CONFIG.catalogBannerImage);
  const title = "Mapa de Propiedades en Corrientes Capital";
  const description =
    "Explorá propiedades en venta y alquiler en Corrientes Capital sobre el mapa callejero a pantalla completa, con listado lateral y ficha resumida al instante.";

  return {
    title,
    description,
    alternates: {
      canonical: "/mapa",
    },
    openGraph: {
      siteName: brandName,
      title: `${title} | ${brandName}`,
      description,
      url: `${origin}/mapa`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1600,
          height: 1000,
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

export default async function MapaPage({ searchParams }) {
  const [resolvedSearch, origin, tenant, properties] = await Promise.all([
    searchParams,
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);
  const mapGraph = buildCatalogGraph(origin, properties, tenant);
  const initialSelectedSlug =
    typeof resolvedSearch?.propiedad === "string" ? resolvedSearch.propiedad : "";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(mapGraph) }}
      />

      <FullScreenMapExplorer
        key="fullscreen-map-explorer"
        properties={properties}
        initialSelectedSlug={initialSelectedSlug}
      />
    </>
  );
}
