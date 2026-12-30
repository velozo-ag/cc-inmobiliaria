import { FAQS, NEIGHBORHOODS, SITE_CONFIG, getOperationLabel } from "@/data/properties";
import { fetchPublicProperties, fetchPublicTenant } from "@/lib/api";
import { filterPublishedProperties, getCanonicalOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const [origin, tenant, properties] = await Promise.all([
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);

  const published = filterPublishedProperties(properties);
  const isDefaultBrand = tenant.brandName === SITE_CONFIG.brandName;
  const phonesText = isDefaultBrand
    ? SITE_CONFIG.phones.map((p) => p.display).join(" / ")
    : tenant.phoneDisplay;

  const lines = [
    `# ${tenant.brandName}`,
    "",
    `> ${isDefaultBrand ? SITE_CONFIG.brandTagline : tenant.brandName}. ${SITE_CONFIG.hero.subtitle}`,
    "",
    "## Datos de la inmobiliaria",
    `- Nombre comercial: ${tenant.brandName}`,
    ...(isDefaultBrand ? ["- Matrícula: Corredora Inmobiliaria MP 20"] : []),
    `- Dirección: ${tenant.addressDisplay || SITE_CONFIG.addressDisplay}`,
    `- Teléfonos: ${phonesText}`,
    `- WhatsApp: +${tenant.whatsappNumber || SITE_CONFIG.whatsappNumber}`,
    "- Cobertura: Corrientes Capital (Provincia de Corrientes, Argentina)",
    ...(isDefaultBrand
      ? [
          `- Calificación verificada en Google Maps: ${SITE_CONFIG.googleRating} (cantidad de reseñas: ${SITE_CONFIG.googleReviewsCount})`,
        ]
      : []),
    "",
    "## Secciones principales",
    `- [Portada institucional](${origin}/): Presentación de cartera, búsqueda de propiedades, mapa y contacto directo.`,
    `- [Propiedades en Corrientes Capital](${origin}/catalogo): Catálogo completo filtrable por operación, tipología, barrio y rango en USD.`,
    `- [Propiedades en Venta](${origin}/catalogo?operacion=Venta): Casas, departamentos, lotes, quintas y terrenos en venta.`,
    `- [Propiedades en Alquiler](${origin}/catalogo?operacion=Alquiler): Unidades disponibles para alquiler.`,
    `- [Mapa interactivo de propiedades](${origin}/mapa): Mapa para comparar propiedades disponibles, ubicaciones y valores.`,
    `- [Tasaciones MP 20](${origin}/tasacion): ${SITE_CONFIG.valuation.description}`,
    `- [Sobre CC Inmobiliaria](${origin}/about): ${isDefaultBrand ? SITE_CONFIG.about.introduction : SITE_CONFIG.hero.subtitle}`,
    "",
    "## Barrios y corredores frecuentes",
    ...NEIGHBORHOODS.map(
      (n) => `- **${n.name}** (${n.priceRange}): ${n.character}. ${n.summary}`
    ),
    "",
    `## Propiedades publicadas actualmente (${published.length})`,
    ...published.map((item) => {
      const op = getOperationLabel(item);
      const metrics = [item.primaryMetric, item.secondaryMetric, item.tertiaryMetric]
        .filter(Boolean)
        .join(" | ");
      const specsText = Array.isArray(item.specs) && item.specs.length > 0
        ? ` Especificaciones: ${item.specs.map((s) => `${s.label}: ${s.value}`).join(", ")}.`
        : "";
      const amenitiesText = Array.isArray(item.amenities) && item.amenities.length > 0
        ? ` Equipamiento: ${item.amenities.join(", ")}.`
        : "";
      return `- [${item.title}](${origin}/${item.slug}) (${item.code || "Unidad"} · ${op} · ${item.priceLabel}): ${item.location}. ${metrics}. ${item.summary}${specsText}${amenitiesText}`;
    }),
    "",
    "## Preguntas frecuentes",
    ...FAQS.map((f) => `- **${f.question}** ${f.answer}`),
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=120, s-maxage=900, stale-while-revalidate=3600",
      Vary: "Host",
    },
  });
}
