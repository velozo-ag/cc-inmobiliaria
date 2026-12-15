import { fetchPublicTenant } from "@/lib/api";
import { getCanonicalOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots() {
  await fetchPublicTenant();
  const origin = await getCanonicalOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
      {
        userAgent: [
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Google-Extended",
          "ClaudeBot",
          "Applebot-Extended",
        ],
        allow: "/",
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
