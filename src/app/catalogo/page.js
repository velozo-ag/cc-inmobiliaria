import Image from "next/image";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CatalogClient from "@/components/catalog/CatalogClient";
import { SITE_CONFIG } from "@/data/properties";
import { fetchPublicProperties } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata = {
  title: SITE_CONFIG.catalogTitle,
  description: SITE_CONFIG.catalogSubtitle,
};

export default async function CatalogPage({ searchParams }) {
  const [resolvedSearch, properties] = await Promise.all([
    searchParams,
    fetchPublicProperties(),
  ]);
  const initialFilters = {
    operacion: resolvedSearch?.operacion || "Todas",
    categoria: resolvedSearch?.categoria || "Todas",
    zona: resolvedSearch?.zona || "Todas",
    tipo: resolvedSearch?.tipo || "Todas",
    cochera: resolvedSearch?.cochera === "1",
    max: resolvedSearch?.max === "100000",
    vista: resolvedSearch?.vista === "mapa" ? "mapa" : "lista",
  };

  const catalogKey = [
    initialFilters.operacion,
    initialFilters.categoria,
    initialFilters.zona,
    initialFilters.tipo,
    initialFilters.cochera ? "1" : "0",
    initialFilters.max ? "1" : "0",
    initialFilters.vista,
  ].join("|");

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F4F1EA] text-[#121312]">
      <Navbar />

      <section className="relative overflow-hidden bg-[#1D1E1C] text-white border-b border-[#D5D0C5] pt-32 sm:pt-36 md:pt-36 pb-12 md:pb-16 px-4">
        <Image
          src={SITE_CONFIG.catalogBannerImage}
          alt={SITE_CONFIG.catalogTitle}
          fill
          priority
          quality={85}
          className="object-cover scale-105"
          sizes="100vw"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 backdrop-blur-[4px] bg-gradient-to-r from-[#121312]/90 via-[#121312]/74 to-[#121312]/55"
        />

        <div className="relative z-10 max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-2 text-xs text-white/75">
              <Link href="/" className="hover:text-white hover:underline">
                Inicio
              </Link>
              <span>/</span>
              <span className="text-white">{SITE_CONFIG.unitPlural}</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-serif font-medium tracking-tight leading-[1.08] [text-shadow:0_2px_18px_rgba(0,0,0,0.4)]">
              {SITE_CONFIG.catalogTitle}
            </h1>
            <p className="text-sm md:text-base text-white/85 max-w-2xl leading-relaxed">
              {SITE_CONFIG.catalogSubtitle}
            </p>
          </div>

          <div className="shrink-0 bg-[#121312]/45 backdrop-blur-md border border-white/20 px-5 py-3.5 text-xs space-y-1">
            <span className="block text-white/75">Disponibles</span>
            <span className="block text-base font-semibold text-white tabular-nums">
              {properties.length} {SITE_CONFIG.unitPlural.toLowerCase()}
            </span>
          </div>
        </div>
      </section>

      <CatalogClient key={catalogKey} properties={properties} initialFilters={initialFilters} />

      <Footer />
    </div>
  );
}
