"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  PiArrowLeftLight, PiArrowUpRight, PiBuildingsLight, PiCalculatorLight,
  PiCodeLight, PiPlugLight, PiSignOutLight, PiUsersLight, PiPhoneCallLight,
} from "react-icons/pi";
import AdminConfirmModal from "./AdminConfirmModal";
import { AdminToastContainer } from "./AdminToast";
import { SITE_CONFIG } from "@/data/properties";
import { writeCachedAdminSession } from "@/lib/adminSessionClient";
import { ADMIN_SECTIONS, adminDestination } from "@/lib/adminRoutes";
import styles from "./Admin.module.css";

function ModuleLoading() {
  return <p role="status" className={styles.loading}>Cargando sección</p>;
}

const modules = {
  contactos: dynamic(() => import("./CallbacksTab"), { loading: ModuleLoading }),
  inmuebles: dynamic(() => import("./PropertiesTab"), { loading: ModuleLoading }),
  propietarios: dynamic(() => import("./ClientsTab"), { loading: ModuleLoading }),
  incrementos: dynamic(() => import("./RentIncrementTab"), { loading: ModuleLoading }),
  integraciones: dynamic(() => import("./IntegrationsTab"), { loading: ModuleLoading }),
};
const PropertyJsonImporterModal = dynamic(() => import("./PropertyJsonImporterModal"), { loading: ModuleLoading });
const icons = { inmuebles: PiBuildingsLight, propietarios: PiUsersLight, contactos: PiPhoneCallLight, incrementos: PiCalculatorLight, integraciones: PiPlugLight };

export default function AdminDashboard({ session, activeTab }) {
  const Module = modules[activeTab];
  const [refreshKey, setRefreshKey] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const allowExit = useRef(false);
  const [editingContext, setEditingContext] = useState(null);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const [tabCounts, setTabCounts] = useState({ inmuebles: null, propietarios: null });
  const [showJsonImporter, setShowJsonImporter] = useState(false);
  const [confirmLogoutDirty, setConfirmLogoutDirty] = useState(false);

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


  const handleAuthExpired = useCallback(() => {
    allowExit.current = true;
    writeCachedAdminSession(null);
    setLeaving(true);
    window.location.replace(`/login?motivo=sesion&seccion=${activeTab}`);
  }, [activeTab]);

  useEffect(() => {
    writeCachedAdminSession(session);
    const restore = (event) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [session]);

  useEffect(() => {
    if (!editingContext?.isDirty) return;
    const warn = (event) => {
      if (allowExit.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [editingContext?.isDirty]);

  const performLogout = useCallback(async () => {
    if (loggingOut) return;
    setConfirmLogoutDirty(false);
    setLoggingOut(true);
    const res = await fetch("/api/admin/logout", { method: "POST", signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!res?.ok) {
      setLoggingOut(false);
      notify({ type: "error", title: "No se pudo cerrar la sesión", message: "Revisá la conexión y volvé a intentar." });
      return;
    }
    allowExit.current = true;
    writeCachedAdminSession(null);
    setLeaving(true);
    window.location.replace("/login");
  }, [loggingOut, notify]);

  const handleLogout = useCallback(() => {
    if (editingContext?.isDirty) {
      setConfirmLogoutDirty(true);
      return;
    }
    performLogout();
  }, [editingContext, performLogout]);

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


  const brandName = session.tenant?.name || SITE_CONFIG.brandName;
  if (leaving) return <main data-admin-shell="true" className={styles.loading} role="status">Volviendo al acceso</main>;

  return (
    <div data-admin-shell="true" className={styles.workspace}>
      <aside className={styles.rail}>
        <div className={styles.identity}>
          <Image src={SITE_CONFIG.logoUrl} width={68} height={68} alt={brandName} priority />
          <div><strong>{brandName}</strong><span>Administración</span></div>
        </div>
        {editingContext ? (
          <button type="button" onClick={handleRequestExit} className={styles.back}>
            <PiArrowLeftLight size={19} /> {editingContext.backLabel}
          </button>
        ) : (
          <nav aria-label="Secciones de administración">
            {Object.entries(ADMIN_SECTIONS).map(([id, label]) => {
              const Icon = icons[id];
              return (
                <Link key={id} href={adminDestination(id)} prefetch={false}
                  aria-current={id === activeTab ? "page" : undefined}>
                  <Icon size={21} /> {label}
                  {tabCounts[id] != null && <span>{tabCounts[id]}</span>}
                </Link>
              );
            })}
          </nav>
        )}
        <div className={styles.account}>
          <strong>{session.user.full_name || session.user.email}</strong>
          <span>{session.user.role || "Administración"}</span>
          <Link href="/" target="_blank" rel="noopener noreferrer">Ver sitio <PiArrowUpRight size={16} /></Link>
          <button type="button" onClick={handleLogout} disabled={loggingOut}>
            <PiSignOutLight size={17} /> {loggingOut ? "Cerrando" : "Cerrar sesión"}
          </button>
        </div>
      </aside>
      <main id="contenido-principal" className={styles.content}>
        <header className={styles.title}>
          <div>
            <p className={styles.kicker}>{editingContext?.badge || (activeTab === "incrementos" ? "Alquileres" : activeTab === "integraciones" ? "Portales externos" : "Gestión inmobiliaria")}</p>
            <h1>{editingContext?.title || (activeTab === "incrementos" ? "Calculadora de incrementos" : ADMIN_SECTIONS[activeTab])}</h1>
          </div>
          {editingContext?.isDirty && <span role="status">Cambios sin guardar</span>}
          {!editingContext && activeTab === "inmuebles" && (
            <button type="button" onClick={() => setShowJsonImporter(true)}>
              <PiCodeLight size={18} /> Importar JSON
            </button>
          )}
        </header>
        <div className="cc-panel-enter">
          <Module
            onAuthExpired={handleAuthExpired}
            onNotify={notify}
            onEditingChange={setEditingContext}
            onRequestExit={handleRequestExit}
            onCountsChange={handleCountsChange}
            refreshKey={refreshKey}
            userRole={session.user?.role || ""}
          />
        </div>
      </main>

      {showJsonImporter && (
        <PropertyJsonImporterModal
          open
          onClose={() => setShowJsonImporter(false)}
          onImported={() => setRefreshKey((value) => value + 1)}
          onAuthExpired={handleAuthExpired}
          onNotify={notify}
        />
      )}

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
