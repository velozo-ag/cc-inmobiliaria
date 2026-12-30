"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PiArrowsClockwiseLight,
  PiCheckCircleLight,
  PiEyeLight,
  PiEyeSlashLight,
  PiPlugLight,
  PiShieldCheckLight,
  PiWarningLight,
} from "react-icons/pi";

const CIC_BASE = "/api/admin/proxy/admin/integrations/cic";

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

export default function IntegrationsTab({ onAuthExpired, onNotify, userRole }) {
  const canEdit = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [stats, setStats] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [provincia, setProvincia] = useState("Corrientes");
  const [localidad, setLocalidad] = useState("Corrientes");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const loadAll = useCallback(async ({ showSpinner = true, signal } = {}) => {
    if (showSpinner) {
      setLoading(true);
      setErrorMsg("");
    }
    try {
      const cfgRes = await fetch(CIC_BASE, { cache: "no-store", signal });
      if (cfgRes.status === 401) {
        onAuthExpired?.();
        return;
      }
      if (!cfgRes.ok) {
        const body = await cfgRes.json().catch(() => ({}));
        throw new Error(body?.error || "No se pudo leer la configuración de integraciones.");
      }
      const cfgJson = await cfgRes.json();
      if (signal?.aborted) return;
      const data = cfgJson?.data || null;
      setConfig(data);
      setErrorMsg("");
      setEnabled(Boolean(data?.enabled));
      setProvincia(data?.default_provincia || "Corrientes");
      setLocalidad(data?.default_localidad || "Corrientes");

      const statsRes = await fetch(`${CIC_BASE}/stats`, { cache: "no-store", signal });
      if (statsRes.status === 401) {
        onAuthExpired?.();
        return;
      }
      if (signal?.aborted) return;
      if (statsRes.ok) {
        const statsJson = await statsRes.json();
        setStats(statsJson?.data || null);
      } else {
        setStats(null);
      }
    } catch (err) {
      if (signal?.aborted) return;
      setErrorMsg(err?.message || "No se pudo cargar la integración con Portal CIC.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [onAuthExpired]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      await loadAll({ showSpinner: false, signal: controller.signal });
    };
    run();
    return () => controller.abort();
  }, [loadAll]);

  async function handleSave(event) {
    event.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(CIC_BASE, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          token: token.trim(),
          default_provincia: provincia.trim() || "Corrientes",
          default_localidad: localidad.trim() || "Corrientes",
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "No se pudo guardar la configuración.");
      }
      setConfig(body?.data || null);
      setToken("");
      setShowToken(false);
      setTestResult(null);
      onNotify?.({
        type: "success",
        title: "Configuración guardada",
        message: "La integración con Portal CIC quedó actualizada.",
      });
    } catch (err) {
      const message = err?.message || "Error al guardar la configuración.";
      setErrorMsg(message);
      onNotify?.({ type: "error", title: "No se pudo guardar", message });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    if (!canEdit || testing) return;
    setTesting(true);
    setTestResult(null);
    setErrorMsg("");
    try {
      const res = await fetch(`${CIC_BASE}/test`, { method: "POST" });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "Portal CIC rechazó la prueba de conexión.");
      }
      const data = body?.data || {};
      setConfig(data.config || config);
      setTestResult({
        localidades: data.localidades ?? 0,
        tipos: data.tipos ?? 0,
        operaciones: data.operaciones ?? 0,
      });
      onNotify?.({
        type: "success",
        title: "Conexión verificada",
        message: "El token respondió correctamente ante /catalogos.",
      });
      loadAll({ showSpinner: false });
    } catch (err) {
      const message = err?.message || "No se pudo verificar la conexión.";
      setErrorMsg(message);
      onNotify?.({ type: "error", title: "Error de conexión CIC", message });
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return <p role="status" className="text-sm text-[#5A5852]">Cargando integración con Portal CIC...</p>;
  }

  const statusLabel = !config?.configured
    ? "Sin configurar"
    : !config?.enabled
      ? "Deshabilitada"
      : config?.last_error
        ? "Con error"
        : config?.last_verified_at
          ? "Conectada"
          : "Pendiente de prueba";

  const statusBadgeClass =
    statusLabel === "Conectada"
      ? "border-[#121312] bg-[#121312] text-white"
      : statusLabel === "Con error"
        ? "border-[#A80038] bg-[#FCE7EE] text-[#7F002A]"
        : "border-[#D5D0C5] bg-[#ECE8DF] text-[#5A5852]";

  return (
    <section aria-label="Integración Portal CIC" className="space-y-8 max-w-4xl">
      <div className="border-t border-[#D5D0C5] pt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <PiPlugLight size={22} className="text-[#A80038]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#121312]">
                Portal Cámara Inmobiliaria de Corrientes
              </h2>
            </div>
            <p className="text-sm text-[#5A5852] max-w-2xl">
              Sincronización 100% manual y unidireccional desde Inmuebles hacia el Portal CIC. Guardar, editar o borrar propiedades locales nunca dispara envíos automáticos.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center px-3 py-1 text-xs font-semibold uppercase tracking-wider border ${statusBadgeClass}`}>
              {statusLabel}
            </span>
            <button
              type="button"
              onClick={() => loadAll()}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#D5D0C5] text-[#121312] hover:border-[#121312] cursor-pointer"
              aria-label="Actualizar estado de integración"
            >
              <PiArrowsClockwiseLight size={18} />
            </button>
          </div>
        </div>

        {config && !config.encryption_ready && (
          <div role="alert" className="mt-5 flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">INTEGRATION_ENC_KEY</span> en el entorno del servidor para almacenar el token cifrado de forma segura.
            </p>
          </div>
        )}

        {config && !config.media_base_ready && (
          <div role="alert" className="mt-5 flex items-start gap-3 border-l-2 border-[#A37C32] bg-[#FBF3DB] px-4 py-3 text-sm text-[#825F1E]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">PUBLIC_MEDIA_BASE_URL</span> con una URL HTTPS pública en el servidor para que Portal CIC pueda descargar las fotos locales.
            </p>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="mt-5 flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
        )}

        {config?.last_error && !errorMsg && (
          <div role="alert" className="mt-5 flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>Último error registrado: {config.last_error}</p>
          </div>
        )}

        {testResult && (
          <div role="status" className="mt-5 flex items-start gap-3 border-l-2 border-[#121312] bg-[#ECE8DF] px-4 py-3 text-sm text-[#121312]">
            <PiCheckCircleLight size={18} className="shrink-0 mt-0.5 text-[#121312]" />
            <p className="tabular-nums">
              Conexión correcta: {testResult.localidades} localidades, {testResult.tipos} tipos y {testResult.operaciones} operaciones disponibles en Portal CIC.
            </p>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-5 border-t border-[#D5D0C5] pt-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="cic-token" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                Token Bearer de Portal CIC
              </label>
              <div className="relative">
                <input
                  id="cic-token"
                  type={showToken ? "text" : "password"}
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  disabled={!canEdit || saving}
                  placeholder={config?.configured ? `Token guardado (${config.token_hint}). Dejar vacío para conservar.` : "Pegá el token generado en Portal CIC"}
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 pr-11 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF] disabled:text-[#5A5852]"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="absolute inset-y-0 right-0 w-10 inline-flex items-center justify-center text-[#5A5852] hover:text-[#121312] cursor-pointer"
                  aria-label={showToken ? "Ocultar token" : "Mostrar token"}
                >
                  {showToken ? <PiEyeSlashLight size={18} /> : <PiEyeLight size={18} />}
                </button>
              </div>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#5A5852]">
                <PiShieldCheckLight size={15} className="shrink-0" />
                Se cifra en MySQL con AES-256-GCM y nunca vuelve en texto plano al navegador.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cic-provincia" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                  Provincia por defecto
                </label>
                <input
                  id="cic-provincia"
                  type="text"
                  value={provincia}
                  onChange={(e) => setProvincia(e.target.value)}
                  disabled={!canEdit || saving}
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
                />
              </div>
              <div>
                <label htmlFor="cic-localidad" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                  Localidad por defecto
                </label>
                <input
                  id="cic-localidad"
                  type="text"
                  value={localidad}
                  onChange={(e) => setLocalidad(e.target.value)}
                  disabled={!canEdit || saving}
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#D5D0C5] pt-4">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#121312] cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                disabled={!canEdit || saving}
                className="h-4 w-4 accent-[#A80038]"
              />
              Habilitar envíos manuales a Portal CIC
            </label>

            {formatSafeDate(config?.last_verified_at) && (
              <span className="text-xs text-[#5A5852] tabular-nums">
                Última verificación: {formatSafeDate(config.last_verified_at)}
              </span>
            )}
          </div>

          {canEdit ? (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center justify-center bg-[#A80038] px-6 text-sm font-semibold text-white hover:bg-[#7F002A] disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Guardando..." : "Guardar configuración"}
              </button>
              <button
                type="button"
                disabled={testing || !config?.configured}
                onClick={handleTest}
                className="inline-flex h-11 items-center justify-center border border-[#121312] bg-transparent px-5 text-sm font-semibold text-[#121312] hover:bg-[#121312] hover:text-white disabled:opacity-40 cursor-pointer"
              >
                {testing ? "Verificando..." : "Probar conexión"}
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#5A5852]">
              Solo un usuario administrador puede cargar o modificar el token de conexión.
            </p>
          )}
        </form>
      </div>

      {stats && (
        <div className="border-t border-[#D5D0C5] pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h3 className="text-base font-semibold text-[#121312]">Estado de publicaciones sincronizadas</h3>
            {stats.periodo_desde && stats.periodo_hasta && (
              <span className="text-xs text-[#5A5852] tabular-nums">
                Período CIC: {stats.periodo_desde} a {stats.periodo_hasta}
              </span>
            )}
          </div>

          {stats.remote_error && (
            <div role="alert" className="mb-4 flex items-start gap-2.5 border-l-2 border-[#A37C32] bg-[#FBF3DB] px-3 py-2.5 text-xs text-[#825F1E]">
              <PiWarningLight size={16} className="shrink-0 mt-0.5" />
              <p>Se muestran los conteos locales porque las métricas remotas de Portal CIC no estuvieron disponibles: {stats.remote_error}</p>
            </div>
          )}

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 border-y border-[#D5D0C5] py-5">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Publicadas</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.local_published ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Borradores</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.local_draft ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Pausadas</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.local_paused ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Errores / Conflictos</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#A80038] tabular-nums">
                {(stats.local_errors ?? 0) + (stats.local_conflicts ?? 0)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Vistas CIC</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.total_vistas ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Sesiones CIC</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.total_sesiones ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Consultas CIC</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.total_consultas ?? 0}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[#5A5852]">Avisos con datos</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#121312] tabular-nums">{stats.remote_count ?? 0}</dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
