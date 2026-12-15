import { NextResponse } from "next/server";
import { requireVerifiedAdminSession } from "@/lib/adminSecurity";

const ALLOWED_MAPS_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "google.com",
  "www.google.com",
  "maps.google.com",
  "google.com.ar",
  "www.google.com.ar",
  "consent.google.com",
]);

function isSafeMapsUrl(parsedUrl) {
  if (!parsedUrl || parsedUrl.protocol !== "https:") return false;
  if (parsedUrl.username || parsedUrl.password) return false;
  const host = parsedUrl.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "::1" ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.includes(":")
  ) {
    return false;
  }
  return ALLOWED_MAPS_HOSTS.has(host);
}

async function resolveGoogleMapsUrlSafely(initialParsedUrl) {
  let currentUrl = initialParsedUrl;
  const maxRedirects = 4;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!isSafeMapsUrl(currentUrl)) {
      throw new Error("Destino de redireccion no permitido");
    }

    const res = await fetch(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(6500),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      },
      cache: "no-store",
    });

    res.body?.cancel?.().catch(() => null);

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) {
        return currentUrl.toString();
      }
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    return res.url || currentUrl.toString();
  }

  return currentUrl.toString();
}

function roundCoord(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Number(num.toFixed(6));
}

function isValidCoords(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function extractCoordsFromText(raw) {
  if (!raw || typeof raw !== "string") return null;
  const text = raw.trim();

  const directMatch = text.match(/^\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/);
  if (directMatch) {
    const lat = roundCoord(directMatch[1]);
    const lng = roundCoord(directMatch[2]);
    if (isValidCoords(lat, lng)) return { lat, lng };
  }

  const bangMatch = text.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (bangMatch) {
    const lat = roundCoord(bangMatch[1]);
    const lng = roundCoord(bangMatch[2]);
    if (isValidCoords(lat, lng)) return { lat, lng };
  }

  const atMatch = text.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (atMatch) {
    const lat = roundCoord(atMatch[1]);
    const lng = roundCoord(atMatch[2]);
    if (isValidCoords(lat, lng)) return { lat, lng };
  }

  const queryMatch = text.match(/[?&](?:q|ll|query|center)=(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i);
  if (queryMatch) {
    const lat = roundCoord(queryMatch[1]);
    const lng = roundCoord(queryMatch[2]);
    if (isValidCoords(lat, lng)) return { lat, lng };
  }

  const searchPathMatch = text.match(/\/search\/(-?\d{1,2}\.\d+),\+?(-?\d{1,3}\.\d+)/i);
  if (searchPathMatch) {
    const lat = roundCoord(searchPathMatch[1]);
    const lng = roundCoord(searchPathMatch[2]);
    if (isValidCoords(lat, lng)) return { lat, lng };
  }

  return null;
}

function extractPlaceNameFromMapsUrl(url) {
  const match = url.match(/\/place\/([^/@?]+)/i);
  if (!match || !match[1]) return "";
  try {
    return decodeURIComponent(match[1].replace(/\+/g, " ")).trim();
  } catch {
    return "";
  }
}

function formatNominatimPlace(item, fallbackCoords = null) {
  const addr = item?.address || {};
  const road = addr.road || addr.pedestrian || addr.footway || addr.path || "";
  const houseNumber = addr.house_number || "";
  const street = [road, houseNumber].filter(Boolean).join(" ").trim();
  const neighborhood =
    addr.neighbourhood || addr.suburb || addr.quarter || addr.city_district || "";
  const city =
    addr.city || addr.town || addr.village || addr.municipality || "Corrientes Capital";

  const mainLine = street || item?.name || neighborhood || "";
  const fullAddress = [mainLine, neighborhood && neighborhood !== mainLine ? neighborhood : "", city]
    .filter(Boolean)
    .join(", ");

  const lat = roundCoord(item?.lat ?? fallbackCoords?.lat);
  const lng = roundCoord(item?.lon ?? fallbackCoords?.lng);

  return {
    lat,
    lng,
    address: fullAddress || item?.display_name || "",
    street_label: mainLine || neighborhood || "",
    neighborhood,
    city,
    display_name: item?.display_name || fullAddress || "",
  };
}

async function nominatimReverse(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lng)}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "CCInmobiliariaAdmin/1.0 (https://ccinmobiliaria.com.ar)",
      "Accept-Language": "es",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(6500),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

async function nominatimSearch(query) {
  const trimmed = (query || "").trim();
  if (!trimmed) return [];

  const runSearch = async (qStr) => {
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=ar&limit=5&viewbox=-58.92,-27.43,-58.74,-27.55&q=${encodeURIComponent(
      qStr
    )}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "CCInmobiliariaAdmin/1.0 (https://ccinmobiliaria.com.ar)",
        "Accept-Language": "es",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6500),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => null);
    return Array.isArray(data) ? data : [];
  };

  let results = await runSearch(trimmed);
  if (results.length === 0 && !/corrientes/i.test(trimmed)) {
    results = await runSearch(`${trimmed}, Corrientes, Argentina`);
  }

  return results.map((item) => formatNominatimPlace(item));
}

