import { NextResponse } from "next/server";
import { clearAdminCookie, isSameOriginMutation } from "@/lib/adminSecurity";

export async function POST(req) {
  if (!isSameOriginMutation(req)) {
    return NextResponse.json(
      { error: "Origen no permitido", errorCode: "FORBIDDEN" },
      { status: 403 }
    );
  }
  const response = NextResponse.json({ data: { ok: true } }, { status: 200 });
  return clearAdminCookie(response);
}
