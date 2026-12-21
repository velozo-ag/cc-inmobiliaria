"use client";

import { useEffect, useRef, useState } from "react";
import { PiPhoneCallLight, PiCheckLight, PiArrowClockwiseLight } from "react-icons/pi";

const endpoint = "/api/admin/proxy/admin/callbacks";
const dateFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  dateStyle: "short",
  timeStyle: "short",
});

export default function CallbacksTab({ onAuthExpired, onNotify, onCountsChange }) {
  const [contacted, setContacted] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const latest = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const response = await fetch(`${endpoint}?contacted=${contacted}&page=${page}`, {
          cache: "no-store", signal: controller.signal,
        });
        if (response.status === 401) return onAuthExpired();
        if (!response.ok) throw new Error();
        const { data, meta } = await response.json();
        if (controller.signal.aborted) return;
        if (!data.length && page > 1) {
          setPage(page - 1);
          return;
        }
        if (!contacted) {
          onCountsChange({ contactos: meta.total });
          if (page === 1) {
            const id = data[0]?.id ?? 0;
            if (latest.current !== null && id > latest.current) {
              onNotify({ type: "info", title: "Nueva solicitud de contacto" });
            }
            latest.current = id;
          }
        }
        setResult({ data, meta });
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        loading = false;
      }
    }
    load();
    const interval = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [contacted, page, refresh, onAuthExpired, onCountsChange, onNotify]);

  function navigate(nextContacted, nextPage) {
    setResult(null);
    setFailed(false);
    setPage(nextPage);
    setContacted(nextContacted);
    setRefresh(value => value + 1);
  }

  async function markContacted(id) {
    setSaving(id);
    try {
      const res = await fetch(`${endpoint}/${id}`, { method: "PATCH" });
      if (res.status === 401) return onAuthExpired();
      if (!res.ok) throw new Error();
      onNotify({ type: "success", title: "Marcado como contactado" });
      navigate(false, page);
    } catch {
      onNotify({ type: "error", title: "No se pudo actualizar el contacto" });
    } finally {
      setSaving(null);
    }
  }

  const button = "inline-flex min-h-11 items-center justify-center gap-2 px-3 text-sm font-semibold cursor-pointer disabled:opacity-50 hover:underline";
  return (
    <section aria-label="Solicitudes de contacto">
      <div className="flex flex-wrap items-center gap-1 mb-5">
        {["Pendientes", "Contactados"].map((label, index) => (
          <button type="button" key={label} aria-pressed={contacted === Boolean(index)}
            disabled={saving !== null}
            onClick={() => navigate(Boolean(index), 1)}
            className={`${button} aria-pressed:bg-[#121312] aria-pressed:text-white`}>
            {label}
          </button>
        ))}
        <button type="button" className={`${button} ml-auto`} disabled={saving !== null}
          onClick={() => navigate(contacted, page)} aria-label="Actualizar contactos">
          <PiArrowClockwiseLight size={20} />
        </button>
      </div>
      {failed && <p role="alert">No se pudieron actualizar los contactos. Volvé a intentar.</p>}
      {!result && !failed && <p role="status">Cargando contactos...</p>}
      {result && (
        <>
          <p className="text-sm mb-3 tabular-nums">{contacted ? "Contactados" : "Pendientes"} ({result.meta.total})</p>
          <ul className="divide-y divide-[#D5D0C5] border-y border-[#D5D0C5]">
            {result.data.map(entry => (
              <li key={entry.id} className="flex flex-wrap gap-4 items-center justify-between py-5">
                <div className="space-y-1">
                  <a className="inline-flex gap-2 items-center text-lg font-semibold tabular-nums hover:underline"
                    href={`tel:${entry.phone}`}>
                    <PiPhoneCallLight size={22} /> {entry.phone}
                  </a>
                  <p className="text-xs text-[#5A5852]">
                    {entry.source === "portada" ? "Portada" : "Nosotros"} · {dateFormat.format(new Date(entry.created_at))}
                  </p>
                </div>
                {entry.contacted_at ? (
                  <span className="text-sm">Contactado el {dateFormat.format(new Date(entry.contacted_at))}</span>
                ) : (
                  <button type="button" disabled={saving !== null} onClick={() => markContacted(entry.id)}
                    className={`${button} border border-[#D5D0C5]`}>
                    <PiCheckLight size={18} /> {saving === entry.id ? "Guardando..." : "Marcar como contactado"}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {result.meta.total > result.meta.limit && (
            <div className="mt-4 flex items-center justify-between">
              <button className={button} disabled={page <= 1 || saving !== null} onClick={() => navigate(contacted, page - 1)}>Anterior</button>
              <span>{page} / {Math.ceil(result.meta.total / result.meta.limit)}</span>
              <button className={button} disabled={page * result.meta.limit >= result.meta.total || saving !== null}
                onClick={() => navigate(contacted, page + 1)}>Siguiente</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
