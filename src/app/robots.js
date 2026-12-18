import { getCanonicalOrigin } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots() {
  const origin = await getCanonicalOrigin();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/login", "/api/"],
      },
      {
        userAgent: [
          "Googlebot",
          "GoogleOther",
          "Google-CloudVertexBot",
          "Google-Extended",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Applebot-Extended",
        ],
        allow: "/",
        disallow: ["/admin", "/login", "/api/"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
