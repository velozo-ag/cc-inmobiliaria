import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PROPERTIES, SITE_CONFIG, getPropertyBySlug } from "@/data/properties";
import { mapApiPropertyToUI } from "@/lib/mappers";

const DEFAULT_FALLBACK_REDIRECT = "https://roosty.com.ar";
const SAFE_HOSTNAME_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function isValidHostname(host) {
  return Boolean(host && SAFE_HOSTNAME_RE.test(host));
}

export function isLocalOrPrivateHost(host) {
  if (!host) return true;
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host.startsWith("192.168.") ||
    host.startsWith("10.")
  ) {
    return true;
  }
  return /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
}

export function resolveTenantDomainFromHeaders(hdrs) {
  const rawHost = hdrs?.get("x-forwarded-host") || hdrs?.get("host") || "";
  const firstHost = rawHost.split(",")[0].trim().toLowerCase();
  const cleanHost = firstHost.replace(/:\d+$/, "");
  if (isLocalOrPrivateHost(cleanHost)) {
    return process.env.DEV_TENANT_DOMAIN || "ccinmobiliaria.com.ar";
  }
  if (!isValidHostname(cleanHost)) {
    return "invalid-host.local";
  }
  return cleanHost;
}

export async function getServerTenantDomain() {
  const hdrs = await headers();
  return resolveTenantDomainFromHeaders(hdrs);
}

export function getApiInternalBaseUrl() {
  const raw = (process.env.API_INTERNAL_URL || "http://127.0.0.1:8080").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

async function serverFetchJSON(path) {
  const apiBase = getApiInternalBaseUrl();
  const tenantDomain = await getServerTenantDomain();

  let res = null;
  let payload = null;
  let networkError = false;

  try {
    res = await fetch(`${apiBase}${path}`, {
      cache: "no-store",
      headers: {
        "X-Tenant-Domain": tenantDomain,
      },
    });
    payload = await res.json().catch(() => null);
  } catch {
    networkError = true;
  }

  if (networkError || !res) {
    return { ok: false, status: 0, payload: null, networkError: true };
  }

  if (res.status === 404 && payload?.errorCode === "TENANT_NOT_FOUND") {
    redirect(payload?.redirectUrl || DEFAULT_FALLBACK_REDIRECT);
  }

  return {
    ok: res.ok,
    status: res.status,
    payload,
    networkError: false,
  };
}

export async function fetchPublicProperties(queryParams = {}) {
  const qs = new URLSearchParams();
  const entries = Object.entries({ limit: "100", ...queryParams });
  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      qs.set(key, String(value));
    }
  }

  const res = await serverFetchJSON(`/api/v1/properties?${qs.toString()}`);
  if (res.networkError || res.status >= 500) {
    return PROPERTIES;
  }

  if (res.ok && Array.isArray(res.payload?.data)) {
    return res.payload.data.map(mapApiPropertyToUI).filter(Boolean);
  }

  return PROPERTIES;
}

export async function fetchPublicPropertyBySlug(slug) {
  if (!slug) return null;
  const res = await serverFetchJSON(`/api/v1/properties/${encodeURIComponent(slug)}`);

  if (res.networkError || res.status >= 500) {
    return getPropertyBySlug(slug);
  }

  if (res.status === 404) {
    return null;
  }

  if (res.ok && res.payload?.data) {
    return mapApiPropertyToUI(res.payload.data);
  }

  return null;
}

export async function fetchPublicTenant() {
  const res = await serverFetchJSON("/api/v1/tenant/public");

  if (res.networkError || res.status >= 500 || !res.ok || !res.payload?.data) {
    return SITE_CONFIG;
  }

  const t = res.payload.data;
  return {
    ...SITE_CONFIG,
    brandName: t.name || SITE_CONFIG.brandName,
    phoneDisplay: t.contact_phone || SITE_CONFIG.phoneDisplay,
    whatsappNumber: t.contact_whatsapp || SITE_CONFIG.whatsappNumber,
    addressDisplay: t.office_address || SITE_CONFIG.addressDisplay,
    tenantSlug: t.slug || "",
  };
}
