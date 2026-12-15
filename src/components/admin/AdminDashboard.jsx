"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  PiArrowLeftLight,
  PiArrowUpRight,
  PiBuildingsLight,
  PiCalculatorLight,
  PiCodeLight,
  PiEyeLight,
  PiEyeSlashLight,
  PiLockSimpleLight,
  PiShieldCheckLight,
  PiSignOutLight,
  PiUserLight,
  PiUsersLight,
} from "react-icons/pi";
import AdminConfirmModal from "@/components/admin/AdminConfirmModal";
import { AdminToastContainer } from "@/components/admin/AdminToast";
import PropertiesTab from "@/components/admin/PropertiesTab";
import ClientsTab from "@/components/admin/ClientsTab";
import RentIncrementTab from "@/components/admin/RentIncrementTab";
import PropertyJsonImporterModal from "@/components/admin/PropertyJsonImporterModal";
import { SITE_CONFIG } from "@/data/properties";
import { writeCachedAdminSession } from "@/lib/adminSessionClient";

const TABS = [
  {
    id: "inmuebles",
    label: "Inmuebles",
    eyebrow: "Catálogo y fichas",
    title: "Gestión de inmuebles",
    subtitle: "Publicá, editá precios, ubicaciones, croquis y galerías fotográficas.",
    icon: PiBuildingsLight,
  },
  {
    id: "propietarios",
    label: "Propietarios",
    eyebrow: "Cartera de contactos",
    title: "Propietarios y clientes",
    subtitle: "Administrá titulares, datos de contacto y los inmuebles asignados a cada uno.",
    icon: PiUsersLight,
  },
  {
    id: "incrementos",
    label: "Incrementos",
    eyebrow: "Actualización de contratos",
    title: "Calculadora con índices reales",
    subtitle: "Obtiene automáticamente series oficiales del BCRA (ICL) e INDEC (IPC) y valores de tus alquileres.",
    icon: PiCalculatorLight,
  },
];

