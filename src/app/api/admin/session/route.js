import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  clearAdminCookie,
  verifyAdminToken,
} from "@/lib/adminSecurity";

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
      { error: "Sesión no iniciada", errorCode: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const verified = await verifyAdminToken(token);
  if (!verified.ok) {
    if (optional) {
      const res = NextResponse.json({ data: null }, { status: 200 });
      if (verified.status === 401) {
        clearAdminCookie(res);
      }
      return res;
    }

    const res = NextResponse.json(
      verified.payload || { error: verified.error, errorCode: verified.errorCode },
      { status: verified.status }
    );
    if (verified.status === 401) {
      clearAdminCookie(res);
    }
    return res;
  }

  return NextResponse.json(verified.payload, { status: 200 });
}
