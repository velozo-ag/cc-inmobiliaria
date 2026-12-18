"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { PiArrowLeftLight, PiArrowRightLight, PiEyeLight, PiEyeSlashLight, PiSpinnerGapLight } from "react-icons/pi";
import { SITE_CONFIG } from "@/data/properties";
import { writeCachedAdminSession } from "@/lib/adminSessionClient";
import styles from "./Admin.module.css";

export default function AdminLogin({ destination, expired }) {
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [caps, setCaps] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email").trim(), password: form.get("password") }),
        signal: AbortSignal.timeout(12000),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data?.user) {
        setError(response.status === 429 ? "Esperá unos minutos antes de volver a intentar." :
          response.status >= 500 ? "El servicio no está disponible. Volvé a intentar en unos minutos." :
          "Revisá tu correo y contraseña e intentá nuevamente.");
        setPending(false);
        return;
      }
      writeCachedAdminSession(payload.data);
      window.location.replace(destination);
    } catch {
      setError("No pudimos conectar con el servidor. Revisá tu conexión y volvé a intentar.");
      setPending(false);
    }
  }

  return (
    <main data-admin-shell="true" id="contenido-principal" className={styles.login}>
      <div className={styles.scene} aria-hidden="true">
        <Image src="/images/hero/hero_16x9.jpg" alt="" fill priority sizes="55vw" className="object-cover" />
        <span>{SITE_CONFIG.locationLabel}</span>
      </div>
      <div className={styles.entry}>
        <Link href="/" className={styles.back}><PiArrowLeftLight size={18} /> Volver al sitio</Link>
        <form onSubmit={submit} className="cc-panel-enter" aria-busy={pending} onChange={() => setError("")}>
          <Image src={SITE_CONFIG.logoUrl} width={90} height={90} alt={SITE_CONFIG.brandName} priority />
          <p className={styles.kicker}>Administración</p>
          <h1>Iniciar sesión</h1>
          {expired && <p role="status">Tu sesión expiró. Ingresá de nuevo para continuar.</p>}
          <label htmlFor="admin-email">Correo electrónico</label>
          <input id="admin-email" name="email" type="email" autoComplete="username" required />
          <label htmlFor="admin-password">Contraseña</label>
          <div className={styles.password}>
            <input id="admin-password" name="password" type={visible ? "text" : "password"}
              autoComplete="current-password" required onKeyUp={(event) => setCaps(event.getModifierState("CapsLock"))}
              onBlur={() => setCaps(false)} />
            <button type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={visible} onClick={() => setVisible(!visible)}>
              {visible ? <PiEyeSlashLight size={21} /> : <PiEyeLight size={21} />}
            </button>
          </div>
          {caps && <p role="status">Bloqueo de mayúsculas activado.</p>}
          {error && <p role="alert">{error}</p>}
          <button className={styles.submit} disabled={pending}>
            {pending ? <>Ingresando <PiSpinnerGapLight className="animate-spin" size={20} /></> :
              <>Ingresar al panel <PiArrowRightLight size={20} /></>}
          </button>
        </form>
        <p className={styles.caption}>{SITE_CONFIG.brandTagline}</p>
      </div>
    </main>
  );
}
