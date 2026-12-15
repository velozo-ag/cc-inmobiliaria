import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getApiInternalBaseUrl } from "@/lib/api";

export const ADMIN_COOKIE_NAME = "cc_admin_token";
const MAX_COOKIE_AGE_SECONDS = 60 * 60 * 16;

export function getAdminCookieOptions(maxAge = MAX_COOKIE_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export function clearAdminCookie(response) {
  response.cookies.set(ADMIN_COOKIE_NAME, "", getAdminCookieOptions(0));
  return response;
}

export function isSameOriginMutation(req) {
  const hostHeader = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (!hostHeader) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === hostHeader;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === hostHeader;
    } catch {
      return false;
    }
  }

  return true;
}

export async function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || token.length > 4096) {
    return {
      ok: false,
      status: 401,
      payload: null,
      error: "Sesión no iniciada",
      errorCode: "UNAUTHORIZED",
    };
  }

  let backendRes = null;
  let payload = null;
  try {
    backendRes = await fetch(`${getApiInternalBaseUrl()}/api/v1/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    payload = await backendRes.json().catch(() => null);
  } catch {
    return {
      ok: false,
      status: 502,
      payload: null,
      error: "Backend no disponible",
      errorCode: "BAD_GATEWAY",
    };
  }

  if (!backendRes.ok || !payload?.data?.user) {
    return {
      ok: false,
      status: backendRes.status === 403 ? 403 : 401,
      payload,
      error: payload?.error || "Sesión expirada",
      errorCode: "UNAUTHORIZED",
    };
  }

  return {
    ok: true,
    status: 200,
    payload,
    error: "",
    errorCode: "",
  };
}

export async function requireVerifiedAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return {
      ok: false,
      token: null,
      response: NextResponse.json(
        { error: "Sesión no iniciada", errorCode: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }

  const verified = await verifyAdminToken(token);
  if (!verified.ok) {
    const res = NextResponse.json(
      { error: verified.error, errorCode: verified.errorCode },
      { status: verified.status }
    );
    if (verified.status === 401) {
      clearAdminCookie(res);
    }
    return { ok: false, token: null, response: res };
  }

  return { ok: true, token, session: verified.payload };
}
