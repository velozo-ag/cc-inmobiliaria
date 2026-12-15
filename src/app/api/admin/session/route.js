import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getApiInternalBaseUrl } from "@/lib/api";

const ADMIN_COOKIE_NAME = "cc_admin_token";

export async function GET(req) {
  const url = new URL(req.url);
  const optional = url.searchParams.get("optional") === "1";

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    if (optional) {
      return NextResponse.json({ data: null }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Sesion no iniciada", errorCode: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const apiBase = getApiInternalBaseUrl();

  let backendRes = null;
  let payload = null;
  try {
    backendRes = await fetch(`${apiBase}/api/v1/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    payload = await backendRes.json().catch(() => null);
  } catch {
    if (optional) {
      return NextResponse.json({ data: null }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Backend no disponible", errorCode: "BAD_GATEWAY" },
      { status: 502 }
    );
  }

  if (!backendRes.ok || !payload?.data) {
    const res = optional
      ? NextResponse.json({ data: null }, { status: 200 })
      : NextResponse.json(
          payload || { error: "Sesion expirada", errorCode: "UNAUTHORIZED" },
          { status: backendRes.status === 403 ? 403 : 401 }
        );
    if (backendRes.status === 401) {
      res.cookies.set(ADMIN_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
        maxAge: 0,
      });
    }
    return res;
  }

  return NextResponse.json(payload, { status: 200 });
}
