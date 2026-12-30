import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  clearAdminCookie,
  isSameOriginMutation,
} from "@/lib/adminSecurity";
import {
  getApiInternalBaseUrl,
  invalidatePublicTenantCache,
  resolveTenantDomainFromHeaders,
} from "@/lib/api";

const ALLOWED_PROXY_PATH_RE =
  /^(?:admin\/(?:properties(?:\/\d+(?:\/(?:status|images(?:\/(?:reorder|\d+))?|clients(?:\/\d+)?|cic\/(?:sync|status)))?)?|(?:clients|callbacks)(?:\/\d+)?|uploads\/image|integrations\/cic(?:\/(?:test|catalogs|stats))?)|tools\/rent-increment)$/;

function resolveSafeProxyPath(rawSegments) {
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) return null;
  const cleaned = [];
  for (const seg of rawSegments) {
    const trimmed = String(seg || "").trim();
    if (!trimmed || trimmed === "." || trimmed === ".." || /[/\\]/.test(trimmed)) {
      return null;
    }
    cleaned.push(trimmed);
  }
  const joined = cleaned.join("/");
  if (!ALLOWED_PROXY_PATH_RE.test(joined)) {
    return null;
  }
  return cleaned.map((s) => encodeURIComponent(s)).join("/");
}

async function proxyRequest(req, context) {
  if (req.method !== "GET" && req.method !== "HEAD" && !isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Origen no permitido", errorCode: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { error: "No autorizado", errorCode: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const resolvedParams = await context.params;
  const safePath = resolveSafeProxyPath(resolvedParams?.path);
  if (!safePath) {
    return NextResponse.json(
      { error: "Ruta administrativa no permitida", errorCode: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const search = req.nextUrl.search || "";
  const targetUrl = `${getApiInternalBaseUrl()}/api/v1/${safePath}${search}`;

  const tenantDomain = resolveTenantDomainFromHeaders(req.headers);
  const forwardHeaders = new Headers();
  forwardHeaders.set("Authorization", `Bearer ${token}`);
  forwardHeaders.set("X-Tenant-Domain", tenantDomain);

  const contentType = req.headers.get("content-type");
  if (contentType) {
    forwardHeaders.set("Content-Type", contentType);
  }

  const fetchOptions = {
    method: req.method,
    headers: forwardHeaders,
    redirect: "manual",
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    const bodyBuffer = await req.arrayBuffer();
    if (bodyBuffer.byteLength > 0) {
      fetchOptions.body = bodyBuffer;
    }
  }

  let backendRes = null;
  let responseBuffer = null;
  try {
    backendRes = await fetch(targetUrl, fetchOptions);
    responseBuffer = await backendRes.arrayBuffer();
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con la API backend", errorCode: "BAD_GATEWAY" },
      { status: 502 }
    );
  }

  const resHeaders = new Headers();
  const resContentType = backendRes.headers.get("content-type");
  if (resContentType) {
    resHeaders.set("Content-Type", resContentType);
  }
  resHeaders.set("Cache-Control", "no-store");

  const nextRes = new NextResponse(responseBuffer, {
    status: backendRes.status,
    headers: resHeaders,
  });

  if (
    req.method !== "GET" &&
    req.method !== "HEAD" &&
    backendRes.ok &&
    !safePath.includes("/cic/") &&
    !safePath.startsWith("admin/integrations/cic")
  ) {
    invalidatePublicTenantCache(tenantDomain);
  }

  if (backendRes.status === 401) {
    clearAdminCookie(nextRes);
  }

  return nextRes;
}

export async function GET(req, context) {
  return proxyRequest(req, context);
}

export async function POST(req, context) {
  return proxyRequest(req, context);
}

export async function PUT(req, context) {
  return proxyRequest(req, context);
}

export async function PATCH(req, context) {
  return proxyRequest(req, context);
}

export async function DELETE(req, context) {
  return proxyRequest(req, context);
}
