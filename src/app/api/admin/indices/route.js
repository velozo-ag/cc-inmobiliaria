import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "cc_admin_token";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function shiftDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export async function GET(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      { error: "Sesion no iniciada", errorCode: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const type = (searchParams.get("type") || "icl").trim().toLowerCase();
  const from = (searchParams.get("from") || "").trim();
  const to = (searchParams.get("to") || todayISO()).trim();

  if (!DATE_RE.test(from) || !DATE_RE.test(to)) {
    return NextResponse.json(
      { error: "Indica fechas validas (YYYY-MM-DD)" },
      { status: 400 }
    );
  }
  if (from > to) {
    return NextResponse.json(
      { error: "La fecha inicial no puede ser posterior a la fecha final" },
      { status: 400 }
    );
  }

  if (type === "icl") {
    const queryFrom = shiftDays(from, -10);
    const url = `https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/40?desde=${encodeURIComponent(
      queryFrom
    )}&hasta=${encodeURIComponent(to)}&limit=1000`;

    try {
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "CCInmobiliariaAdmin/1.0",
        },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        return NextResponse.json(
          { error: "El servicio del BCRA devolvio un error al consultar el ICL" },
          { status: 502 }
        );
      }

      const rawList = payload?.results?.[0]?.detalle;
      if (!Array.isArray(rawList) || rawList.length === 0) {
        return NextResponse.json(
          { error: "No hay datos de ICL publicados por BCRA para ese rango" },
          { status: 404 }
        );
      }

      const sorted = rawList
        .filter((item) => item?.fecha && Number(item?.valor) > 0)
        .sort((a, b) => a.fecha.localeCompare(b.fecha));

      if (sorted.length === 0) {
        return NextResponse.json(
          { error: "La serie del BCRA no devolvio valores validos" },
          { status: 404 }
        );
      }

      let initial = sorted[0];
      for (const item of sorted) {
        if (item.fecha <= from) {
          initial = item;
        } else {
          break;
        }
      }

      let current = sorted[sorted.length - 1];
      for (let i = sorted.length - 1; i >= 0; i -= 1) {
        if (sorted[i].fecha <= to) {
          current = sorted[i];
          break;
        }
      }

      const variationPct = Number(
        (((Number(current.valor) / Number(initial.valor)) - 1) * 100).toFixed(2)
      );

      return NextResponse.json({
        data: {
          type: "ICL",
          source: "BCRA Oficial (Variable 40 - ICL)",
          initial_date: initial.fecha,
          initial_index: Number(initial.valor),
          current_date: current.fecha,
          current_index: Number(current.valor),
          variation_pct: variationPct,
        },
      });
    } catch {
      return NextResponse.json(
        { error: "No se pudo conectar con la API del BCRA" },
        { status: 502 }
      );
    }
  }

  if (type === "ipc") {
    try {
      const res = await fetch(
        "https://api.argentinadatos.com/v1/finanzas/indices/inflacion",
        {
          headers: {
            Accept: "application/json",
            "User-Agent": "CCInmobiliariaAdmin/1.0",
          },
          signal: AbortSignal.timeout(8000),
          cache: "no-store",
        }
      );

      const list = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(list) || list.length === 0) {
        return NextResponse.json(
          { error: "No se pudo obtener la serie de inflacion IPC" },
          { status: 502 }
        );
      }

      const sorted = list
        .filter((item) => item?.fecha && item?.valor !== undefined)
        .sort((a, b) => a.fecha.localeCompare(b.fecha));

      const rows = sorted.filter((item) => item.fecha >= from && item.fecha <= to);
      if (rows.length === 0) {
        const latest = sorted[sorted.length - 1];
        return NextResponse.json(
          {
            error: `Todavia no hay meses cerrados de IPC dentro de ese rango (ultimo mes publicado: ${latest.fecha.slice(
              0,
              7
            )}).`,
          },
          { status: 400 }
        );
      }

      let factor = 1;
      for (const m of rows) {
        factor *= 1 + Number(m.valor) / 100;
      }

      const currentIndex = Number((100 * factor).toFixed(2));
      const variationPct = Number(((factor - 1) * 100).toFixed(2));

      return NextResponse.json({
        data: {
          type: "IPC",
          source: "INDEC via ArgentinaDatos (IPC mensual acumulado)",
          initial_date: rows[0].fecha,
          current_date: rows[rows.length - 1].fecha,
          months_count: rows.length,
          initial_index: 100,
          current_index: currentIndex,
          variation_pct: variationPct,
        },
      });
    } catch {
      return NextResponse.json(
        { error: "No se pudo conectar con el servicio de IPC" },
        { status: 502 }
      );
    }
  }

  return NextResponse.json(
    { error: "Tipo de indice invalido (usa icl o ipc)" },
    { status: 400 }
  );
}
