import { resolveMediaUrl } from "@/lib/media";

const CATEGORY_MAP = {
  casa: "Casas",
  departamento: "Departamentos",
  lote: "Lotes",
  quinta: "Quintas",
  terreno: "Terrenos",
  local_comercial: "Locales comerciales",
};

function formatDots(value) {
  const num = Math.round(Number(value) || 0);
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatPricePart(amount, currency, isRent) {
  if (amount == null || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
    return null;
  }
  const curr = String(currency || (isRent ? "ARS" : "USD")).toUpperCase();
  const formatted = formatDots(amount);
  const prefix = curr === "USD" ? `USD ${formatted}` : `$ ${formatted}`;
  return isRent ? `${prefix}/mes` : prefix;
}

export function mapApiPropertyToUI(apiProp) {
  if (!apiProp) return null;

  const propType = String(apiProp.property_type || "").toLowerCase();
  const category = CATEGORY_MAP[propType] || "Departamentos";

  const forSale = Boolean(apiProp.for_sale);
  const forRent = Boolean(apiProp.for_rent);
  const operations = [];
  if (forSale) operations.push("Venta");
  if (forRent) operations.push("Alquiler");
  if (operations.length === 0) operations.push("Venta");

  const salePrice = apiProp.sale_price != null ? Number(apiProp.sale_price) : null;
  const rentPrice = apiProp.rent_price != null ? Number(apiProp.rent_price) : null;

  const priceValue =
    forSale && salePrice != null && salePrice > 0
      ? salePrice
      : rentPrice != null && rentPrice > 0
      ? rentPrice
      : 0;

  const saleLabel = forSale ? formatPricePart(salePrice, apiProp.sale_currency || "USD", false) : null;
  const rentLabel = forRent ? formatPricePart(rentPrice, apiProp.rent_currency || "ARS", true) : null;
  const priceLabel = [saleLabel, rentLabel].filter(Boolean).join(" · ") || "Consultar";

  let typeFilter = "USD 55k a 119k";
  if (!forSale && forRent) {
    typeFilter = "Alquiler";
  } else if (priceValue >= 120000) {
    typeFilter = "USD 120k a 200k";
  }

  const neighborhood = apiProp.neighborhood || "";
  const city = apiProp.city || "Corrientes Capital";
  const location = apiProp.address || [neighborhood, city].filter(Boolean).join(", ");
  const zoneFilter = apiProp.zone_group || neighborhood || "";

  const rooms = apiProp.rooms != null ? Number(apiProp.rooms) : null;
  const bedrooms = apiProp.bedrooms != null ? Number(apiProp.bedrooms) : null;
  const bathrooms = apiProp.bathrooms != null ? Number(apiProp.bathrooms) : null;
  const garages = Number(apiProp.garages || 0);
  const coveredM2 = apiProp.covered_m2 != null ? Number(apiProp.covered_m2) : null;
  const totalM2 = apiProp.total_m2 != null ? Number(apiProp.total_m2) : null;
  const ageYears = apiProp.age_years != null ? Number(apiProp.age_years) : null;
  const conditionLabel = apiProp.condition_label || "";

  let primaryMetric = category;
  if (bedrooms != null && rooms != null) {
    primaryMetric = `${bedrooms} Dorm. · ${rooms} Amb.`;
  } else if (coveredM2 != null && coveredM2 > 0) {
    primaryMetric = `${coveredM2} m² cubiertos`;
  } else if (totalM2 != null && totalM2 > 0) {
    primaryMetric = `${totalM2} m² totales`;
  } else if (rooms != null) {
    primaryMetric = `${rooms} Ambientes`;
  } else if (bedrooms != null) {
    primaryMetric = `${bedrooms} ${bedrooms === 1 ? "Dormitorio" : "Dormitorios"}`;
  }

  let secondaryMetric = operations.join(" · ");
  if (garages > 0) {
    secondaryMetric = `${garages} ${garages === 1 ? "Cochera" : "Cocheras"}`;
  } else if (coveredM2 != null && coveredM2 > 0 && !primaryMetric.includes("m²")) {
    secondaryMetric = `${coveredM2} m² cubiertos`;
  } else if (bathrooms != null && bathrooms > 0) {
    secondaryMetric = `${bathrooms} ${bathrooms === 1 ? "Baño" : "Baños"}`;
  } else if (ageYears != null) {
    secondaryMetric = ageYears === 0 ? "A estrenar" : `${ageYears} años`;
  }

  let tertiaryMetric = conditionLabel;
  if (!tertiaryMetric) {
    if (ageYears != null && !secondaryMetric.includes("años") && !secondaryMetric.includes("estrenar")) {
      tertiaryMetric = ageYears === 0 ? "A estrenar" : `${ageYears} años`;
    } else if (apiProp.has_outdoor) {
      tertiaryMetric = "Balcón / Patio";
    } else if (totalM2 != null && totalM2 > 0 && !primaryMetric.includes("m²")) {
      tertiaryMetric = `${totalM2} m² totales`;
    } else {
      tertiaryMetric = "Verificado MP 20";
    }
  }

  const hasCoords =
    String(apiProp.lat ?? "").trim() !== "" && String(apiProp.lng ?? "").trim() !== "" &&
    Math.abs(Number(apiProp.lat)) <= 90 && Math.abs(Number(apiProp.lng)) <= 180 &&
    (Number(apiProp.lat) !== 0 || Number(apiProp.lng) !== 0);
  const mapCoords = hasCoords
    ? {
        lat: Number(apiProp.lat),
        lng: Number(apiProp.lng),
        streetLabel: apiProp.street_label || apiProp.address || apiProp.title || "Corrientes Capital",
      }
    : null;

  const rawImages = Array.isArray(apiProp.images) ? [...apiProp.images] : [];
  rawImages.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const urls = rawImages.map((img) => resolveMediaUrl(img?.url)).filter(Boolean);
  const gallery = urls.length > 0 ? urls : ["/images/hero/hero_16x9.jpg"];
  const coverObj = rawImages.find((img) => img?.is_cover && img?.url);
  const image = coverObj ? resolveMediaUrl(coverObj.url) : gallery[0];

  const rawSpecs = Array.isArray(apiProp.specs) ? apiProp.specs : [];
  const specs =
    rawSpecs.length > 0
      ? rawSpecs
      : [
          { label: "Valor", value: priceLabel },
          ...(rooms != null ? [{ label: "Ambientes", value: String(rooms) }] : []),
          ...(neighborhood ? [{ label: "Barrio", value: neighborhood }] : []),
          ...(conditionLabel ? [{ label: "Estado", value: conditionLabel }] : []),
        ];

  const amenities = Array.isArray(apiProp.amenities) ? apiProp.amenities : [];
  const nearbyHighlights = Array.isArray(apiProp.nearby_highlights) ? apiProp.nearby_highlights : [];
  const floorplan =
    apiProp.floorplan && typeof apiProp.floorplan === "object" && Array.isArray(apiProp.floorplan.rooms)
      ? apiProp.floorplan
      : null;

  return {
    id: apiProp.id,
    code: apiProp.code || "",
    slug: apiProp.slug || "",
    title: apiProp.title || "",
    propertyType: propType,
    status: apiProp.status || "publicada",
    category,
    operations,
    forSale,
    forRent,
    priceValue,
    priceLabel,
    salePrice,
    saleCurrency: (apiProp.sale_currency || "USD").toUpperCase(),
    rentPrice,
    rentCurrency: (apiProp.rent_currency || "ARS").toUpperCase(),
    typeFilter,
    hasGarage: garages > 0,
    hasOutdoor: Boolean(apiProp.has_outdoor),
    pinned: Boolean(apiProp.featured),
    location,
    neighborhood,
    city,
    zoneFilter,
    rooms,
    bedrooms,
    bathrooms,
    coveredM2,
    totalM2,
    legalStatus: apiProp.legal_status || "",
    updatedLabel: "Corredora Inmobiliaria MP 20",
    primaryMetric,
    secondaryMetric,
    tertiaryMetric,
    mapCoords,
    image,
    gallery,
    imageAlt: (coverObj || rawImages.find(img => img?.url))?.alt_text?.trim() || "",
    imageAlts: Object.fromEntries(rawImages.filter(img => img?.url && img.alt_text?.trim())
      .map(img => [resolveMediaUrl(img.url), img.alt_text.trim()])),
    summary: apiProp.summary || "",
    specs,
    amenities,
    nearbyHighlights,
    floorplan,
  };
}
