import { headers } from "next/headers";
import { FAQS, NEIGHBORHOODS, SITE_CONFIG, getOperationLabel } from "@/data/properties";
import { isLocalOrPrivateHost, isValidHostname, resolveTenantDomainFromHeaders } from "@/lib/api";
import { resolveMediaUrl } from "@/lib/media";

export async function getCanonicalOrigin() {
  try {
    const hdrs = await headers();
    const domain = resolveTenantDomainFromHeaders(hdrs);
    const rawHost = (hdrs?.get("x-forwarded-host") || hdrs?.get("host") || "").toLowerCase();
    const cleanHost = rawHost.split(",")[0].trim().replace(/:\d+$/, "");

    if (isLocalOrPrivateHost(cleanHost)) {
      const envOrigin = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
      if (envOrigin) return envOrigin;
      return isValidHostname(domain) ? `https://${domain}` : "https://ccinmobiliaria.com.ar";
    }

    if (!isValidHostname(domain) || domain === "invalid-host.local") {
      return "https://roosty.com.ar";
    }

    return `https://${domain}`;
  } catch {
    return "https://ccinmobiliaria.com.ar";
  }
}

export function resolveAbsoluteUrl(origin, pathOrUrl) {
  if (!pathOrUrl) return `${origin}/`;
  const resolved = resolveMediaUrl(String(pathOrUrl).trim());
  if (/^https?:\/\//i.test(resolved)) return resolved;
  const normalizedPath = resolved.startsWith("/") ? resolved : `/${resolved}`;
  return `${origin}${normalizedPath}`;
}

export function safeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function filterPublishedProperties(properties = []) {
  if (!Array.isArray(properties)) return [];
  return properties.filter(
    (item) => Boolean(item?.slug) && (!item.status || item.status === "publicada")
  );
}

function normalizeTelephone(phoneHrefOrRaw) {
  const digits = String(phoneHrefOrRaw || "").replace(/\D+/g, "");
  return digits ? `+${digits}` : "";
}

function getPropertySchemaType(category, propertyType) {
  const raw = String(propertyType || category || "").toLowerCase();
  if (raw.includes("casa")) return "SingleFamilyResidence";
  if (raw.includes("departamento") || raw.includes("depto")) return "Apartment";
  if (raw.includes("quinta")) return "Residence";
  if (raw.includes("lote") || raw.includes("terreno") || raw.includes("local comercial") || raw === "local_comercial") return "Place";
  return "Residence";
}

function buildPropertyOffers(origin, item) {
  const url = `${origin}/${item.slug}`;
  const seller = { "@id": `${origin}/#organization` };
  const offers = [];

  if (item.forSale !== false && Number(item.salePrice || item.priceValue) > 0) {
    offers.push({
      "@type": "Offer",
      name: `Venta - ${item.title}`,
      price: Number(item.salePrice || item.priceValue),
      priceCurrency: item.saleCurrency || "USD",
      availability: "https://schema.org/InStock",
      businessFunction: "http://purl.org/goodrelations/v1#Sell",
      url,
      seller,
    });
  }

  if (item.forRent && Number(item.rentPrice) > 0) {
    offers.push({
      "@type": "Offer",
      name: `Alquiler - ${item.title}`,
      price: Number(item.rentPrice),
      priceCurrency: item.rentCurrency || "ARS",
      availability: "https://schema.org/InStock",
      businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
      url,
      seller,
    });
  }

  if (offers.length === 0 && Number(item.priceValue) > 0) {
    offers.push({
      "@type": "Offer",
      price: Number(item.priceValue),
      priceCurrency: item.forRent && !item.forSale ? "ARS" : "USD",
      availability: "https://schema.org/InStock",
      url,
      seller,
    });
  }

  return offers.length === 1 ? offers[0] : offers.length > 1 ? offers : undefined;
}

function buildCompactOrganizationNode(origin, tenant = SITE_CONFIG) {
  const isDefaultBrand = tenant.brandName === SITE_CONFIG.brandName;
  const phones = isDefaultBrand
    ? SITE_CONFIG.phones.map((p) => normalizeTelephone(p.href)).filter(Boolean)
    : [normalizeTelephone(tenant.whatsappNumber || tenant.phoneDisplay)].filter(Boolean);

  return {
    "@type": "RealEstateAgent",
    "@id": `${origin}/#organization`,
    name: tenant.brandName,
    url: `${origin}/`,
    telephone: phones.length === 1 ? phones[0] : phones,
    address: {
      "@type": "PostalAddress",
      streetAddress: tenant.addressDisplay || SITE_CONFIG.addressDisplay,
      addressLocality: "Corrientes",
      addressRegion: "Corrientes",
      addressCountry: "AR",
    },
  };
}

export function buildOrganizationAndSiteGraph(origin, tenant = SITE_CONFIG, properties = []) {
  const orgId = `${origin}/#organization`;
  const websiteId = `${origin}/#website`;
  const isDefaultBrand = tenant.brandName === SITE_CONFIG.brandName;
  const heroImageUrl = resolveAbsoluteUrl(origin, SITE_CONFIG.hero.image);

  const phones = isDefaultBrand
    ? SITE_CONFIG.phones.map((p) => normalizeTelephone(p.href)).filter(Boolean)
    : [normalizeTelephone(tenant.whatsappNumber || tenant.phoneDisplay)].filter(Boolean);

  const areaServed = [
    { "@type": "City", name: "Corrientes Capital" },
    { "@type": "AdministrativeArea", name: "Provincia de Corrientes" },
    ...(isDefaultBrand
      ? NEIGHBORHOODS.map((n) => ({
          "@type": "Place",
          name: `${n.name}, Corrientes Capital`,
        }))
      : []),
  ];

  const organization = {
    "@type": "RealEstateAgent",
    "@id": orgId,
    name: tenant.brandName,
    alternateName: isDefaultBrand
      ? ["CC Inmobiliaria Corrientes", "CC Inmobiliaria MP 20", "Corredora Inmobiliaria MP 20"]
      : undefined,
    url: `${origin}/`,
    description: SITE_CONFIG.hero.subtitle,
    logo: {
      "@type": "ImageObject",
      url: resolveAbsoluteUrl(origin, SITE_CONFIG.logoSocialUrl),
      width: 1024,
      height: 1024,
    },
    image: heroImageUrl,
    telephone: phones.length === 1 ? phones[0] : phones,
    address: {
      "@type": "PostalAddress",
      streetAddress: tenant.addressDisplay || SITE_CONFIG.addressDisplay,
      addressLocality: "Corrientes",
      addressRegion: "Corrientes",
      addressCountry: "AR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: SITE_CONFIG.officeCoords.lat,
      longitude: SITE_CONFIG.officeCoords.lng,
    },
    areaServed,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "13:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "17:00",
        closes: "20:00",
      },
    ],
    priceRange: "USD 55.000 - USD 200.000",
    knowsAbout: [
      "Compra y venta de propiedades en Corrientes Capital",
      "Alquiler de departamentos y casas en Corrientes",
      "Tasaciones inmobiliarias matriculadas MP 20",
      "Lotes, quintas y terrenos en Corrientes",
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `Catálogo de propiedades de ${tenant.brandName}`,
      url: `${origin}/catalogo`,
    },
    ...(isDefaultBrand
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: SITE_CONFIG.googleRating,
            reviewCount: SITE_CONFIG.googleReviewsCount,
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
  };

  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${origin}/`,
    name: tenant.brandName,
    alternateName: isDefaultBrand
      ? ["ccinmobiliaria", "CC Inmobiliaria Corrientes", "CC Inmobiliaria MP 20"]
      : tenant.brandName,
    inLanguage: "es-AR",
    publisher: { "@id": orgId },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/catalogo?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };

  const homeWebPage = {
    "@type": "WebPage",
    "@id": `${origin}/#webpage`,
    url: `${origin}/`,
    name: `Inmobiliaria en Corrientes Capital | ${tenant.brandName}`,
    description:
      "Compra, venta, alquiler y tasaciones MP 20 en Corrientes Capital. Casas, departamentos, lotes y quintas con atención directa en Don Bosco 1180.",
    inLanguage: "es-AR",
    isPartOf: { "@id": websiteId },
    about: { "@id": orgId },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: heroImageUrl,
    },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "main p"],
    },
  };

  const navItems = [
    {
      name: "Propiedades en Corrientes Capital",
      description: "Catálogo completo de casas, departamentos, lotes, quintas y terrenos en venta y alquiler.",
      url: `${origin}/catalogo`,
    },
    {
      name: "Mapa de Propiedades",
      description: "Exploración geográfica callejera por barrios de Corrientes Capital.",
      url: `${origin}/mapa`,
    },
    {
      name: "Tasaciones MP 20",
      description: "Tasación profesional en 24 horas basada en cierres reales de mercado.",
      url: `${origin}/tasacion`,
    },
    {
      name: "Sobre CC Inmobiliaria",
      description: "Corredora Inmobiliaria MP 20, propiedades, criterio de trabajo y oficina en Don Bosco 1180.",
      url: `${origin}/about`,
    },
    {
      name: "Barrios de Corrientes",
      description: "Propiedades seleccionadas en B° Libertad, B° La Cruz, B° San Martín y Av. 3 de Abril.",
      url: `${origin}/#barrios`,
    },
    {
      name: "Contacto y Oficina",
      description: "Atención directa en Don Bosco 1180, Corrientes Capital y WhatsApp.",
      url: `${origin}/#contacto`,
    },
  ].map((entry) => ({
    "@type": "SiteNavigationElement",
    name: entry.name,
    description: entry.description,
    url: entry.url,
    isPartOf: { "@id": websiteId },
  }));

  const publicProperties = filterPublishedProperties(properties);
  const featured = publicProperties.filter((p) => p.pinned);
  const highlighted = (featured.length > 0 ? featured : publicProperties).slice(0, 6);

  const featuredList =
    highlighted.length > 0
      ? [
          {
            "@type": "ItemList",
            "@id": `${origin}/#featured-properties`,
            name: `Propiedades seleccionadas de ${tenant.brandName}`,
            numberOfItems: highlighted.length,
            itemListElement: highlighted.map((item, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              url: `${origin}/${item.slug}`,
              name: item.title,
              image: resolveAbsoluteUrl(origin, item.image),
            })),
          },
        ]
      : [];

  return {
    "@context": "https://schema.org",
    "@graph": [organization, website, homeWebPage, ...navItems, ...featuredList],
  };
}

