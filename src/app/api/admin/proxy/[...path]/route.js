import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getApiInternalBaseUrl } from "@/lib/api";

const ADMIN_COOKIE_NAME = "cc_admin_token";

async function proxyRequest(req, context) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { error: "No autorizado", errorCode: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const resolvedParams = await context.params;
  const segments = Array.isArray(resolvedParams?.path) ? resolvedParams.path : [];
  const joinedPath = segments.map((s) => encodeURIComponent(s)).join("/");
  const search = req.nextUrl.search || "";
  const targetUrl = `${getApiInternalBaseUrl()}/api/v1/${joinedPath}${search}`;

  const forwardHeaders = new Headers();
  forwardHeaders.set("Authorization", `Bearer ${token}`);

  const contentType = req.headers.get("content-type");
  if (contentType) {
    forwardHeaders.set("Content-Type", contentType);
  }

  const fetchOptions = {
    method: req.method,
    headers: forwardHeaders,
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    const bodyBuffer = await req.arrayBuffer();
    if (bodyBuffer.byteLength > 0) {
      fetchOptions.body = bodyBuffer;
    }
  }

  let backendRes = null;
  let responseBuffer = null;
  try {
    backendRes = await fetch(targetUrl, fetchOptions);
    responseBuffer = await backendRes.arrayBuffer();
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con la API backend", errorCode: "BAD_GATEWAY" },
      { status: 502 }
    );
  }

  const resHeaders = new Headers();
  const resContentType = backendRes.headers.get("content-type");
  if (resContentType) {
    resHeaders.set("Content-Type", resContentType);
  }

  return new NextResponse(responseBuffer, {
    status: backendRes.status,
    headers: resHeaders,
  });
}

export async function GET(req, context) {
  return proxyRequest(req, context);
}

export async function POST(req, context) {
  return proxyRequest(req, context);
}

export async function PUT(req, context) {
  return proxyRequest(req, context);
}

export async function PATCH(req, context) {
  return proxyRequest(req, context);
}

export async function DELETE(req, context) {
  return proxyRequest(req, context);
}
