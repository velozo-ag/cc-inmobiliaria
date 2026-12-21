import styles from "./Logos.module.css";
import ContactCallbackForm from "@/components/home/ContactCallbackForm";
import Image from "next/image";
import Link from "next/link";
import {
  PiArrowUpRight,
  PiBuildingsLight,
  PiClockLight,
  PiCompassLight,
  PiHandshakeLight,
  PiMapPinLight,
  PiMapTrifoldLight,
  PiPhoneLight,
  PiScalesLight,
  PiShieldCheckLight,
  PiStarFill,
  PiWhatsappLogoLight,
} from "react-icons/pi";
import Reveal from "@/components/ui/Reveal";
import { NEIGHBORHOODS, SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";
import { fetchPublicProperties, fetchPublicTenant } from "@/lib/api";
import {
  buildAboutGraph,
  filterPublishedProperties,
  getCanonicalOrigin,
  resolveAbsoluteUrl,
  safeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

const HIGHLIGHT_ICONS = {
  buildings: PiBuildingsLight,
  shield: PiShieldCheckLight,
  scales: PiScalesLight,
  handshake: PiHandshakeLight,
};

export async function generateMetadata() {
  const [origin, tenant] = await Promise.all([getCanonicalOrigin(), fetchPublicTenant()]);
  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const title = "Nosotros · Corredora Inmobiliaria MP 20";
  const description = brandName === SITE_CONFIG.brandName ? SITE_CONFIG.about.introduction : SITE_CONFIG.hero.subtitle;
  const ogImage = resolveAbsoluteUrl(origin, "/images/og/og_home_v2.jpg");

  return {
    title,
    description,
    alternates: {
      canonical: "/about",
    },
    openGraph: {
      siteName: brandName,
      title: `${title} | ${brandName}`,
      description,
      url: `${origin}/about`,
      locale: "es_AR",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: `${brandName} en Corrientes Capital`,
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

export default async function AboutPage() {
  const [origin, tenant, rawProperties] = await Promise.all([
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);

  const properties = filterPublishedProperties(rawProperties);
  const aboutGraph = buildAboutGraph(origin, tenant, properties);
  const brandName = tenant.brandName || SITE_CONFIG.brandName;
  const addressDisplay = tenant.addressDisplay || SITE_CONFIG.addressDisplay;
  const isDefaultBrand = brandName === SITE_CONFIG.brandName;
  const reviewsLabel =
    SITE_CONFIG.googleReviewsCount === "1" ? "1 reseña" : `${SITE_CONFIG.googleReviewsCount} reseñas`;

  const saleCount = properties.filter((p) => p.forSale !== false).length;
  const rentCount = properties.filter((p) => p.forRent).length;
  const categories = SITE_CONFIG.hero.searchLabels.field1Options.filter((opt) => opt !== "Todas");

  const officeGoogleMapsUrl = isDefaultBrand ? "https://maps.app.goo.gl/zXp5H6isDF6VxoJ87" : `https://www.google.com/maps/search/?api=1&query=${SITE_CONFIG.officeCoords.lat},${SITE_CONFIG.officeCoords.lng}`;
  const whatsappUrl = buildWhatsAppUrl(
    `Hola ${brandName}, me contacto desde su web para realizar una consulta.`
  );

  const serviceCards = [
    {
      title: "Compra y Venta",
      description:
        "Casas, departamentos, lotes, quintas y terrenos en Corrientes Capital. Te acompañamos desde la primera consulta hasta la firma.",
      href: "/catalogo?operacion=Venta",
      cta: "Ver propiedades en venta",
    },
    {
      title: "Alquiler",
      description:
        "Propiedades disponibles para alquiler y operaciones de venta y alquiler en Corrientes Capital, con asesoramiento profesional en cada etapa.",
      href: "/catalogo?operacion=Alquiler",
      cta: "Ver propiedades en alquiler",
    },
    {
      title: "Tasaciones MP 20",
      description:
        "Valuaciones serias y acordes al mercado, fundamentadas en comparables reales de cierre en Corrientes Capital, sin sobreprecios.",
      href: "/tasacion",
      cta: SITE_CONFIG.highlightsSection.valuationCtaLabel,
    },
    {
      title: "Mapa de propiedades",
      description:
        "Mapa para comparar propiedades disponibles, ubicaciones y valores.",
      href: "/mapa",
      cta: "Abrir mapa de propiedades",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(aboutGraph) }}
      />

      <main id="contenido-principal" className="flex-1">
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 sm:pt-9">
          <div className="flex items-center gap-2 text-xs text-[#5A5852]">
                <Link href="/" className="hover:text-[#121312] hover:underline">
                  Inicio
                </Link>
                <span>/</span>
                <span className="text-[#121312]">Nosotros</span>
              </div>
          <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 xl:gap-16 pt-6 sm:pt-9 pb-10 sm:pb-14">
            <div className="space-y-6 lg:space-y-8">
              <h1 className="text-[clamp(2.1rem,4.1vw,3.65rem)] font-semibold tracking-[-0.045em] leading-[1.08] text-balance">
                {isDefaultBrand ? SITE_CONFIG.about.experience : brandName}
              </h1>
              <p className="text-base sm:text-lg text-[#5A5852] leading-relaxed max-w-[48ch]">
                {isDefaultBrand ? "Equipo especializado en compra, venta y alquiler de propiedades en Corrientes Capital. Confianza, compromiso y atención personalizada." : SITE_CONFIG.hero.subtitle}
              </p>
              <div className="flex items-center gap-4 sm:gap-5">
                {isDefaultBrand && (
                  <div className="relative size-24 sm:size-32 shrink-0 rounded-full overflow-hidden border border-[#D5D0C5]">
                    <Image src="/images/nosotros/duenos.jpg" alt="" fill sizes="(min-width: 640px) 128px, 96px" className="object-cover object-top blur-sm scale-110" />
                    <Image src="/images/nosotros/duenos.jpg" alt="Los dueños de CC Inmobiliaria" fill sizes="(min-width: 640px) 128px, 96px" className="object-cover object-top origin-top scale-[0.92]" />
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5A5852]">Matrícula habilitante</p>
                  <p className="text-sm sm:text-base font-semibold">{isDefaultBrand ? "Corredora Inmobiliaria MP 20" : brandName}</p>
                  <div className="flex flex-wrap gap-x-5 text-xs font-semibold tabular-nums">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 py-2 hover:text-[var(--brand-accent)] transition-colors"
                    >
                      <PiWhatsappLogoLight aria-hidden="true" className="size-4 text-[var(--brand-accent)] shrink-0" />
                      WhatsApp {isDefaultBrand ? SITE_CONFIG.phoneDisplay : tenant.phoneDisplay}
                    </a>
                    {isDefaultBrand && (
                      <a
                        href={SITE_CONFIG.phones[1].href}
                        className="inline-flex items-center gap-2 py-2 hover:text-[var(--brand-accent)] transition-colors"
                      >
                        <PiPhoneLight aria-hidden="true" className="size-4 text-[var(--brand-accent)] shrink-0" />
                        Teléfono {SITE_CONFIG.phones[1].display}
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid gap-3 min-[460px]:flex min-[460px]:flex-wrap">
                <Link
                  href="/catalogo"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <span>{SITE_CONFIG.secondaryCtaLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>

                <Link
                  href="/tasacion"
                  className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-none border border-[#121312] bg-transparent hover:bg-[#121312] hover:text-white text-[#121312] text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <span>Solicitar tasación</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </div>
            <div className="relative aspect-[16/10] lg:aspect-auto lg:self-stretch lg:min-h-[27rem] overflow-hidden bg-[#ECE8DF]">
              <Image src="/images/hero/heroc.png" alt="Costanera de Corrientes y río Paraná al atardecer"
                fill priority unoptimized className="object-cover" />
            </div>
          </div>

          {isDefaultBrand && (
            <div className="grid items-center gap-7 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 xl:gap-16 border-t border-[#D5D0C5] py-8 lg:py-10">
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-[#5A5852] max-w-[60ch]">
                  Asociados a la{" "}
                    <a className="font-medium text-[#121312] hover:text-[var(--brand-accent)] hover:underline underline-offset-4" href={SITE_CONFIG.about.chamber} target="_blank" rel="noopener noreferrer">Cámara Inmobiliaria de la Provincia de Corrientes</a>{" y al "}
                    <a className="font-medium text-[#121312] hover:text-[var(--brand-accent)] hover:underline underline-offset-4" href={SITE_CONFIG.about.college} target="_blank" rel="noopener noreferrer">Colegio Público de Martilleros y Corredores de la Provincia de Corrientes</a>.
                </p>
                <a href={SITE_CONFIG.about.profile} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-accent)] hover:underline underline-offset-4">
                  CC Inmobiliaria en la CIC
                  <PiArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              </div>
              <div className={styles.rail}>
                <div className={styles.window}>
                  <div className={styles.track}>
                    {[0, 1].map((copy) => (
                      <div key={copy} className={styles.group} aria-hidden={copy === 1}>
                        <a className={styles.chamber} href={SITE_CONFIG.about.chamber} tabIndex={-1} target="_blank" rel="noopener noreferrer">
                          <Image src="/images/logo/logo-cic-color.svg" alt="Cámara Inmobiliaria de Corrientes" width={190} height={55} />
                        </a>
                        <a className={styles.college} href={SITE_CONFIG.about.college} tabIndex={-1} target="_blank" rel="noopener noreferrer">
                          <Image src="/images/logo/colegio-martilleros.png" alt="Colegio Público de Martilleros y Corredores" width={80} height={80} />
                        </a>
                        <span><Image src={SITE_CONFIG.logoUrl} alt={brandName} width={88} height={88} /></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        <section aria-label="Indicadores de propiedades y atención" className="border-y border-[#D5D0C5] bg-[#F4F1EA]">
          <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-y-7 px-5 sm:px-8 py-8 lg:py-10">
            <div className="pr-3 lg:pr-6 space-y-2 even:border-l even:pl-4 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-7 border-[#D5D0C5]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A5852]">
                Matrícula profesional
              </span>
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#121312] tabular-nums">
                {isDefaultBrand ? "MP 20" : brandName}
              </p>
              <p className="text-xs text-[#5A5852]">Corredora habilitada en {SITE_CONFIG.locationLabel}</p>
            </div>

            <div className="pr-3 lg:pr-6 space-y-2 even:border-l even:pl-4 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-7 border-[#D5D0C5]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A5852]">
                Propiedades publicadas
              </span>
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#121312] tabular-nums">
                {properties.length}
              </p>
              <p className="text-xs text-[#5A5852] tabular-nums">
                {saleCount} en venta · {rentCount} en alquiler
              </p>
            </div>

            <div className="pr-3 lg:pr-6 space-y-2 even:border-l even:pl-4 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-7 border-[#D5D0C5]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A5852]">
                Barrios destacados
              </span>
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#121312] tabular-nums">
                {NEIGHBORHOODS.length}
              </p>
              <p className="text-xs text-[#5A5852]">
                B° Libertad, B° La Cruz, B° San Martín y Av. 3 de Abril
              </p>
            </div>

            <div className="pr-3 lg:pr-6 space-y-2 even:border-l even:pl-4 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-7 border-[#D5D0C5]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5A5852]">
                Google Maps
              </span>
              <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#121312] tabular-nums flex items-center gap-2">
                <span>{SITE_CONFIG.googleRating}</span>
                <PiStarFill className="w-5 h-5 text-[var(--brand-gold-accent)] shrink-0" />
              </p>
              <p className="text-xs text-[#5A5852] tabular-nums">
                Calificación verificada ({reviewsLabel})
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#ECE8DF] border-b border-[#D5D0C5] py-14 sm:py-20 lg:py-24 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <Reveal className="lg:col-span-5 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
                COMERCIALIZACIÓN INMOBILIARIA
              </p>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-tight text-balance">
                ¿Buscás vender o alquilar tu propiedad?
              </h2>
              <p className="text-sm sm:text-base text-[#5A5852] leading-relaxed max-w-[44ch]">
                Llamanos, escribinos por WhatsApp o dejá tu número y te contactamos.
              </p>
              <ContactCallbackForm source="nosotros" />
              <div className="pt-2">
                <Link
                  href="/tasacion"
                  className="inline-flex items-center justify-center gap-2.5 w-full sm:w-auto px-5 sm:px-6 py-3.5 rounded-none bg-[#121312] hover:bg-[var(--brand-accent)] text-white text-xs font-semibold uppercase tracking-wider text-center transition-colors duration-200"
                >
                  <span>{SITE_CONFIG.highlightsSection.valuationCtaLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </Reveal>

            <div className="lg:col-span-7 divide-y divide-[#D5D0C5] border-y border-[#D5D0C5]">
              {SITE_CONFIG.highlightsSection.items.map((item, idx) => {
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

        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24 border-b border-[#D5D0C5] space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
                OPERACIONES
              </p>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-tight text-balance">
                {SITE_CONFIG.catalogTitle}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-[#5A5852] leading-relaxed">
              {SITE_CONFIG.catalogSubtitle}
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-x-14">
            {serviceCards.map((service, idx) => (
              <Reveal
                key={service.title}
                delay={idx * 45}
                className="border-t border-[#D5D0C5] py-7 sm:py-9 flex flex-col justify-between gap-5 relative group"
              >
                <div className="space-y-2.5">
                  <h3 className="text-2xl font-semibold tracking-tight text-[#121312] group-hover:text-[var(--brand-accent)]">{service.title}</h3>
                  <p className="text-sm text-[#5A5852] leading-relaxed">{service.description}</p>
                </div>
                <div>
                  <Link
                    href={service.href}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)] after:absolute after:inset-0 group-hover:underline"
                  >
                    <span>{service.cta}</span>
                    <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="pt-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5A5852]">
              Tipologías de propiedades
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const count = properties.filter((p) => p.category === cat).length;
                return (
                  <Link
                    key={cat}
                    href={`/catalogo?categoria=${encodeURIComponent(cat)}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] transition-colors"
                  >
                    <span>{cat}</span>
                    {count > 0 && (
                      <span className="text-[#5A5852] tabular-nums">({count})</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
                <PiCompassLight className="w-4 h-4 shrink-0" />
                <span>Ubicación de propiedades</span>
              </p>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em]">
                Barrios publicados en {SITE_CONFIG.locationLabel}
              </h2>
            </div>

            <Link
              href="/mapa"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-semibold uppercase tracking-wider text-[#121312] transition-colors shrink-0 self-start md:self-auto"
            >
              <PiMapTrifoldLight className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
              <span>Abrir mapa completo</span>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-7">
            {NEIGHBORHOODS.map((hood) => {
              const unitCount = properties.filter((p) => p.neighborhood === hood.name).length;
              return (
                <Link
                  key={hood.name}
                  href={`/catalogo?zona=${encodeURIComponent(hood.zoneFilter)}`}
                  className="border-t border-[#D5D0C5] hover:border-[var(--brand-accent)] h-full py-6 flex flex-col justify-between gap-5 group transition-colors duration-200"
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
                    <p className="text-xs text-[#121312] font-medium leading-relaxed">
                      {hood.character}
                    </p>
                    <p className="text-xs text-[#5A5852] leading-relaxed">{hood.summary}</p>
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

        <section className="bg-[#121312] text-white border-t border-white/15 py-16 sm:py-20 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.14em] text-white/80">
                <span aria-hidden="true" className="w-5 h-0.5 bg-[var(--brand-accent)] shrink-0" />
                <span>Oficina comercial · {addressDisplay}</span>
              </p>

              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-tight text-balance">
                Contactanos
              </h2>

              <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-[48ch]">
                Para coordinar visitas o solicitar tasaciones.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <PiWhatsappLogoLight className="w-4 h-4 shrink-0" />
                  <span>{SITE_CONFIG.ctaBanner.buttonLabel}</span>
                  <PiArrowUpRight className="w-4 h-4 shrink-0" />
                </a>

                <a
                  href={officeGoogleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-none border border-white/25 hover:border-white text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                >
                  <PiMapPinLight className="w-4 h-4 shrink-0" />
                  <span>Ver oficina en Google Maps</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 border-y border-white/20 divide-y divide-white/20 text-sm">
              <div className="py-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs uppercase tracking-wider text-white/55">Dirección</span>
                  <p className="text-white font-medium">{addressDisplay}</p>
                </div>
                <PiMapPinLight className="size-5 text-white/75 shrink-0 mt-1" />
              </div>

              <div className="py-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs uppercase tracking-wider text-white/55">Teléfonos directos</span>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums text-white font-medium">
                    {isDefaultBrand ? (
                      <>
                        <a href={SITE_CONFIG.phones[0].href} className="hover:underline">
                          {SITE_CONFIG.phones[0].display}
                        </a>
                        <span className="text-white/40">·</span>
                        <a href={SITE_CONFIG.phones[1].href} className="hover:underline">
                          {SITE_CONFIG.phones[1].display}
                        </a>
                      </>
                    ) : (
                      <span>{tenant.phoneDisplay}</span>
                    )}
                  </p>
                </div>
                <PiPhoneLight className="size-5 text-white/75 shrink-0 mt-1" />
              </div>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 py-5 hover:underline">
                <span className="space-y-1">
                  <span className="block text-xs uppercase tracking-wider text-white/55">Horario de atención</span>
                  <span className="block">Agendá con nosotros</span>
                </span>
                <PiClockLight className="size-5" />
              </a>
              <a href={officeGoogleMapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 py-5 hover:underline">
                <span className="space-y-1">
                  <span className="block text-xs uppercase tracking-wider text-white/55">Google Maps</span>
                  <span className="block">{SITE_CONFIG.googleRating} en Google Maps ({reviewsLabel})</span>
                </span>
                <PiStarFill className="size-5 text-[var(--brand-gold-accent)]" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
