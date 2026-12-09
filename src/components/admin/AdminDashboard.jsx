"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  PiArrowLeftLight,
  PiBuildingsLight,
  PiCalculatorLight,
  PiLockSimpleLight,
  PiSignOutLight,
  PiUserLight,
  PiUsersLight,
} from "react-icons/pi";
import { AdminToastContainer } from "@/components/admin/AdminToast";
import PropertiesTab from "@/components/admin/PropertiesTab";
import ClientsTab from "@/components/admin/ClientsTab";
import RentIncrementTab from "@/components/admin/RentIncrementTab";

const TABS = [
  { id: "inmuebles", label: "Inmuebles", icon: PiBuildingsLight },
  { id: "propietarios", label: "Propietarios", icon: PiUsersLight },
  { id: "incrementos", label: "Incrementos", icon: PiCalculatorLight },
];

export default function AdminDashboard() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [session, setSession] = useState(null);
  const [activeTab, setActiveTab] = useState("inmuebles");
  const [clientsVersion, setClientsVersion] = useState(0);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    ({ type = "info", title = "", message = "" }) => {
      if (!title && !message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);

      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const checkSession = useCallback(async () => {
    setCheckingSession(true);
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      if (!res.ok) {
        setSession(null);
        return;
      }
      const payload = await res.json().catch(() => null);
      if (payload?.data?.user) {
        setSession(payload.data);
      } else {
        setSession(null);
      }
    } catch {
      setSession(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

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
        throw new Error(payload?.error || "Credenciales invalidas");
      }
      setSession(payload.data);
      setPassword("");
      notify({
        type: "success",
        title: "Sesion iniciada",
        message: `Bienvenido, ${payload.data.user.full_name || payload.data.user.email}.`,
      });
    } catch (err) {
      setLoginError(err.message || "No se pudo iniciar sesion");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    setSession(null);
    notify({
      type: "info",
      title: "Sesion cerrada",
      message: "Saliste del panel de administracion.",
    });
  };

  const handleAuthExpired = useCallback(() => {
    setSession(null);
    setLoginError("Tu sesion expiro. Volve a ingresar.");
    notify({
      type: "error",
      title: "Sesion expirada",
      message: "Ingresa nuevamente para continuar.",
    });
  }, [notify]);

  const handleClientsChanged = useCallback(() => {
    setClientsVersion((v) => v + 1);
  }, []);

  if (checkingSession) {
    return (
      <div className="max-w-7xl w-full mx-auto px-4 py-16">
        <div className="border border-[#D5D0C5] bg-white p-8 text-sm text-[#5A5852]">
          Verificando sesion administrativa...
        </div>
        <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="max-w-md w-full mx-auto px-4 py-12 sm:py-20">
        <div className="border border-[#D5D0C5] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2 pb-4 border-b border-[#D5D0C5]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038]">
              Panel interno · Gestion inmobiliaria
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif font-medium tracking-tight text-[#121312]">
              Acceso de equipo
            </h1>
            <p className="text-xs text-[#5A5852]">
              Ingresá con tu usuario habilitado para administrar inmuebles, propietarios e incrementos.
            </p>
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
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                Contrasena
              </label>
              <div className="relative">
                <PiLockSimpleLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full h-11 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {loggingIn ? "Ingresando..." : "Ingresar al panel"}
            </button>
          </form>

          <div className="pt-3 border-t border-[#D5D0C5]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#5A5852] hover:text-[#121312]"
            >
              <PiArrowLeftLight className="w-3.5 h-3.5" />
              <span>Volver al sitio publico</span>
            </Link>
          </div>
        </div>
        <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl w-full mx-auto px-4 py-8 sm:py-12 space-y-8">
      <div className="border border-[#D5D0C5] bg-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038]">
              {session.tenant?.name || "CC Inmobiliaria"} · Panel de gestion
            </p>
            <span className="px-2 py-0.5 bg-[#ECE8DF] border border-[#D5D0C5] text-[10px] font-semibold uppercase tracking-wider text-[#121312]">
              {session.user?.role || "admin"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-medium tracking-tight text-[#121312]">
            Administracion interna
          </h1>
          <p className="text-xs text-[#5A5852]">
            Sesion activa: <strong className="text-[#121312]">{session.user?.full_name}</strong> ·{" "}
            {session.user?.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/"
            className="h-10 px-4 rounded-none border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 transition-colors"
          >
            <PiArrowLeftLight className="w-4 h-4" />
            <span>Ver sitio</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="h-10 px-4 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PiSignOutLight className="w-4 h-4" />
            <span>Cerrar sesion</span>
          </button>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-2 border-b border-[#D5D0C5]"
        role="tablist"
        aria-label="Secciones del panel administrativo"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold uppercase tracking-wider border-t border-x -mb-px transition-colors cursor-pointer ${
                isActive
                  ? "bg-white text-[#A80038] border-[#D5D0C5] border-b-white"
                  : "bg-[#ECE8DF] text-[#5A5852] border-transparent hover:text-[#121312]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === "inmuebles" && (
          <PropertiesTab
            onAuthExpired={handleAuthExpired}
            onNotify={notify}
            onClientsChanged={handleClientsChanged}
          />
        )}
        {activeTab === "propietarios" && (
          <ClientsTab
            onAuthExpired={handleAuthExpired}
            onNotify={notify}
            refreshKey={clientsVersion}
          />
        )}
        {activeTab === "incrementos" && (
          <RentIncrementTab onAuthExpired={handleAuthExpired} onNotify={notify} />
        )}
      </div>

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
