import { getApiInternalBaseUrl } from "@/lib/api";

const TENANT_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ALLOWED_CATEGORIES = new Set(["properties", "branding", "general"]);
const FILENAME_RE = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/;

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  const resolved = await context.params;
  const segments = Array.isArray(resolved?.path) ? resolved.path : [];

  if (segments.length !== 3) {
    return new Response("Not Found", { status: 404 });
  }

  const [tenantSlug, category, filename] = segments.map((s) => String(s || "").trim());
  if (
    !TENANT_SLUG_RE.test(tenantSlug) ||
    !ALLOWED_CATEGORIES.has(category) ||
    !FILENAME_RE.test(filename)
  ) {
    return new Response("Not Found", { status: 404 });
  }

  const targetUrl = `${getApiInternalBaseUrl()}/uploads/${encodeURIComponent(
    tenantSlug
  )}/${encodeURIComponent(category)}/${encodeURIComponent(filename)}`;

  let upstream = null;
  try {
    upstream = await fetch(targetUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
  } catch {
    return new Response("Bad Gateway", { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    upstream.body?.cancel?.().catch(() => null);
    return new Response("Not Found", { status: upstream.status === 404 ? 404 : 502 });
  }

  const contentType = upstream.headers.get("content-type") || "application/octet-stream";
  if (!contentType.toLowerCase().startsWith("image/")) {
    upstream.body?.cancel?.().catch(() => null);
    return new Response("Unsupported Media Type", { status: 415 });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
