import { NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "cc_admin_token";

export async function POST() {
  const response = NextResponse.json({ data: { ok: true } }, { status: 200 });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return response;
}
