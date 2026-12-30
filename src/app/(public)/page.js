import ContactCallbackForm from "@/components/home/ContactCallbackForm";
import Image from "next/image";
import Link from "next/link";
import {
  PiArrowUpRight,
  PiBuildingsLight,
  PiHandshakeLight,
  PiMapPinLight,
  PiPhoneLight,
  PiScalesLight,
  PiShieldCheckLight,
  PiWhatsappLogoLight,
} from "react-icons/pi";
import HeroVideo from "@/components/home/HeroVideo";
import HomeShowcase from "@/components/home/HomeShowcase";
import Reveal from "@/components/ui/Reveal";
import LocationMap3D from "@/components/property/LocationMap3D";
import { NEIGHBORHOODS, SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";
import { fetchPublicProperties, fetchPublicTenant } from "@/lib/api";
import {
  buildOrganizationAndSiteGraph,
  getCanonicalOrigin,
  getHomeTitle,
  resolveAbsoluteUrl,
  safeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [origin, tenant] = await Promise.all([getCanonicalOrigin(), fetchPublicTenant()]);
  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const title = getHomeTitle(brandName);
  const description = SITE_CONFIG.hero.subtitle;
  const ogImageUrl = resolveAbsoluteUrl(origin, "/images/og/og_home_v2.jpg");

  return {
    title: {
      absolute: title,
    },
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      siteName: brandName,
      title,
      description,
      url: `${origin}/`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

const HIGHLIGHT_ICONS = {
  buildings: PiBuildingsLight,
  shield: PiShieldCheckLight,
  scales: PiScalesLight,
  handshake: PiHandshakeLight,
};

export default async function HomePage() {
  const { hero, highlightsSection, ctaBanner } = SITE_CONFIG;
  const [origin, tenant, properties] = await Promise.all([
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);
  const homeGraph = buildOrganizationAndSiteGraph(origin, tenant, properties);

  const whatsappDirectUrl = buildWhatsAppUrl(
    `Hola ${SITE_CONFIG.brandName}, me contacto desde su web para consultar por propiedades disponibles.`
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(homeGraph) }}
      />

      <main id="contenido-principal" className="flex-1 overflow-x-clip">
        <section className="relative w-full min-h-[100dvh] flex flex-col justify-center overflow-hidden bg-[#1D1E1C] text-white pt-36 sm:pt-40 md:pt-32 pb-12 md:pb-16">
          <HeroVideo
            poster={hero.image}
            desktopSrc={hero.videoDesktopUrl}
            mobileSrc={hero.videoMobileUrl}
            alt={hero.featuredCaption}
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#121312]/90 via-[#121312]/60 to-[#121312]/40"
          />

          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 space-y-6 sm:space-y-8">
            <div className="max-w-4xl space-y-3.5">
              <p className="inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white/80">
                <span aria-hidden="true" className="w-5 h-0.5 bg-[var(--brand-accent)] shrink-0" />
                <span>{tenant.brandName} · {hero.eyebrow}</span>
              </p>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-sans font-bold tracking-tight leading-[1.06] text-white text-balance [text-shadow:0_2px_20px_rgba(0,0,0,0.45)]">
                {hero.titleMain}
              </h1>

              <div className="space-y-1 text-sm sm:text-base md:text-lg text-white/85 max-w-[64ch] leading-snug [text-shadow:0_1px_12px_rgba(0,0,0,0.45)]">
                <p>{hero.subtitle}</p>
                <p>{hero.description}</p>
              </div>
            </div>

            <form
              action="/catalogo"
              method="GET"
              className="bg-[#D5D0C5] text-[#121312] border border-[#D5D0C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-px"
            >
              <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
                <label
                  htmlFor="hero-operacion"
                  className="block text-[11px] font-medium text-[#5A5852] mb-1"
                >
                  {hero.searchLabels.operationLabel}
                </label>
                <select
                  id="hero-operacion"
                  name="operacion"
                  className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
                >
                  {hero.searchLabels.operationOptions.map((opt) => (
                    <option key={opt} value={opt === "Todas" ? "" : opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 p-3.5 lg:p-4 bg-[#F4F1EA]">
                <label
                  htmlFor="hero-categoria"
                  className="block text-[11px] font-medium text-[#5A5852] mb-1"
                >
                  {hero.searchLabels.field1Label}
                </label>
                <select
                  id="hero-categoria"
                  name="categoria"
                  className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
                >
                  {hero.searchLabels.field1Options.map((opt) => (
                    <option key={opt} value={opt === "Todas" ? "" : opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 p-3.5 lg:p-4 bg-[#F4F1EA]">
                <label htmlFor="hero-zona" className="block text-[11px] font-medium text-[#5A5852] mb-1">
                  {hero.searchLabels.field2Label}
                </label>
                <select
                  id="hero-zona"
                  name="zona"
                  className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
                >
                  {hero.searchLabels.field2Options.map((opt) => (
                    <option key={opt} value={opt === "Todas" ? "" : opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
                <label htmlFor="hero-tipo" className="block text-[11px] font-medium text-[#5A5852] mb-1">
                  {hero.searchLabels.field3Label}
                </label>
                <select
                  id="hero-tipo"
                  name="tipo"
                  className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
                >
                  {hero.searchLabels.field3Options.map((opt) => (
                    <option key={opt} value={opt === "Todas" ? "" : opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-2 flex bg-[var(--brand-accent)]">
                <button
                  type="submit"
                  className="w-full px-5 py-4 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.99] text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <span>{hero.searchLabels.submitLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/tasacion"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/35 bg-[#121312]/50 hover:bg-white hover:text-[#121312] text-white text-xs font-medium transition-colors"
              >
                <span>¿Querés vender o alquilar? Pedí una tasación</span>
                <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
              <Link
                href="/mapa"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-white/25 bg-[#121312]/35 hover:border-white/60 text-white/90 hover:text-white text-xs font-medium transition-colors"
              >
                <PiMapPinLight className="w-3.5 h-3.5 shrink-0" />
                <span>Ver en el mapa</span>
              </Link>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-2 py-2.5 text-xs font-medium text-white/85 hover:text-white transition-colors"
              >
                <PiWhatsappLogoLight className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">WhatsApp {SITE_CONFIG.phoneDisplay}</span>
              </a>
              <a
                href={SITE_CONFIG.phones[1].href}
                className="inline-flex items-center gap-2 px-2 py-2.5 text-xs font-medium text-white/85 hover:text-white tabular-nums"
              >
                <PiPhoneLight className="w-4 h-4 shrink-0" />
                {SITE_CONFIG.secondaryPhoneDisplay}
              </a>
            </div>
          </div>
        </section>

        <HomeShowcase properties={properties} />

        <section
          id="barrios"
          className="max-w-7xl mx-auto px-4 py-16 sm:py-24 lg:py-28 border-t border-[#D5D0C5]"
        >
          <Reveal className="space-y-3 max-w-2xl pb-8 sm:pb-10">
            <h2 className="text-3xl md:text-4xl font-sans font-medium tracking-tight leading-tight text-balance">
              Ubicación de propiedades en Corrientes Capital
            </h2>
            <p className="text-sm md:text-base text-[#5A5852] leading-relaxed">
              Filtrá por barrio sobre el mapa para comparar ubicaciones y valores.
            </p>
          </Reveal>

          <Reveal delay={60} className="mb-8 sm:mb-10">
            <LocationMap3D key="home-map" properties={properties} />
            <Link href="/mapa" className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-[var(--brand-accent)] hover:underline">
              Explorar el mapa a pantalla completa <PiArrowUpRight />
            </Link>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#D5D0C5] border border-[#D5D0C5]">
            {NEIGHBORHOODS.map((hood, idx) => {
              const unitCount = properties.filter((p) => p.neighborhood === hood.name).length;
              return (
                <Reveal key={hood.name} delay={idx * 45} className="bg-[#F4F1EA]">
                  <Link
                    href={`/catalogo?zona=${encodeURIComponent(hood.zoneFilter)}`}
                    className="h-full p-5 sm:p-6 flex flex-col justify-between gap-4 group hover:bg-[#ECE8DF] transition-colors duration-200"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5852] tabular-nums">
                        <span>{hood.priceRange}</span>
                        <span>
                          {unitCount} {unitCount === 1 ? "unidad" : "unidades"}
                        </span>
                      </div>
                      <h3 className="text-xl font-sans font-medium text-[#121312] group-hover:text-[var(--brand-accent)] transition-colors">
                        {hood.name}
                      </h3>
                      <p className="text-xs text-[#5A5852] leading-relaxed">{hood.character}</p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
                      <span>Ver zona</span>
                      <PiArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section
          id="tasaciones"
          className="bg-[#ECE8DF] border-t border-[#D5D0C5] py-16 sm:py-24 lg:py-32 px-4"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <Reveal className="lg:col-span-5 space-y-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
                {highlightsSection.eyebrow}
              </p>
              <h2 className="text-3xl md:text-4xl font-sans font-medium tracking-tight leading-tight text-balance">
                {highlightsSection.title}
              </h2>
              <p className="text-sm sm:text-base text-[#5A5852] leading-relaxed max-w-[44ch]">
                {highlightsSection.subtitle}
              </p>
              <div className="pt-2">
                <Link
                  href="/tasacion"
                  className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-5 sm:px-6 py-3.5 rounded-none bg-[#121312] hover:bg-[var(--brand-accent)] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider text-center transition-all duration-200"
                >
                  <span>{highlightsSection.valuationCtaLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </Reveal>

            <div className="lg:col-span-7 divide-y divide-[#D5D0C5] border-y border-[#D5D0C5]">
              {highlightsSection.items.map((item, idx) => {
                const IconComponent = HIGHLIGHT_ICONS[item.iconKey] || PiBuildingsLight;
                return (
                  <Reveal key={item.title} delay={idx * 55}>
                    <div className="py-6 sm:py-7 flex items-start gap-4 sm:gap-5">
                      <IconComponent className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 mt-0.5 text-[var(--brand-accent)]" />
                      <div className="space-y-1.5 min-w-0">
                        <h3 className="text-base sm:text-lg font-semibold tracking-tight text-[#121312]">
                          {item.title}
                        </h3>
                        <p className="text-sm text-[#5A5852] leading-relaxed max-w-[54ch]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="contacto"
          className="relative overflow-hidden bg-[#1D1E1C] text-white py-20 sm:py-24 lg:py-28 px-4"
        >
          <Image
            src={ctaBanner.image}
            alt={ctaBanner.title}
            fill
            quality={80}
            className="object-cover scale-105"
            sizes="100vw"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#121312]/92 via-[#121312]/80 to-[#121312]/65"
          />

          <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <Reveal className="lg:col-span-6 space-y-6">
              <p className="inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white/80">
                <span aria-hidden="true" className="w-5 h-0.5 bg-[var(--brand-accent)] shrink-0" />
                <span>{ctaBanner.badge}</span>
              </p>

              <h2 className="text-3xl md:text-5xl font-sans font-medium tracking-tight leading-[1.08] text-balance [text-shadow:0_2px_18px_rgba(0,0,0,0.4)]">
                {ctaBanner.title}
              </h2>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-[46ch]">
                {ctaBanner.description}
              </p>

              <div className="pt-1">
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-6 py-4 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider text-center transition-all duration-200"
                >
                  <PiWhatsappLogoLight className="w-5 h-5 shrink-0" />
                  <span>{ctaBanner.buttonLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </a>
              </div>
            </Reveal>

            <Reveal
              delay={60}
              className="lg:col-span-6 bg-[#121312]/80 border border-white/15 p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-5 border-b border-white/15 text-xs text-white/80">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <PiMapPinLight className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
                    Oficina comercial
                  </span>
                  <p>{SITE_CONFIG.addressDisplay}</p>
                </div>

                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <PiPhoneLight className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
                    Teléfonos directos
                  </span>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                    <a href={SITE_CONFIG.phones[0].href} className="text-white hover:underline">
                      {SITE_CONFIG.phones[0].display}
                    </a>
                    <span className="text-white/50">·</span>
                    <a href={SITE_CONFIG.phones[1].href} className="text-white hover:underline">
                      {SITE_CONFIG.phones[1].display}
                    </a>
                  </p>
                </div>
              </div>

              <ContactCallbackForm source="portada" dark />
            </Reveal>
          </div>
        </section>
      </main>
    </>
  );
}