export function buildCatalogGraph(origin, properties = [], tenant = SITE_CONFIG) {
  const catalogUrl = `${origin}/catalogo`;
  const breadcrumbId = `${catalogUrl}#breadcrumb`;
  const publicProperties = filterPublishedProperties(properties);

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildCompactOrganizationNode(origin, tenant),
      {
        "@type": "CollectionPage",
        "@id": `${catalogUrl}#webpage`,
        url: catalogUrl,
        name: SITE_CONFIG.catalogTitle,
        description: SITE_CONFIG.catalogSubtitle,
        isPartOf: { "@id": `${origin}/#website` },
        about: { "@id": `${origin}/#organization` },
        breadcrumb: { "@id": breadcrumbId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: resolveAbsoluteUrl(origin, SITE_CONFIG.catalogBannerImage),
        },
        inLanguage: "es-AR",
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: SITE_CONFIG.unitPlural, item: catalogUrl },
        ],
      },
      {
        "@type": "ItemList",
        name: `Propiedades disponibles en ${tenant.brandName}`,
        numberOfItems: publicProperties.length,
        itemListElement: publicProperties.slice(0, 30).map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: `${origin}/${item.slug}`,
          name: item.title,
          image: resolveAbsoluteUrl(origin, item.image),
        })),
      },
    ],
  };
}

