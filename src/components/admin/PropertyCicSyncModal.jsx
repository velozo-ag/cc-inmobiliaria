"use client";

import { useEffect, useRef, useState } from "react";
import {
  PiArrowSquareOutLight,
  PiArrowsClockwiseLight,
  PiCheckLight,
  PiCloudArrowUpLight,
  PiPauseLight,
  PiPlugLight,
  PiTrashLight,
  PiWarningLight,
  PiXLight,
} from "react-icons/pi";

const MOTIVOS_BAJA = [
  { value: "pausa_temporal", label: "Pausa temporal (reactivable)" },
  { value: "vendida_propia", label: "Vendida por nosotros (definitiva)" },
  { value: "alquilada_propia", label: "Alquilada por nosotros (definitiva)" },
  { value: "vendida_por_colega", label: "Vendida por colega (definitiva)" },
  { value: "alquilada_por_colega", label: "Alquilada por colega (definitiva)" },
  { value: "retirada_por_propietario", label: "Retirada por el propietario (definitiva)" },
  { value: "datos_desactualizados", label: "Datos desactualizados (definitiva)" },
  { value: "error_de_carga", label: "Error de carga (definitiva)" },
  { value: "sin_motivo", label: "Sin motivo (definitiva)" },
  { value: "otro", label: "Otro (definitiva)" },
];

const CIC_STATUS_LABELS = {
  publicada: "Publicada",
  borrador: "Borrador",
  pausada: "Pausada",
  baja: "De baja",
};

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  dateStyle: "short",
  timeStyle: "short",
});

function formatSafeDate(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return dateFormat.format(parsed);
}

function isSafeExternalHttpsUrl(raw) {
  return typeof raw === "string" && /^https:\/\//i.test(raw.trim());
}

function buildOperationCards(property, syncRows) {
  const map = new Map();
  for (const row of syncRows || []) {
    map.set(row.operation, row);
  }
  const cards = [];
  if (property.for_sale || map.has("venta")) {
    cards.push({
      operation: "venta",
      label: property.for_sale ? "Publicación de Venta en CIC" : "Venta en CIC (desactivada localmente)",
      activeLocal: Boolean(property.for_sale),
      sync: map.get("venta") || null,
    });
  }
  if (property.for_rent || map.has("alquiler")) {
    cards.push({
      operation: "alquiler",
      label: property.for_rent ? "Publicación de Alquiler en CIC" : "Alquiler en CIC (desactivado localmente)",
      activeLocal: Boolean(property.for_rent),
      sync: map.get("alquiler") || null,
    });
  }
  return cards;
}

