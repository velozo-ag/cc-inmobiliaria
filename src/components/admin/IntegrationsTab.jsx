"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  PiArrowLeftLight,
  PiArrowRightLight,
  PiArrowsClockwiseLight,
  PiCheckCircleLight,
  PiCheckLight,
  PiEyeLight,
  PiEyeSlashLight,
  PiGearSixLight,
  PiPlugLight,
  PiShieldCheckLight,
  PiWarningLight,
} from "react-icons/pi";

const CIC_BASE = "/api/admin/proxy/admin/integrations/cic";

const WIZARD_STEPS = [
  { id: 1, label: "Credenciales" },
  { id: 2, label: "Verificar conexión" },
  { id: 3, label: "Confirmación" },
];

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

function resolveInitialWizardStep(data) {
  if (!data?.configured) return 1;
  if (!data?.last_verified_at && data?.enabled) return 2;
  return null;
}

export default function IntegrationsTab({ onAuthExpired, onNotify, userRole }) {
  const canEdit = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [stats, setStats] = useState(null);
  const [wizardStep, setWizardStep] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [provincia, setProvincia] = useState("Corrientes");
  const [localidad, setLocalidad] = useState("Corrientes");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const loadAll = useCallback(
    async ({ showSpinner = true, signal, syncWizard = false } = {}) => {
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
        if (syncWizard) {
          setWizardStep(resolveInitialWizardStep(data));
        }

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
    },
    [onAuthExpired]
  );

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      await loadAll({ showSpinner: false, signal: controller.signal, syncWizard: true });
    };
    run();
    return () => controller.abort();
  }, [loadAll]);

  async function saveConfig({ nextEnabled, requireToken = false, advanceToStep = null }) {
    if (!canEdit || saving) return false;
    if (requireToken && !token.trim() && !config?.configured) {
      setErrorMsg("Pegá tu token Bearer de Portal CIC para continuar.");
      return false;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(CIC_BASE, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: nextEnabled,
          token: token.trim(),
          default_provincia: provincia.trim() || "Corrientes",
          default_localidad: localidad.trim() || "Corrientes",
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return false;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || "No se pudo guardar la configuración.");
      }
      const saved = body?.data || null;
      setConfig(saved);
      setEnabled(Boolean(saved?.enabled));
      setToken("");
      setShowToken(false);
      setTestResult(null);
      if (advanceToStep !== null) {
        setWizardStep(advanceToStep);
      }
      onNotify?.({
        type: "success",
        title: "Configuración guardada",
        message: advanceToStep
          ? "Token guardado de forma segura. Ahora verificá la conexión."
          : "La integración con Portal CIC quedó actualizada.",
      });
      return true;
    } catch (err) {
      const message = err?.message || "Error al guardar la configuración.";
      setErrorMsg(message);
      onNotify?.({ type: "error", title: "No se pudo guardar", message });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleWizardStep1Submit(event) {
    event.preventDefault();
    await saveConfig({ nextEnabled: true, requireToken: true, advanceToStep: 2 });
  }

  async function handleSettingsSubmit(event) {
    event.preventDefault();
    const ok = await saveConfig({ nextEnabled: enabled, requireToken: false });
    if (ok) {
      setShowSettings(false);
      loadAll({ showSpinner: false });
    }
  }

  async function handleTest({ advanceOnSuccess = false } = {}) {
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
      if (advanceOnSuccess) {
        setWizardStep(3);
      }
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

  function handleFinishWizard() {
    setWizardStep(null);
    setShowSettings(false);
    loadAll({ showSpinner: false });
  }

  if (loading) {
    return <p role="status" className="text-sm text-[#5A5852]">Cargando integración con Portal CIC...</p>;
  }

  if (!config?.configured && !canEdit) {
    return (
      <section aria-label="Integración Portal CIC" className="max-w-2xl border-t border-[#D5D0C5] pt-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <PiPlugLight size={22} className="text-[#A80038]" />
          <h2 className="text-xl font-semibold tracking-tight text-[#121312]">
            Portal Cámara Inmobiliaria de Corrientes
          </h2>
        </div>
        <p className="text-sm text-[#5A5852]">
          Esta integración todavía no fue configurada. Un usuario administrador debe completar el asistente inicial con el token de Portal CIC.
        </p>
      </section>
    );
  }

  if (wizardStep !== null && canEdit) {
    return (
      <section aria-label="Asistente de conexión Portal CIC" className="max-w-2xl space-y-6">
        <div className="border-t border-[#D5D0C5] pt-6 space-y-2">
          <div className="flex items-center gap-2.5">
            <PiPlugLight size={22} className="text-[#A80038]" />
            <h2 className="text-xl font-semibold tracking-tight text-[#121312]">
              Conectar Portal CIC
            </h2>
          </div>
          <p className="text-sm text-[#5A5852]">
            Completá estos pasos una sola vez. Después, esta sección abrirá directamente con el estado y las estadísticas de tus publicaciones.
          </p>
        </div>

        <ol className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-[#D5D0C5] py-3.5 text-xs font-semibold uppercase tracking-wider">
          {WIZARD_STEPS.map((step) => {
            const isCurrent = step.id === wizardStep;
            const isDone = step.id < wizardStep;
            return (
              <li
                key={step.id}
                aria-current={isCurrent ? "step" : undefined}
                className={`inline-flex items-center gap-2 ${
                  isCurrent
                    ? "text-[#A80038]"
                    : isDone
                      ? "text-[#121312]"
                      : "text-[#5A5852]/70"
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center border text-[11px] tabular-nums ${
                    isCurrent
                      ? "border-[#A80038] bg-[#A80038] text-white"
                      : isDone
                        ? "border-[#121312] bg-[#121312] text-white"
                        : "border-[#D5D0C5] text-[#5A5852]"
                  }`}
                >
                  {isDone ? <PiCheckLight size={12} /> : step.id}
                </span>
                <span>{step.label}</span>
              </li>
            );
          })}
        </ol>

        {config && !config.encryption_ready && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">INTEGRATION_ENC_KEY</span> en el entorno del servidor para almacenar el token cifrado de forma segura.
            </p>
          </div>
        )}

        {config && !config.media_base_ready && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A37C32] bg-[#FBF3DB] px-4 py-3 text-sm text-[#825F1E]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">PUBLIC_MEDIA_BASE_URL</span> con una URL HTTPS pública en el servidor para que Portal CIC pueda descargar las fotos locales.
            </p>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
        )}

        {wizardStep === 1 && (
          <form onSubmit={handleWizardStep1Submit} className="space-y-5">
            <div>
              <label htmlFor="cic-wizard-token" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                Token Bearer de Portal CIC
              </label>
              <div className="relative">
                <input
                  id="cic-wizard-token"
                  type={showToken ? "text" : "password"}
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  disabled={saving}
                  placeholder={
                    config?.configured
                      ? `Token guardado (${config.token_hint}). Dejar vacío para conservar.`
                      : "Pegá el token generado en Integraciones de Portal CIC"
                  }
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 pr-11 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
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
              <p className="mt-2 flex items-center gap-1.5 text-xs text-[#5A5852]">
                <PiShieldCheckLight size={15} className="shrink-0" />
                Se guarda cifrado en MySQL con AES-256-GCM y nunca vuelve a mostrarse en texto plano.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cic-wizard-provincia" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                  Provincia por defecto
                </label>
                <input
                  id="cic-wizard-provincia"
                  type="text"
                  value={provincia}
                  onChange={(e) => setProvincia(e.target.value)}
                  disabled={saving}
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
                />
              </div>
              <div>
                <label htmlFor="cic-wizard-localidad" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                  Localidad por defecto
                </label>
                <input
                  id="cic-wizard-localidad"
                  type="text"
                  value={localidad}
                  onChange={(e) => setLocalidad(e.target.value)}
                  disabled={saving}
                  className="w-full h-11 border border-[#D5D0C5] bg-white px-3 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 items-center gap-2 bg-[#A80038] px-6 text-sm font-semibold text-white hover:bg-[#7F002A] disabled:opacity-60 cursor-pointer"
              >
                <span>{saving ? "Guardando..." : "Guardar y continuar"}</span>
                <PiArrowRightLight size={16} />
              </button>
              {config?.configured && (
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="inline-flex h-11 items-center border border-[#D5D0C5] bg-white px-4 text-sm font-medium text-[#5A5852] hover:border-[#121312] hover:text-[#121312] cursor-pointer"
                >
                  Ir a verificación
                </button>
              )}
            </div>
          </form>
        )}

        {wizardStep === 2 && (
          <div className="space-y-5">
            <div className="space-y-2 text-sm text-[#5A5852]">
              <p className="text-[#121312] font-medium">
                Token guardado ({config?.token_hint || "cargado"}).
              </p>
              <p>
                Esta prueba consulta <span className="font-semibold text-[#121312]">GET /catalogos</span> en Portal CIC. Es de solo lectura y no crea ni modifica ninguna propiedad.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={testing}
                onClick={() => handleTest({ advanceOnSuccess: true })}
                className="inline-flex h-11 items-center gap-2 bg-[#A80038] px-6 text-sm font-semibold text-white hover:bg-[#7F002A] disabled:opacity-60 cursor-pointer"
              >
                <PiCheckCircleLight size={18} />
                <span>{testing ? "Verificando conexión..." : "Probar conexión"}</span>
              </button>
              <button
                type="button"
                disabled={testing}
                onClick={() => {
                  setErrorMsg("");
                  setWizardStep(1);
                }}
                className="inline-flex h-11 items-center gap-2 border border-[#D5D0C5] bg-white px-4 text-sm font-medium text-[#121312] hover:border-[#121312] disabled:opacity-50 cursor-pointer"
              >
                <PiArrowLeftLight size={16} />
                <span>Volver al paso 1</span>
              </button>
            </div>
          </div>
        )}

        {wizardStep === 3 && (
          <div className="space-y-6">
            <div role="status" className="flex items-start gap-3 border-l-2 border-[#121312] bg-[#ECE8DF] px-4 py-4 text-sm text-[#121312]">
              <PiCheckCircleLight size={20} className="shrink-0 mt-0.5 text-[#121312]" />
              <div className="space-y-1.5">
                <p className="font-semibold">Conexión con Portal CIC verificada correctamente.</p>
                {testResult && (
                  <p className="text-[#5A5852] tabular-nums">
                    Catálogos disponibles: {testResult.localidades} localidades, {testResult.tipos} tipos y {testResult.operaciones} operaciones.
                  </p>
                )}
              </div>
            </div>

            <p className="text-sm text-[#5A5852]">
              La sincronización es <strong className="text-[#121312]">100% manual</strong>. Ningún guardado o edición en Inmuebles envía datos automáticamente; cuando quieras publicar o enviar un borrador, hacelo desde el botón <strong className="text-[#121312]">CIC</strong> de cada inmueble.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleFinishWizard}
                className="inline-flex h-11 items-center gap-2 bg-[#A80038] px-6 text-sm font-semibold text-white hover:bg-[#7F002A] cursor-pointer"
              >
                <span>Ver panel de la integración</span>
                <PiArrowRightLight size={16} />
              </button>
              <Link
                href="/admin/inmuebles"
                className="inline-flex h-11 items-center border border-[#121312] bg-transparent px-5 text-sm font-semibold text-[#121312] hover:bg-[#121312] hover:text-white"
              >
                Ir a Inmuebles
              </Link>
            </div>
          </div>
        )}
      </section>
    );
  }

  const statusLabel = !config?.enabled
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
      <div className="border-t border-[#D5D0C5] pt-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <PiPlugLight size={22} className="text-[#A80038]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#121312]">
                Portal Cámara Inmobiliaria de Corrientes
              </h2>
              <span className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider border ${statusBadgeClass}`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#5A5852] tabular-nums">
              {config?.token_hint ? `Token ${config.token_hint}` : "Token configurado"}
              {formatSafeDate(config?.last_verified_at)
                ? ` / Verificado: ${formatSafeDate(config.last_verified_at)}`
                : ""}
              {" / Sincronización manual (CC -> CIC)"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/inmuebles"
              className="inline-flex h-9 items-center bg-[#A80038] px-4 text-xs font-semibold text-white hover:bg-[#7F002A]"
            >
              Ir a Inmuebles
            </Link>
            {canEdit && (
              <>
                <button
                  type="button"
                  disabled={testing}
                  onClick={() => handleTest()}
                  className="inline-flex h-9 items-center border border-[#121312] bg-white px-3.5 text-xs font-semibold text-[#121312] hover:bg-[#121312] hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {testing ? "Probando..." : "Probar conexión"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setShowSettings((v) => !v);
                  }}
                  aria-expanded={showSettings}
                  className="inline-flex h-9 items-center gap-1.5 border border-[#D5D0C5] bg-white px-3.5 text-xs font-medium text-[#121312] hover:border-[#121312] cursor-pointer"
                >
                  <PiGearSixLight size={15} />
                  <span>Configuración</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => loadAll()}
              className="inline-flex h-9 w-9 items-center justify-center border border-[#D5D0C5] bg-white text-[#121312] hover:border-[#121312] cursor-pointer"
              aria-label="Actualizar estado y estadísticas CIC"
            >
              <PiArrowsClockwiseLight size={17} />
            </button>
          </div>
        </div>

        {config && !config.encryption_ready && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">INTEGRATION_ENC_KEY</span> en el entorno del servidor para almacenar el token cifrado de forma segura.
            </p>
          </div>
        )}

        {config && !config.media_base_ready && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A37C32] bg-[#FBF3DB] px-4 py-3 text-sm text-[#825F1E]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>
              Falta configurar <span className="font-semibold">PUBLIC_MEDIA_BASE_URL</span> con una URL HTTPS pública en el servidor para que Portal CIC pueda descargar las fotos locales.
            </p>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
        )}

        {config?.last_error && !errorMsg && (
          <div role="alert" className="flex items-start gap-3 border-l-2 border-[#A80038] bg-[#FCE7EE] px-4 py-3 text-sm text-[#7F002A]">
            <PiWarningLight size={18} className="shrink-0 mt-0.5" />
            <p>Último error registrado: {config.last_error}</p>
          </div>
        )}

        {testResult && (
          <div role="status" className="flex items-start gap-3 border-l-2 border-[#121312] bg-[#ECE8DF] px-4 py-3 text-sm text-[#121312]">
            <PiCheckCircleLight size={18} className="shrink-0 mt-0.5 text-[#121312]" />
            <p className="tabular-nums">
              Conexión correcta: {testResult.localidades} localidades, {testResult.tipos} tipos y {testResult.operaciones} operaciones disponibles en Portal CIC.
            </p>
          </div>
        )}

        {showSettings && canEdit && (
          <form onSubmit={handleSettingsSubmit} className="space-y-5 border-t border-[#D5D0C5] pt-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="cic-token" className="block text-xs font-semibold uppercase tracking-wider text-[#5A5852] mb-2">
                  Rotar token Bearer (opcional)
                </label>
                <div className="relative">
                  <input
                    id="cic-token"
                    type={showToken ? "text" : "password"}
                    autoComplete="off"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    disabled={saving}
                    placeholder={`Token guardado (${config?.token_hint || "activo"}). Dejar vacío para conservar.`}
                    className="w-full h-11 border border-[#D5D0C5] bg-white px-3 pr-11 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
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
                  Cifrado AES-256-GCM en MySQL; nunca vuelve en texto plano.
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
                    disabled={saving}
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
                    disabled={saving}
                    className="w-full h-11 border border-[#D5D0C5] bg-white px-3 text-sm text-[#121312] focus:border-[#121312] focus:outline-none disabled:bg-[#ECE8DF]"
                  />
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#121312] cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                disabled={saving}
                className="h-4 w-4 accent-[#A80038]"
              />
              Habilitar envíos manuales a Portal CIC
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center bg-[#A80038] px-5 text-xs font-semibold text-white hover:bg-[#7F002A] disabled:opacity-60 cursor-pointer"
              >
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setToken("");
                  setShowToken(false);
                  setEnabled(Boolean(config?.enabled));
                  setProvincia(config?.default_provincia || "Corrientes");
                  setLocalidad(config?.default_localidad || "Corrientes");
                  setShowSettings(false);
                }}
                className="inline-flex h-10 items-center border border-[#D5D0C5] bg-white px-4 text-xs font-medium text-[#5A5852] hover:border-[#121312] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>

      {stats && (
        <div className="border-t border-[#D5D0C5] pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h3 className="text-base font-semibold text-[#121312]">Estado de publicaciones y estadísticas CIC</h3>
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