export function buildAboutGraph(origin, tenant = SITE_CONFIG, properties = []) {
  const aboutUrl = `${origin}/about`;
  const breadcrumbId = `${aboutUrl}#breadcrumb`;
  const orgId = `${origin}/#organization`;
  const publicProperties = filterPublishedProperties(properties);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...buildCompactOrganizationNode(origin, tenant),
        description:
          "Corredora Inmobiliaria MP 20 en Corrientes Capital. Compra, venta, alquiler y tasaciones de propiedades con respaldo registral y acompañamiento hasta la firma.",
        foundingLocation: {
          "@type": "Place",
          name: "Corrientes Capital, Provincia de Corrientes, Argentina",
        },
        numberOfItems: publicProperties.length,
      },
      {
        "@type": "AboutPage",
        "@id": `${aboutUrl}#webpage`,
        url: aboutUrl,
        name: `Sobre ${tenant.brandName} | Corredora Inmobiliaria MP 20`,
        description:
          "Información institucional, matrícula MP 20, propiedades, barrios y oficina comercial de CC Inmobiliaria en Don Bosco 1180, Corrientes Capital.",
        inLanguage: "es-AR",
        isPartOf: { "@id": `${origin}/#website` },
        about: { "@id": orgId },
        mainEntity: { "@id": orgId },
        breadcrumb: { "@id": breadcrumbId },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: resolveAbsoluteUrl(origin, SITE_CONFIG.hero.image),
        },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", "h2"],
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Nosotros", item: aboutUrl },
        ],
      },
    ],
  };
}

