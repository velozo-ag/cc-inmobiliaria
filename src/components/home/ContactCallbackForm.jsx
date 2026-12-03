"use client";

import { useState } from "react";
import { PiArrowUpRight, PiPhoneCallLight } from "react-icons/pi";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";

export default function ContactCallbackForm({ dark = false }) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = phone.trim();
    if (!cleaned) {
      setError("Ingresá tu número para que podamos contactarte.");
      return;
    }
    setError("");
    const msg = `Hola ${SITE_CONFIG.brandName}, dejo mi número para que me contacten por una operación inmobiliaria: ${cleaned}`;
    window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label
        htmlFor="contact-callback-phone"
        className={`block text-xs font-medium ${dark ? "text-white/85" : "text-[#5A5852]"}`}
      >
        O dejá tu número y te llamamos
      </label>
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
          className={`h-11 px-4 border-t sm:border-t-0 sm:border-l text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            dark
              ? "border-white/25 bg-white text-[#121312] hover:bg-[var(--brand-accent)] hover:text-white hover:border-[var(--brand-accent)]"
              : "border-[#D5D0C5] bg-[#ECE8DF] hover:bg-[#121312] hover:text-white text-[#121312]"
          }`}
        >
          <span>Enviar número</span>
          <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
      {error && (
        <p className={`text-xs font-medium ${dark ? "text-[#FCE7EE]" : "text-[var(--brand-accent)]"}`}>
          {error}
        </p>
      )}
    </form>
  );
}
