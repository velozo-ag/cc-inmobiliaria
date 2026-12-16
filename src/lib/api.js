import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { PROPERTIES, SITE_CONFIG, getPropertyBySlug } from "@/data/properties";
import { mapApiPropertyToUI } from "@/lib/mappers";

const DEFAULT_FALLBACK_REDIRECT = "https://roosty.com.ar";
const SAFE_HOSTNAME_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

const PUBLIC_CACHE_TTL_MS = 20000;
const PUBLIC_CACHE_MAX_ENTRIES = 300;
const publicResponseCache = new Map();
const inflightPublicRequests = new Map();

export function invalidatePublicTenantCache(tenantDomain) {
  if (!tenantDomain) {
    publicResponseCache.clear();
    return;
  }
  const prefix = `${tenantDomain}:`;
  for (const key of publicResponseCache.keys()) {
    if (key.startsWith(prefix)) {
      publicResponseCache.delete(key);
    }
  }
}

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

export const getServerTenantDomain = cache(async () => {
  try {
    const hdrs = await headers();
    return resolveTenantDomainFromHeaders(hdrs);
  } catch {
    return process.env.DEV_TENANT_DOMAIN || "ccinmobiliaria.com.ar";
  }
});

export function getApiInternalBaseUrl() {
  const raw = (process.env.API_INTERNAL_URL || "http://127.0.0.1:8080").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

async function fetchPublicUncached(apiBase, tenantDomain, path) {
  let res = null;
  let payload = null;
  let networkError = false;

  try {
    res = await fetch(`${apiBase}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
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

  return {
    ok: res.ok,
    status: res.status,
    payload,
    networkError: false,
  };
}

const serverFetchJSON = cache(async (path) => {
  const apiBase = getApiInternalBaseUrl();
  const tenantDomain = await getServerTenantDomain();
  const cacheKey = `${tenantDomain}:${path}`;
  const now = Date.now();

  const cached = publicResponseCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    if (cached.value.status === 404 && cached.value.payload?.errorCode === "TENANT_NOT_FOUND") {
      redirect(cached.value.payload?.redirectUrl || DEFAULT_FALLBACK_REDIRECT);
    }
    return cached.value;
  }

  let promise = inflightPublicRequests.get(cacheKey);
  if (!promise) {
    promise = fetchPublicUncached(apiBase, tenantDomain, path)
      .then((result) => {
        if (!result.networkError && result.status < 500 && !(result.status === 404 && result.payload?.errorCode === "TENANT_NOT_FOUND")) {
          if (publicResponseCache.size >= PUBLIC_CACHE_MAX_ENTRIES) {
            const oldestKey = publicResponseCache.keys().next().value;
            if (oldestKey) publicResponseCache.delete(oldestKey);
          }
          publicResponseCache.set(cacheKey, {
            expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
            value: result,
          });
        }
        return result;
      })
      .finally(() => {
        inflightPublicRequests.delete(cacheKey);
      });
    inflightPublicRequests.set(cacheKey, promise);
  }

  const result = await promise;

  if (result.status === 404 && result.payload?.errorCode === "TENANT_NOT_FOUND") {
    redirect(result.payload?.redirectUrl || DEFAULT_FALLBACK_REDIRECT);
  }

  return result;
});

export const fetchPublicProperties = cache(async (queryParams = {}) => {
  try {
    const qs = new URLSearchParams();
    const entries = Object.entries({ limit: "100", ...queryParams }).sort(([a], [b]) =>
      a.localeCompare(b)
    );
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
  } catch (err) {
    if (typeof err?.digest === "string" && err.digest.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
    return PROPERTIES;
  }
});

export const fetchPublicPropertyBySlug = cache(async (slug) => {
  if (!slug) return null;
  try {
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
  } catch (err) {
    if (typeof err?.digest === "string" && err.digest.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
    return getPropertyBySlug(slug);
  }
});

export const fetchPublicTenant = cache(async () => {
  try {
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
  } catch (err) {
    if (typeof err?.digest === "string" && err.digest.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
    return SITE_CONFIG;
  }
});
