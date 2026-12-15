function isPrivateHost(hostname) {
  const host = String(hostname || "").toLowerCase();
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

export function getPublicMediaBaseUrl() {
  const raw = (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_INTERNAL_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");

  if (!raw) return "";
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(normalized);
    if (isPrivateHost(parsed.hostname)) {
      return "";
    }
    return parsed.origin;
  } catch {
    return "";
  }
}

export function resolveMediaUrl(rawUrl) {
  if (!rawUrl) return rawUrl;
  const trimmed = String(rawUrl).trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  if (!trimmed.startsWith("/uploads/")) return trimmed;

  const base = getPublicMediaBaseUrl();
  return base ? `${base}${trimmed}` : trimmed;
}
