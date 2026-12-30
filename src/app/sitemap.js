import { fetchPublicProperties, fetchPublicTenant } from "@/lib/api";
import {
  filterPublishedProperties,
  getCanonicalOrigin,
  resolveAbsoluteUrl,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const [origin, , properties] = await Promise.all([
    getCanonicalOrigin(),
    fetchPublicTenant(),
    fetchPublicProperties(),
  ]);

  const published = filterPublishedProperties(properties);

  const staticRoutes = [
    {
      url: `${origin}/`,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${origin}/catalogo`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${origin}/mapa`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${origin}/tasacion`,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${origin}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const propertyRoutes = published.map((item) => {
    const images = (Array.isArray(item.gallery) && item.gallery.length > 0 ? item.gallery : [item.image])
      .filter(Boolean)
      .map((img) => resolveAbsoluteUrl(origin, img));

    return {
      url: `${origin}/${item.slug}`,
      changeFrequency: "weekly",
      priority: item.pinned ? 0.85 : 0.8,
      ...(images.length > 0 ? { images } : {}),
    };
  });

  return [...staticRoutes, ...propertyRoutes];
}
