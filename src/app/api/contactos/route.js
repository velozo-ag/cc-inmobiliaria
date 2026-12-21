import { isSameOriginMutation } from "@/lib/adminSecurity";
import { getApiInternalBaseUrl, resolveTenantDomainFromHeaders } from "@/lib/api";

export async function POST(req) {
  if (!isSameOriginMutation(req)) return Response.json({}, { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 1024) {
    return Response.json({}, { status: 400 });
  }
  const body = await req.json().catch(() => null);
  if (typeof body?.phone !== "string" || body.phone.length > 32 ||
      !["portada", "nosotros"].includes(body.source)) {
    return Response.json({}, { status: 400 });
  }
  try {
    const headers = {
      "Content-Type": "application/json",
      "X-Tenant-Domain": resolveTenantDomainFromHeaders(req.headers),
    };
    const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0];
    if (ip) headers["X-Real-IP"] = ip.trim();
    const res = await fetch(`${getApiInternalBaseUrl()}/api/v1/callbacks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ phone: body.phone, source: body.source }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await res.json().catch(() => null);
    if (res.ok && result?.data?.received === true) return Response.json({ received: true });
    return Response.json({}, { status: [400, 404, 429].includes(res.status) ? res.status : 502 });
  } catch {
    return Response.json({}, { status: 502 });
  }
}