export function buildValuationGraph(origin, tenant = SITE_CONFIG) {
  const valuationUrl = `${origin}/tasacion`;
  const breadcrumbId = `${valuationUrl}#breadcrumb`;
  const serviceId = `${valuationUrl}#service`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildCompactOrganizationNode(origin, tenant),
      {
        "@type": "WebPage",
        "@id": `${valuationUrl}#webpage`,
        url: valuationUrl,
        name: "Tasaciones de Propiedades MP 20 en Corrientes Capital",
        inLanguage: "es-AR",
        isPartOf: { "@id": `${origin}/#website` },
        mainEntity: { "@id": serviceId },
        breadcrumb: { "@id": breadcrumbId },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", "h2", "h3"],
        },
      },
      {
        "@type": "Service",
        "@id": serviceId,
        name: "Tasaciones Inmobiliarias MP 20 en Corrientes Capital",
        serviceType: "Tasación inmobiliaria profesional",
        description:
          "Tasación inmobiliaria en 24 horas hábiles en Corrientes Capital con comparables reales de cierre, auditoría documental y estrategia de comercialización.",
        url: valuationUrl,
        provider: { "@id": `${origin}/#organization` },
        areaServed: {
          "@type": "City",
          name: "Corrientes Capital",
        },
        offers: {
          "@type": "Offer",
          priceCurrency: "ARS",
          description: `Asesoramiento inicial de tasación y relevamiento documental con ${tenant.brandName}`,
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: "Tasación MP 20", item: valuationUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };
}

export function buildPropertyDetailGraph(origin, item, tenant = SITE_CONFIG) {
  const detailUrl = `${origin}/${item.slug}`;
  const breadcrumbId = `${detailUrl}#breadcrumb`;
  const listingId = `${detailUrl}#listing`;
  const images = (Array.isArray(item.gallery) && item.gallery.length > 0 ? item.gallery : [item.image])
    .filter(Boolean)
    .map((img) => resolveAbsoluteUrl(origin, img));

  const amenities = Array.isArray(item.amenities)
    ? item.amenities
        .filter((a) => typeof a === "string" && a.trim() !== "")
        .map((a) => ({
          "@type": "LocationFeatureSpecification",
          name: a.trim(),
          value: true,
        }))
    : [];

  const offeredEntity = {
    "@type": getPropertySchemaType(item.category, item.propertyType),
    name: item.title,
    description: item.summary,
    address: {
      "@type": "PostalAddress",
      streetAddress: item.location,
      addressLocality: item.neighborhood || "Corrientes Capital",
      addressRegion: "Corrientes",
      addressCountry: "AR",
    },
    ...(item.mapCoords?.lat != null && item.mapCoords?.lng != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: item.mapCoords.lat,
            longitude: item.mapCoords.lng,
          },
        }
      : {}),
    ...(item.rooms != null ? { numberOfRooms: item.rooms } : {}),
    ...(item.bedrooms != null ? { numberOfBedrooms: item.bedrooms } : {}),
    ...(item.bathrooms != null ? { numberOfBathroomsTotal: item.bathrooms } : {}),
    ...(Number(item.coveredM2 || item.totalM2) > 0
      ? {
          floorSize: {
            "@type": "QuantitativeValue",
            value: Number(item.coveredM2 || item.totalM2),
            unitCode: "MTK",
          },
        }
      : {}),
    ...(amenities.length > 0 ? { amenityFeature: amenities } : {}),
  };

  return {
    "@context": "https://schema.org",
    "@graph": [
      buildCompactOrganizationNode(origin, tenant),
      {
        "@type": "WebPage",
        "@id": `${detailUrl}#webpage`,
        url: detailUrl,
        name: item.title,
        description: item.summary,
        inLanguage: "es-AR",
        isPartOf: { "@id": `${origin}/#website` },
        mainEntity: { "@id": listingId },
        breadcrumb: { "@id": breadcrumbId },
        ...(images[0]
          ? {
              primaryImageOfPage: {
                "@type": "ImageObject",
                url: images[0],
              },
            }
          : {}),
      },
      {
        "@type": "RealEstateListing",
        "@id": listingId,
        url: detailUrl,
        name: item.title,
        description: item.summary,
        identifier: item.code || item.slug,
        image: images,
        inLanguage: "es-AR",
        broker: { "@id": `${origin}/#organization` },
        additionalType: getOperationLabel(item),
        itemOffered: offeredEntity,
        offers: buildPropertyOffers(origin, item),
      },
      {
        "@type": "BreadcrumbList",
        "@id": breadcrumbId,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${origin}/` },
          { "@type": "ListItem", position: 2, name: SITE_CONFIG.unitPlural, item: `${origin}/catalogo` },
          {
            "@type": "ListItem",
            position: 3,
            name: item.category,
            item: `${origin}/catalogo?categoria=${encodeURIComponent(item.category)}`,
          },
          { "@type": "ListItem", position: 4, name: item.title, item: detailUrl },
        ],
      },
    ],
  };
}
