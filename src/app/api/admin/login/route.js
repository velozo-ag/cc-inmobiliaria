import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminCookieOptions,
  isSameOriginMutation,
} from "@/lib/adminSecurity";
import { getApiInternalBaseUrl, resolveTenantDomainFromHeaders } from "@/lib/api";

export async function POST(req) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Origen no permitido", errorCode: "FORBIDDEN" },
      { status: 403 }
    );
  }
  let body = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Cuerpo JSON invalido", errorCode: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const email = String(body?.email || "").trim();
  const password = String(body?.password || "");
  if (!email || !password) {
    return NextResponse.json(
      { error: "Email y contrasena requeridos", errorCode: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const tenantDomain = resolveTenantDomainFromHeaders(req.headers);
  const apiBase = getApiInternalBaseUrl();

  let backendRes = null;
  let payload = null;
  try {
    backendRes = await fetch(`${apiBase}/api/v1/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Tenant-Domain": tenantDomain,
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
    payload = await backendRes.json().catch(() => null);
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con el servidor de autenticacion", errorCode: "BAD_GATEWAY" },
      { status: 502 }
    );
  }

  if (!backendRes.ok || !payload?.data?.token) {
    return NextResponse.json(
      payload || { error: "Credenciales invalidas", errorCode: "UNAUTHORIZED" },
      { status: backendRes.status || 401 }
    );
  }

  const response = NextResponse.json(
    {
      data: {
        user: payload.data.user,
        tenant: payload.data.tenant,
      },
    },
    { status: 200 }
  );

  response.cookies.set(ADMIN_COOKIE_NAME, payload.data.token, getAdminCookieOptions());

  return response;
}