export async function GET(request) {
  const auth = await requireVerifiedAdminSession();
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get("mode") || "").trim().toLowerCase();

  if (mode === "reverse") {
    const lat = roundCoord(searchParams.get("lat"));
    const lng = roundCoord(searchParams.get("lng"));
    if (!isValidCoords(lat, lng)) {
      return NextResponse.json(
        { error: "Coordenadas invalidas" },
        { status: 400 }
      );
    }

    try {
      const place = await nominatimReverse(lat, lng);
      if (!place) {
        return NextResponse.json({
          data: {
            lat,
            lng,
            address: "",
            street_label: "",
            neighborhood: "",
            city: "Corrientes Capital",
            display_name: `${lat}, ${lng}`,
          },
        });
      }
      return NextResponse.json({
        data: formatNominatimPlace(place, { lat, lng }),
      });
    } catch {
      return NextResponse.json(
        { error: "No se pudo consultar el servicio de direcciones" },
        { status: 502 }
      );
    }
  }

  if (mode === "search") {
    const q = (searchParams.get("q") || "").trim();
    if (q.length < 3) {
      return NextResponse.json(
        { error: "Ingresa al menos 3 caracteres para buscar" },
        { status: 400 }
      );
    }
    try {
      const list = await nominatimSearch(q);
      return NextResponse.json({ data: list });
    } catch {
      return NextResponse.json(
        { error: "No se pudo consultar el buscador de direcciones" },
        { status: 502 }
      );
    }
  }

  if (mode === "resolve-maps") {
    const rawUrl = (searchParams.get("url") || "").trim();
    if (!rawUrl) {
      return NextResponse.json(
        { error: "Pega un enlace de Google Maps o coordenadas" },
        { status: 400 }
      );
    }

    let coords = extractCoordsFromText(rawUrl);
    let resolvedUrl = rawUrl;

    if (!coords) {
      let parsedUrl = null;
      try {
        parsedUrl = new URL(rawUrl);
      } catch {
        return NextResponse.json(
          { error: "El texto no parece un enlace valido ni coordenadas (-27.47, -58.82)" },
          { status: 400 }
        );
      }

      if (!isSafeMapsUrl(parsedUrl)) {
        return NextResponse.json(
          { error: "Solo se admiten enlaces oficiales de Google Maps (https)" },
          { status: 400 }
        );
      }

      try {
        resolvedUrl = await resolveGoogleMapsUrlSafely(parsedUrl);
        coords = extractCoordsFromText(resolvedUrl);
      } catch {
        return NextResponse.json(
          { error: "No se pudo expandir el enlace acortado de Google Maps" },
          { status: 502 }
        );
      }
    }

    if (!coords) {
      const placeName = extractPlaceNameFromMapsUrl(resolvedUrl);
      if (placeName) {
        const candidates = await nominatimSearch(placeName).catch(() => []);
        if (candidates.length > 0) {
          return NextResponse.json({ data: candidates[0] });
        }
      }
      return NextResponse.json(
        {
          error:
            "No pudimos extraer latitud y longitud de ese enlace. Proba copiar la URL completa desde la barra del navegador o busca la calle manualmente.",
        },
        { status: 422 }
      );
    }

    const place = await nominatimReverse(coords.lat, coords.lng).catch(() => null);
    if (!place) {
      return NextResponse.json({
        data: {
          lat: coords.lat,
          lng: coords.lng,
          address: "",
          street_label: "",
          neighborhood: "",
          city: "Corrientes Capital",
          display_name: `${coords.lat}, ${coords.lng}`,
        },
      });
    }

    return NextResponse.json({
      data: formatNominatimPlace(place, coords),
    });
  }

  return NextResponse.json({ error: "Modo de consulta no soportado" }, { status: 400 });
}
