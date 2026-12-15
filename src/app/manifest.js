import { SITE_CONFIG } from "@/data/properties";
import { fetchPublicTenant } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function manifest() {
  const tenant = await fetchPublicTenant();

  return {
    name: tenant.brandName || SITE_CONFIG.brandName,
    short_name: tenant.brandName || SITE_CONFIG.brandName,
    description: SITE_CONFIG.hero.subtitle,
    start_url: "/",
    display: "standalone",
    background_color: "#F4F1EA",
    theme_color: "#A80038",
    lang: "es-AR",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/images/logo/logo_fondo.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}
