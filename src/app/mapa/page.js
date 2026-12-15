import Link from "next/link";
import { PiArrowUpRight } from "react-icons/pi";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import LocationMap3D from "@/components/property/LocationMap3D";
import { NEIGHBORHOODS, SITE_CONFIG } from "@/data/properties";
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
  const ogImage = resolveAbsoluteUrl(origin, SITE_CONFIG.catalogBannerImage);
  const title = "Mapa de Propiedades en Corrientes Capital";
  const description =
    "Explorá propiedades en venta y alquiler en Corrientes Capital por barrio sobre el mapa callejero, valores en USD y cercanía a nuestra oficina en Don Bosco 1180.";

  return {
    title,
    description,
    alternates: {
      canonical: "/mapa",
    },
    openGraph: {
      title: `${title} | ${tenant.brandName}`,
      description,
      url: `${origin}/mapa`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1600,
          height: 1000,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${tenant.brandName}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function MapaPage() {
  const [origin, tenant, properties] = await Promise.all([
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);
  const mapGraph = buildCatalogGraph(origin, properties, tenant);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(mapGraph) }}
      />
      <Navbar />

      <main id="contenido-principal" className="flex-1 max-w-7xl w-full mx-auto px-4 pt-8 pb-20 sm:pb-24 space-y-8 sm:space-y-10">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#D5D0C5]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-[#5A5852]">
              <Link href="/" className="hover:text-[#121312] hover:underline">
                Inicio
              </Link>
              <span>/</span>
              <span className="text-[#121312]">Mapa</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif font-medium tracking-tight leading-tight text-balance">
              Ubicación de propiedades en Corrientes Capital
            </h1>
            <p className="text-sm md:text-base text-[#5A5852] leading-relaxed">
              Filtrá por barrio sobre el mapa callejero para comparar ubicaciones, valores y cercanía a nuestra oficina en Don Bosco 1180.
            </p>
          </div>

          <Link
            href="/catalogo"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-semibold uppercase tracking-wider text-[#121312] transition-colors shrink-0"
          >
            <span>Ver catálogo ({properties.length})</span>
            <PiArrowUpRight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
          </Link>
        </header>

        <LocationMap3D key="dedicated-map" properties={properties} tall interactiveZoom />

        <section aria-label="Barrios frecuentes" className="pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#D5D0C5] border border-[#D5D0C5]">
            {NEIGHBORHOODS.map((hood) => {
              const unitCount = properties.filter((p) => p.neighborhood === hood.name).length;
              return (
                <Link
                  key={hood.name}
                  href={`/catalogo?zona=${encodeURIComponent(hood.zoneFilter)}`}
                  className="bg-[#F4F1EA] h-full p-5 sm:p-6 flex flex-col justify-between gap-4 group hover:bg-[#ECE8DF] transition-colors duration-200"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5852] tabular-nums">
                      <span>{hood.priceRange}</span>
                      <span>
                        {unitCount} {unitCount === 1 ? "unidad" : "unidades"}
                      </span>
                    </div>
                    <h2 className="text-xl font-serif font-medium text-[#121312] group-hover:text-[var(--brand-accent)] transition-colors">
                      {hood.name}
                    </h2>
                    <p className="text-xs text-[#5A5852] leading-relaxed">{hood.character}</p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
                    <span>Ver zona</span>
                    <PiArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