function AdminSessionControls({ session, onLogout }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 lg:justify-end shrink-0">
      {session?.user && (
        <div className="flex items-center gap-2 pr-3 border-r border-[#D5D0C5] text-xs">
          <PiShieldCheckLight className="w-4 h-4 text-[#A80038] shrink-0" />
          <span className="font-medium text-[#121312] max-w-[180px] truncate">
            {session.user.full_name || session.user.email}
          </span>
          <span className="px-1.5 py-0.5 bg-[#F4F1EA] border border-[#D5D0C5] text-[10px] font-semibold uppercase tracking-wider text-[#5A5852]">
            {session.user.role || "admin"}
          </span>
        </div>
      )}

      <Link
        href="/"
        className="h-9 px-3.5 border border-[#D5D0C5] bg-white hover:border-[#121312] active:scale-[0.98] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 transition-all duration-200 whitespace-nowrap"
      >
        <span>Ver sitio</span>
        <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
      </Link>

      {session && (
        <button
          type="button"
          onClick={onLogout}
          className="h-9 px-3.5 bg-[#A80038] hover:bg-[#7F002A] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-all duration-200 whitespace-nowrap"
        >
          <PiSignOutLight className="w-4 h-4 shrink-0" />
          <span>Cerrar sesión</span>
        </button>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState("inmuebles");
  const [clientsVersion, setClientsVersion] = useState(0);
  const [propertiesVersion, setPropertiesVersion] = useState(0);
  const [editingContext, setEditingContext] = useState(null);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const [tabCounts, setTabCounts] = useState({ inmuebles: null, propietarios: null });
  const [showJsonImporter, setShowJsonImporter] = useState(false);
  const [confirmLogoutDirty, setConfirmLogoutDirty] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());

  const scheduleToastRemoval = useCallback((id, delayMs) => {
    const existing = toastTimersRef.current.get(id);
    if (existing?.timerId) {
      window.clearTimeout(existing.timerId);
    }
    const safeDelay = Math.max(1200, Number(delayMs) || 4200);
    const timerId = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, safeDelay);
    toastTimersRef.current.set(id, {
      timerId,
      remaining: safeDelay,
      startedAt: Date.now(),
    });
  }, []);

  const dismissToast = useCallback((id) => {
    const entry = toastTimersRef.current.get(id);
    if (entry?.timerId) {
      window.clearTimeout(entry.timerId);
    }
    toastTimersRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pauseToast = useCallback((id) => {
    const entry = toastTimersRef.current.get(id);
    if (!entry || !entry.timerId) return;
    window.clearTimeout(entry.timerId);
    const elapsed = Date.now() - entry.startedAt;
    toastTimersRef.current.set(id, {
      timerId: null,
      remaining: Math.max(1400, entry.remaining - elapsed),
      startedAt: entry.startedAt,
    });
  }, []);

  const resumeToast = useCallback(
    (id) => {
      const entry = toastTimersRef.current.get(id);
      if (!entry || entry.timerId) return;
      scheduleToastRemoval(id, entry.remaining);
    },
    [scheduleToastRemoval]
  );

  const notify = useCallback(
    ({ type = "info", title = "", message = "", duration = 4200 }) => {
      if (!title && !message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        const filtered = prev.filter(
          (t) => !(t.title === title && t.message === message && t.type === type)
        );
        return [...filtered.slice(-3), { id, type, title, message }];
      });
      scheduleToastRemoval(id, type === "error" ? Math.max(5200, duration) : duration);
    },
    [scheduleToastRemoval]
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((entry) => {
        if (entry?.timerId) {
          window.clearTimeout(entry.timerId);
        }
      });
      timers.clear();
    };
  }, []);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setSession(null);
          writeCachedAdminSession(null);
          return;
        }
        const payload = await res.json().catch(() => null);
        if (!active) return;
        if (payload?.data?.user) {
          setSession(payload.data);
          writeCachedAdminSession(payload.data);
        } else {
          setSession(null);
          writeCachedAdminSession(null);
        }
      } catch {
        if (active) {
          setSession(null);
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data?.user) {
        throw new Error(payload?.error || "Credenciales inválidas");
      }
      setSession(payload.data);
      writeCachedAdminSession(payload.data);
      setPassword("");
      notify({
        type: "success",
        title: "Sesión iniciada",
        message: `Bienvenido, ${payload.data.user.full_name || payload.data.user.email}.`,
      });
    } catch (err) {
      setLoginError(err.message || "No se pudo iniciar sesión");
    } finally {
      setLoggingIn(false);
    }
  };

  const performLogout = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    setConfirmLogoutDirty(false);
    setConfirmingExit(false);
    setSession(null);
    setEditingContext(null);
    writeCachedAdminSession(null);
    notify({
      type: "info",
      title: "Sesión cerrada",
      message: "Saliste del panel de administración.",
    });
  }, [notify]);

  const handleLogout = useCallback(() => {
    if (editingContext?.isDirty) {
      setConfirmLogoutDirty(true);
      return;
    }
    performLogout();
  }, [editingContext, performLogout]);

  const handleAuthExpired = useCallback(() => {
    setSession(null);
    setEditingContext(null);
    writeCachedAdminSession(null);
    setLoginError("Tu sesión expiró. Volvé a ingresar.");
    notify({
      type: "error",
      title: "Sesión expirada",
      message: "Ingresá nuevamente para continuar.",
    });
  }, [notify]);

  const handleClientsChanged = useCallback(() => {
    setClientsVersion((v) => v + 1);
  }, []);

  const handlePropertiesChanged = useCallback(() => {
    setPropertiesVersion((v) => v + 1);
  }, []);

  const handleSelectTab = useCallback((nextTab) => {
    setEditingContext(null);
    setConfirmingExit(false);
    setActiveTab(nextTab);
  }, []);

  const handleCountsChange = useCallback((nextCounts) => {
    setTabCounts((prev) => ({ ...prev, ...nextCounts }));
  }, []);

  const showConfirmExit = confirmingExit && Boolean(editingContext?.isDirty);

  const handleRequestExit = useCallback(() => {
    if (!editingContext) return;
    if (editingContext.isDirty) {
      setConfirmingExit(true);
      return;
    }
    setConfirmingExit(false);
    editingContext.onExit?.();
  }, [editingContext]);

  if (checkingSession) {
    return (
      <div data-admin-shell="true" className="min-h-[100dvh] bg-[#F4F1EA] flex flex-col justify-between">
        <main id="contenido-principal" className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#D5D0C5] bg-white p-8 space-y-4">
            <div className="relative w-20 h-14 overflow-hidden">
              <Image
                src={SITE_CONFIG.logoUrl}
                alt={SITE_CONFIG.brandName}
                fill
                priority
                className="object-contain scale-[1.32]"
                sizes="80px"
              />
            </div>
            <p className="text-sm text-[#5A5852]">Verificando sesión administrativa...</p>
          </div>
        </main>
        <AdminToastContainer
          toasts={toasts}
          onDismiss={dismissToast}
          onPause={pauseToast}
          onResume={resumeToast}
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div data-admin-shell="true" className="min-h-[100dvh] bg-[#F4F1EA] flex flex-col justify-between">
        <main id="contenido-principal" className="flex-1 flex items-center justify-center px-5 py-10">
          <div className="max-w-md w-full border border-[#D5D0C5] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex items-stretch gap-4 pb-5 border-b border-[#D5D0C5]">
              <div className="relative w-20 shrink-0 self-stretch min-h-[64px] overflow-hidden">
                <Image
                  src={SITE_CONFIG.logoUrl}
                  alt={SITE_CONFIG.brandName}
                  fill
                  priority
                  className="object-contain scale-[1.28]"
                  sizes="80px"
                />
              </div>
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038]">
                  Acceso interno · Gestión inmobiliaria
                </p>
                <h1 className="text-2xl font-serif font-medium tracking-tight text-[#121312]">
                  Ingresar al panel
                </h1>
                <p className="text-xs text-[#5A5852]">
                  Autenticate para administrar inmuebles, propietarios e incrementos.
                </p>
              </div>
            </div>

            {loginError && (
              <div className="p-3 border border-[#A80038] bg-[#FCE7EE] text-[#7F002A] text-xs font-medium">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-email"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[#5A5852]"
                >
                  Email
                </label>
                <div className="relative">
                  <PiUserLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (loginError) setLoginError("");
                    }}
                    placeholder="admin@ccinmobiliaria.com.ar"
                    className="w-full h-11 pl-9 pr-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-[11px] font-medium uppercase tracking-wider text-[#5A5852]"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <PiLockSimpleLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError("");
                    }}
                    className="w-full h-11 pl-9 pr-10 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5852] hover:text-[#121312] cursor-pointer"
                  >
                    {showPassword ? (
                      <PiEyeSlashLight className="w-4 h-4" />
                    ) : (
                      <PiEyeLight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full h-11 rounded-none bg-[#A80038] hover:bg-[#7F002A] active:scale-[0.99] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-all duration-200"
              >
                {loggingIn ? "Ingresando..." : "Ingresar al panel"}
              </button>
            </form>

            <div className="pt-3 border-t border-[#D5D0C5] flex items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-[#5A5852] hover:text-[#121312]"
              >
                <PiArrowLeftLight className="w-3.5 h-3.5" />
                <span>Volver al sitio público</span>
              </Link>
              <span className="text-[11px] text-[#5A5852]">{SITE_CONFIG.locationLabel}</span>
            </div>
          </div>
        </main>
        <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const brandName = session.tenant?.name || SITE_CONFIG.brandName;
  const currentTabMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];
  const isEditing = Boolean(editingContext);

  return (
    <div data-admin-shell="true" className="min-h-[100dvh] bg-[#F4F1EA] text-[#121312] flex flex-col">
      {!isEditing ? (
        <header className="bg-[#ECE8DF] border-b border-[#D5D0C5] px-6 sm:px-10 lg:px-14 xl:px-16 pt-5 sm:pt-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5">
            <div className="flex items-stretch gap-4 sm:gap-5 min-w-0">
              <div className="relative w-20 sm:w-24 shrink-0 self-stretch min-h-[72px] overflow-hidden">
                <Image
                  src={SITE_CONFIG.logoUrl}
                  alt={brandName}
                  fill
                  priority
                  className="object-contain scale-[1.26]"
                  sizes="96px"
                />
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038]">
                  {currentTabMeta.eyebrow}
                </p>
                <h1 className="text-2xl sm:text-3xl font-serif font-medium tracking-tight text-[#121312] leading-tight">
                  {currentTabMeta.title}
                </h1>
                <p className="text-xs sm:text-sm text-[#5A5852] leading-snug">
                  {currentTabMeta.subtitle}
                </p>
              </div>
            </div>

            <AdminSessionControls session={session} onLogout={handleLogout} />
          </div>

          <div
            role="tablist"
            aria-label="Módulos del panel"
            className="flex items-end gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const count = tabCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#F4F1EA] text-[#121312] font-semibold border border-[#D5D0C5] border-t-2 border-t-[#A80038] border-b-[#F4F1EA] -mb-px"
                      : "bg-transparent hover:bg-white/50 text-[#5A5852] hover:text-[#121312] font-medium border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#A80038]" : "text-[#5A5852]"
                    }`}
                  />
                  <span>{tab.label}</span>
                  {typeof count === "number" && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-[#ECE8DF] text-[#121312]"
                          : "bg-white/60 text-[#5A5852]"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>
      ) : (
        <header className="bg-[#ECE8DF] border-b border-[#D5D0C5] px-6 sm:px-10 lg:px-14 xl:px-16 py-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative w-16 h-12 shrink-0 overflow-hidden">
                <Image
                  src={SITE_CONFIG.logoUrl}
                  alt={brandName}
                  fill
                  priority
                  className="object-contain scale-[1.32]"
                  sizes="64px"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleRequestExit}
                  className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] active:scale-[0.98] text-xs font-semibold text-[#121312] inline-flex items-center gap-1.5 cursor-pointer transition-all duration-200 shrink-0"
                >
                  <PiArrowLeftLight className="w-3.5 h-3.5" />
                  <span>{editingContext.backLabel || "Volver al listado"}</span>
                </button>
                <span className="px-2 py-0.5 bg-[#FCE7EE] border border-[#A80038]/30 text-[#7F002A] text-[10px] font-semibold uppercase tracking-wider shrink-0">
                  {editingContext.badge || "Editor"}
                </span>
                {editingContext.isDirty && (
                  <span className="px-2 py-0.5 bg-[#FBF3DB] border border-[#A37C32]/40 text-[#825F1E] text-[10px] font-semibold uppercase tracking-wider shrink-0">
                    Sin guardar
                  </span>
                )}
                <span className="text-sm font-medium text-[#121312] truncate">
                  {editingContext.title}
                </span>
              </div>
            </div>

            <AdminSessionControls session={session} onLogout={handleLogout} />
          </div>
        </header>
      )}

      <main id="contenido-principal" className="flex-1 w-full px-6 sm:px-10 lg:px-14 xl:px-16 py-6 sm:py-8">
        <div className={activeTab === "inmuebles" ? "block" : "hidden"} aria-hidden={activeTab !== "inmuebles"}>
          <PropertiesTab
            isActive={activeTab === "inmuebles"}
            onAuthExpired={handleAuthExpired}
            onNotify={notify}
            onClientsChanged={handleClientsChanged}
            onEditingChange={setEditingContext}
            onRequestExit={handleRequestExit}
            onCountsChange={handleCountsChange}
            refreshKey={propertiesVersion}
          />
        </div>
        <div className={activeTab === "propietarios" ? "block" : "hidden"} aria-hidden={activeTab !== "propietarios"}>
          <ClientsTab
            isActive={activeTab === "propietarios"}
            onAuthExpired={handleAuthExpired}
            onNotify={notify}
            refreshKey={clientsVersion}
            onEditingChange={setEditingContext}
            onRequestExit={handleRequestExit}
            onPropertiesChanged={handlePropertiesChanged}
            onCountsChange={handleCountsChange}
          />
        </div>
        <div className={activeTab === "incrementos" ? "block" : "hidden"} aria-hidden={activeTab !== "incrementos"}>
          <RentIncrementTab onAuthExpired={handleAuthExpired} onNotify={notify} />
        </div>
      </main>

      <footer className="border-t border-[#D5D0C5] bg-[#ECE8DF] px-6 sm:px-10 lg:px-14 xl:px-16 py-4 mt-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5A5852]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-[#121312]">{brandName}</span>
          <span>·</span>
          <span>Panel de administración interna</span>
          {session.user?.email && (
            <>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{session.user.email}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{SITE_CONFIG.locationLabel}</span>
          <span>·</span>
          <button
            type="button"
            onClick={() => setShowJsonImporter(true)}
            className="inline-flex items-center gap-1.5 text-[#121312] font-medium hover:text-[#A80038] hover:underline transition-colors cursor-pointer"
          >
            <PiCodeLight className="w-3.5 h-3.5 text-[#A80038]" />
            <span>Importar propiedades (JSON)</span>
          </button>
          <span>·</span>
          <Link href="/" className="text-[#121312] font-medium hover:text-[#A80038] hover:underline transition-colors">
            Ir al sitio público
          </Link>
        </div>
      </footer>

      <PropertyJsonImporterModal
        open={showJsonImporter}
        onClose={() => setShowJsonImporter(false)}
        onImported={() => {
          setPropertiesVersion((v) => v + 1);
          setClientsVersion((v) => v + 1);
        }}
        onAuthExpired={handleAuthExpired}
        onNotify={notify}
      />

      <AdminConfirmModal
        open={showConfirmExit}
        variant="warning"
        title="Tenés cambios sin guardar"
        description="Si volvés al listado ahora, se perderán las modificaciones pendientes que todavía no guardaste."
        confirmLabel="Descartar y salir"
        cancelLabel="Seguir editando"
        onCancel={() => setConfirmingExit(false)}
        onConfirm={() => {
          setConfirmingExit(false);
          editingContext?.onExit?.();
        }}
      />

      <AdminConfirmModal
        open={confirmLogoutDirty}
        variant="warning"
        title="Tenés cambios sin guardar"
        description="Si cerrás sesión ahora, se descartarán las modificaciones pendientes en el editor."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        onCancel={() => setConfirmLogoutDirty(false)}
        onConfirm={performLogout}
      />

      <AdminToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        onPause={pauseToast}
        onResume={resumeToast}
      />
    </div>
  );
}