export default function PropertyCicSyncModal({
  property,
  onClose,
  onSynced,
  onAuthExpired,
  onNotify,
}) {
  const [syncRows, setSyncRows] = useState(property?.cic_sync || []);
  const syncRowsRef = useRef(syncRows);
  const [busyKey, setBusyKey] = useState("");
  const [removeOp, setRemoveOp] = useState(null);
  const [motivoBaja, setMotivoBaja] = useState("pausa_temporal");
  const [opErrors, setOpErrors] = useState({});
  const [opWarnings, setOpWarnings] = useState({});

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        if (busyKey !== "") return;
        if (removeOp) {
          setRemoveOp(null);
        } else {
          onClose?.();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busyKey, onClose, removeOp]);

  if (!property) return null;

  const isDual = Boolean(property.for_sale && property.for_rent);
  const cards = buildOperationCards(property, syncRows);

  function mergeSyncResult(result) {
    const next = syncRowsRef.current.filter((row) => row.operation !== result.operation);
    next.push(result);
    next.sort((a, b) => a.operation.localeCompare(b.operation));
    syncRowsRef.current = next;
    setSyncRows(next);
    onSynced?.(property.id, next);
  }

  async function handleSync(operation, { publish = false, forceOverwrite = false } = {}) {
    const key = `${operation}:${publish ? "pub" : "draft"}`;
    setBusyKey(key);
    setOpErrors((prev) => ({ ...prev, [operation]: null }));
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${property.id}/cic/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation,
          publish,
          force_overwrite: forceOverwrite,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detailLines = body?.details
          ? Object.entries(body.details)
              .map(([k, msgs]) => `${k}: ${Array.isArray(msgs) ? msgs.join(", ") : msgs}`)
              .join(" | ")
          : "";
        const retryNote = body?.retryAfter > 0 ? ` Esperá ${body.retryAfter} segundos antes de volver a intentar.` : "";
        const baseError = body?.error || "No se pudo sincronizar con Portal CIC.";
        const composedError = (detailLines ? `${baseError} (${detailLines})` : baseError) + retryNote;
        setOpErrors((prev) => ({
          ...prev,
          [operation]: {
            code: body?.errorCode || "",
            message: composedError,
          },
        }));
        const existingRow = syncRowsRef.current.find((row) => row.operation === operation);
        if (existingRow && res.status !== 400) {
          mergeSyncResult({
            ...existingRow,
            sync_status: body?.errorCode === "CIC_CONFLICT" ? "conflict" : "error",
            last_error: composedError,
          });
        }
        onNotify?.({
          type: "error",
          title: `Error CIC (${operation})`,
          message: baseError + retryNote,
        });
        return;
      }
      const result = body?.data;
      if (result) {
        mergeSyncResult(result);
        setOpWarnings((prev) => ({ ...prev, [operation]: result.last_warnings || [] }));
      }
      onNotify?.({
        type: "success",
        title: `Sincronizado en CIC (${operation})`,
        message: result?.cic_status
          ? `Estado actual en portal: ${CIC_STATUS_LABELS[result.cic_status] || result.cic_status}.`
          : "Operación completada correctamente.",
      });
    } catch {
      setOpErrors((prev) => ({
        ...prev,
        [operation]: { code: "", message: "Error de red al comunicarse con el servidor." },
      }));
    } finally {
      setBusyKey("");
    }
  }

  async function handleStatusAction(operation, accion, extra = {}) {
    const key = `${operation}:${accion}`;
    setBusyKey(key);
    setOpErrors((prev) => ({ ...prev, [operation]: null }));
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${property.id}/cic/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation,
          accion,
          ...extra,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const retryNote = body?.retryAfter > 0 ? ` Esperá ${body.retryAfter} segundos antes de volver a intentar.` : "";
        const baseError = body?.error || "No se pudo cambiar el estado en Portal CIC.";
        const composedError = baseError + retryNote;
        setOpErrors((prev) => ({
          ...prev,
          [operation]: {
            code: body?.errorCode || "",
            message: composedError,
          },
        }));
        const existingRow = syncRowsRef.current.find((row) => row.operation === operation);
        if (existingRow && res.status !== 400) {
          mergeSyncResult({
            ...existingRow,
            sync_status: body?.errorCode === "CIC_CONFLICT" ? "conflict" : "error",
            last_error: composedError,
          });
        }
        onNotify?.({
          type: "error",
          title: `Error de estado CIC (${operation})`,
          message: (body?.error || "Revisá el estado actual de la publicación.") + retryNote,
        });
        return;
      }
      const result = body?.data;
      if (result) mergeSyncResult(result);
      setRemoveOp(null);
      onNotify?.({
        type: "success",
        title: `Estado CIC actualizado (${operation})`,
        message: result?.cic_status
          ? `Ahora figura como ${CIC_STATUS_LABELS[result.cic_status] || result.cic_status}.`
          : "Actualización aplicada.",
      });
    } catch {
      setOpErrors((prev) => ({
        ...prev,
        [operation]: { code: "", message: "Error de red al actualizar estado." },
      }));
    } finally {
      setBusyKey("");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cic-modal-title"
      onClick={(e) => {
        if (busyKey !== "") return;
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#F4F1EA] border border-[#121312] text-[#121312]">
        <div className="flex items-start justify-between gap-4 border-b border-[#D5D0C5] px-6 py-5">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A80038]">
              <PiPlugLight size={15} />
              Sincronización manual Portal CIC
            </p>
            <h2 id="cic-modal-title" className="text-lg font-semibold leading-snug">
              {property.title}
            </h2>
            <p className="text-xs text-[#5A5852]">
              {isDual
                ? "Esta propiedad tiene Venta y Alquiler activos. Podés sincronizar cada publicación de forma independiente."
                : "Los cambios se envían únicamente cuando pulsás un botón de esta ventana."}
            </p>
          </div>
          <button
            type="button"
            disabled={busyKey !== ""}
            onClick={onClose}
            aria-label="Cerrar ventana CIC"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-40 text-[#121312] cursor-pointer"
          >
            <PiXLight size={18} />
          </button>
        </div>

        <div className="divide-y divide-[#D5D0C5] px-6">
          {cards.length === 0 ? (
            <p className="py-6 text-sm text-[#5A5852]">
              Esta propiedad no tiene marcada ni Venta ni Alquiler para enviar a Portal CIC.
            </p>
          ) : (
            cards.map(({ operation, label, activeLocal, sync }) => {
              const cicStatus = sync?.cic_status || "";
              const isSynced = Boolean(sync?.cic_property_id);
              const localError = opErrors[operation];
              const persistedError = sync?.sync_status === "error" || sync?.sync_status === "conflict" ? sync?.last_error : "";
              const displayError = localError?.message || persistedError;
              const isConflict = localError?.code === "CIC_CONFLICT" || sync?.sync_status === "conflict";
              const warnings = opWarnings[operation] || sync?.last_warnings || [];
              const disabledBusy = busyKey !== "";

              return (
                <div key={operation} className="py-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#121312]">{label}</h3>
                      {sync?.origen_id && (
                        <p className="text-xs text-[#5A5852] tabular-nums">
                          Referencia CIC: {sync.origen_id}
                          {formatSafeDate(sync.last_synced_at) ? ` / Último envío: ${formatSafeDate(sync.last_synced_at)}` : ""}
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider border ${
                        cicStatus === "publicada"
                          ? "border-[#121312] bg-[#121312] text-white"
                          : cicStatus === "pausada" || cicStatus === "borrador"
                            ? "border-[#D5D0C5] bg-[#ECE8DF] text-[#5A5852]"
                            : isConflict || sync?.sync_status === "error"
                              ? "border-[#A80038] bg-[#FCE7EE] text-[#7F002A]"
                              : "border-[#D5D0C5] bg-white text-[#5A5852]"
                      }`}
                    >
                      {isConflict
                        ? "Conflicto"
                        : sync?.sync_status === "error" && !cicStatus
                          ? "Error"
                          : cicStatus
                            ? CIC_STATUS_LABELS[cicStatus] || cicStatus
                            : "Sin enviar"}
                    </span>
                  </div>

                  {displayError && (
                    <div role="alert" className="flex items-start gap-2.5 border-l-2 border-[#A80038] bg-[#FCE7EE] px-3 py-2.5 text-xs text-[#7F002A]">
                      <PiWarningLight size={16} className="shrink-0 mt-0.5" />
                      <div className="space-y-2">
                        <p>{displayError}</p>
                        {isConflict && activeLocal && isSynced && cicStatus !== "baja" && (
                          <button
                            type="button"
                            disabled={disabledBusy}
                            onClick={() => handleSync(operation, { publish: false, forceOverwrite: true })}
                            className="inline-flex h-8 items-center border border-[#A80038] bg-white px-3 text-[11px] font-semibold text-[#7F002A] hover:bg-[#A80038] hover:text-white cursor-pointer disabled:opacity-50"
                          >
                            Sobreescribir cambios del portal CIC
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {warnings.length > 0 && (
                    <ul className="border-l-2 border-[#A37C32] bg-[#FBF3DB] px-3 py-2 text-xs text-[#825F1E] space-y-1">
                      {warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {!isSynced && activeLocal && (
                      <>
                        <button
                          type="button"
                          disabled={disabledBusy}
                          onClick={() => handleSync(operation, { publish: false })}
                          className="inline-flex h-9 items-center gap-1.5 border border-[#121312] bg-white px-3.5 text-xs font-semibold text-[#121312] hover:bg-[#121312] hover:text-white disabled:opacity-50 cursor-pointer"
                        >
                          <PiCloudArrowUpLight size={15} />
                          {busyKey === `${operation}:draft` ? "Enviando..." : "Enviar como borrador"}
                        </button>
                        <button
                          type="button"
                          disabled={disabledBusy}
                          onClick={() => handleSync(operation, { publish: true })}
                          className="inline-flex h-9 items-center gap-1.5 bg-[#A80038] px-3.5 text-xs font-semibold text-white hover:bg-[#7F002A] disabled:opacity-50 cursor-pointer"
                        >
                          <PiCheckLight size={15} />
                          {busyKey === `${operation}:pub` ? "Publicando..." : "Publicar en CIC"}
                        </button>
                      </>
                    )}

                    {isSynced && activeLocal && cicStatus !== "baja" && (
                      <button
                        type="button"
                        disabled={disabledBusy}
                        onClick={() => handleSync(operation, { publish: false })}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#121312] bg-white px-3.5 text-xs font-semibold text-[#121312] hover:bg-[#121312] hover:text-white disabled:opacity-50 cursor-pointer"
                      >
                        <PiArrowsClockwiseLight size={15} />
                        {busyKey === `${operation}:draft` ? "Actualizando..." : "Actualizar datos en CIC"}
                      </button>
                    )}

                    {isSynced && (cicStatus === "borrador" || cicStatus === "pausada") && (
                      <button
                        type="button"
                        disabled={disabledBusy}
                        onClick={() => handleStatusAction(operation, "publicar")}
                        className="inline-flex h-9 items-center gap-1.5 bg-[#A80038] px-3.5 text-xs font-semibold text-white hover:bg-[#7F002A] disabled:opacity-50 cursor-pointer"
                      >
                        <PiCheckLight size={15} />
                        Publicar
                      </button>
                    )}

                    {isSynced && cicStatus === "publicada" && (
                      <button
                        type="button"
                        disabled={disabledBusy}
                        onClick={() => handleStatusAction(operation, "pausar")}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#D5D0C5] bg-white px-3.5 text-xs font-semibold text-[#121312] hover:border-[#121312] disabled:opacity-50 cursor-pointer"
                      >
                        <PiPauseLight size={15} />
                        Pausar
                      </button>
                    )}

                    {isSynced && cicStatus === "baja" && (
                      <button
                        type="button"
                        disabled={disabledBusy}
                        onClick={() => handleStatusAction(operation, "reactivar")}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#121312] bg-white px-3.5 text-xs font-semibold text-[#121312] hover:bg-[#121312] hover:text-white disabled:opacity-50 cursor-pointer"
                      >
                        <PiArrowsClockwiseLight size={15} />
                        Reactivar (si fue pausa temporal)
                      </button>
                    )}

                    {isSynced && cicStatus !== "baja" && (
                      <button
                        type="button"
                        disabled={disabledBusy}
                        onClick={() => {
                          setRemoveOp(operation);
                          setMotivoBaja("pausa_temporal");
                        }}
                        className="inline-flex h-9 items-center gap-1.5 border border-[#D5D0C5] bg-white px-3.5 text-xs font-medium text-[#5A5852] hover:border-[#A80038] hover:text-[#A80038] disabled:opacity-50 cursor-pointer"
                      >
                        <PiTrashLight size={15} />
                        Dar de baja
                      </button>
                    )}

                    {isSafeExternalHttpsUrl(sync?.cic_public_url) && (
                      <a
                        href={sync.cic_public_url.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 border border-[#D5D0C5] bg-white px-3 text-xs font-medium text-[#5A5852] hover:border-[#121312] hover:text-[#121312]"
                      >
                        <PiArrowSquareOutLight size={15} />
                        Ver en Portal CIC
                      </a>
                    )}
                  </div>

                  {removeOp === operation && (
                    <div className="border-t border-[#D5D0C5] pt-4 space-y-3">
                      <label htmlFor={`motivo-baja-${operation}`} className="block text-xs font-semibold text-[#121312]">
                        Motivo de baja en Portal CIC
                      </label>
                      <select
                        id={`motivo-baja-${operation}`}
                        value={motivoBaja}
                        onChange={(e) => setMotivoBaja(e.target.value)}
                        className="h-9 w-full border border-[#D5D0C5] bg-white px-3 text-xs text-[#121312] focus:border-[#A80038] focus:outline-none"
                      >
                        {MOTIVOS_BAJA.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      {motivoBaja !== "pausa_temporal" && (
                        <p className="text-xs text-[#7F002A]">
                          Atención: en Portal CIC, únicamente &quot;Pausa temporal&quot; permite reactivar el aviso luego. Los demás motivos cierran definitivamente la publicación.
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={disabledBusy}
                          onClick={() => handleStatusAction(operation, "dar_baja", { motivo_baja: motivoBaja })}
                          className="inline-flex h-9 items-center bg-[#A80038] px-4 text-xs font-semibold text-white hover:bg-[#7F002A] disabled:opacity-50 cursor-pointer"
                        >
                          {busyKey === `${operation}:dar_baja` ? "Procesando..." : "Confirmar baja en CIC"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRemoveOp(null)}
                          className="inline-flex h-9 items-center border border-[#D5D0C5] bg-white px-3 text-xs font-medium text-[#5A5852] hover:border-[#121312] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
