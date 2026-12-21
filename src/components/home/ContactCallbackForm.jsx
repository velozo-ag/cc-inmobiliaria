"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PiArrowUpRight, PiPhoneCallLight } from "react-icons/pi";
import { AdminToastContainer } from "@/components/admin/AdminToast";

export default function ContactCallbackForm({ source, dark = false }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!sent) return;
    const timeout = setTimeout(() => setSent(false), 5000);
    return () => clearTimeout(timeout);
  }, [sent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSent(false);
    const cleaned = phone.trim().replace(/[ ()-]/g, "");
    if (!/^\+?\d{8,15}$/.test(cleaned)) {
      setError("Ingresá entre 8 y 15 dígitos, incluido el código de área.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/contactos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleaned, source }),
      });
      if (res.status === 429) {
        setError("Esperá un minuto antes de volver a intentar.");
        return;
      }
      if (!res.ok || !(await res.json()).received) throw new Error();
      setPhone("");
      setSent(true);
    } catch {
      setError("No pudimos guardar tu número. Intentá de nuevo o escribinos por WhatsApp.");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label htmlFor="contact-callback-phone" className="sr-only">tu número</label>
      <div
        className={`flex flex-col sm:flex-row border transition-colors ${
          dark
            ? "border-white/25 bg-[#121312]/45 focus-within:border-white"
            : "border-[#D5D0C5] bg-white focus-within:border-[#121312]"
        }`}
      >
        <div className="relative flex-1 min-w-0">
          <PiPhoneCallLight
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
              dark ? "text-white/65" : "text-[#5A5852]"
            }`}
          />
          <input
            id="contact-callback-phone"
            type="tel"
            maxLength={32}
            disabled={sending}
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ej: 3794 60-2943"
            className={`w-full h-11 pl-10 pr-3.5 rounded-none bg-transparent text-sm tabular-nums focus:outline-none ${
              dark
                ? "text-white placeholder:text-white/55"
                : "text-[#121312] placeholder:text-[#5A5852]/70"
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className={`h-11 px-4 border-t sm:border-t-0 sm:border-l text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            dark
              ? "border-white/25 bg-white text-[#121312] hover:bg-[var(--brand-accent)] hover:text-white hover:border-[var(--brand-accent)]"
              : "border-[#D5D0C5] bg-[#ECE8DF] hover:bg-[#121312] hover:text-white text-[#121312]"
          }`}
        >
          <span>{sending ? "Enviando..." : "Enviar número"}</span>
          <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
      {sent && createPortal(
        <AdminToastContainer
          toasts={[{ id: "contacto", type: "success", title: "Recibimos tu número", message: "Te vamos a contactar." }]}
          onDismiss={() => setSent(false)}
        />, document.body
      )}
      {error && (
        <p role="alert" className={`text-xs font-medium ${dark ? "text-[#FCE7EE]" : "text-[var(--brand-accent)]"}`}>
          {error}
        </p>
      )}
    </form>
  );
}
