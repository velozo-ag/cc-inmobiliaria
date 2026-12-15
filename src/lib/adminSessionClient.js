const SESSION_HINT_KEY = "cc_admin_session_hint";
export const ADMIN_SESSION_EVENT = "cc-admin-session-change";

function sanitizeSessionSummary(session) {
  if (!session?.user) return null;
  return {
    user: {
      full_name: session.user.full_name || "",
      email: session.user.email || "",
      role: session.user.role || "admin",
    },
    tenant: session.tenant?.name ? { name: session.tenant.name } : null,
  };
}

export function readCachedAdminSession() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCachedAdminSession(session) {
  if (typeof window === "undefined") return;
  try {
    const summary = sanitizeSessionSummary(session);
    if (summary) {
      window.sessionStorage.setItem(SESSION_HINT_KEY, JSON.stringify(summary));
    } else {
      window.sessionStorage.removeItem(SESSION_HINT_KEY);
    }
    window.dispatchEvent(new CustomEvent(ADMIN_SESSION_EVENT, { detail: summary }));
  } catch {
    // ignore storage errors
  }
}

export async function fetchOptionalAdminSession() {
  try {
    const res = await fetch("/api/admin/session?optional=1", { cache: "no-store" });
    if (!res.ok) return null;
    const payload = await res.json().catch(() => null);
    const data = payload?.data?.user ? payload.data : null;
    writeCachedAdminSession(data);
    return data;
  } catch {
    return null;
  }
}
