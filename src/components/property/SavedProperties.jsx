"use client";

import { useMemo, useSyncExternalStore } from "react";
import { PiBookmarkSimple, PiBookmarkSimpleFill } from "react-icons/pi";
import { SITE_CONFIG, buildWhatsAppUrl, getOperationLabel } from "@/data/properties";

const storageKey = "cc.saved-properties.v1";
const changeEvent = "cc:saved-properties";
let temporary = null;

function snapshot() {
  if (temporary !== null) return temporary;
  try {
    return localStorage.getItem(storageKey) || "[]";
  } catch {
    return "[]";
  }
}

function subscribe(update) {
  window.addEventListener(changeEvent, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(changeEvent, update);
    window.removeEventListener("storage", update);
  };
}

function decode(raw) {
  try {
    const values = JSON.parse(raw);
    if (Array.isArray(values)) return new Set(values.filter((value) => typeof value === "string"));
  } catch {}
  return new Set();
}

export function useSavedItems(properties) {
  const saved = useSaved();
  return useMemo(() => {
    if (!saved.size || !Array.isArray(properties)) return [];
    const available = new Map(properties.map((item) => [item.slug, item]));
    return [...saved].reverse().map((slug) => available.get(slug)).filter(Boolean);
  }, [properties, saved]);
}

function useSaved() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => decode(raw), [raw]);
}

export function toggleSaved(slug) {
  const values = decode(snapshot());
  if (values.has(slug)) values.delete(slug);
  else values.add(slug);
  const next = JSON.stringify([...values]);
  try {
    localStorage.setItem(storageKey, next);
    temporary = null;
  } catch {
    temporary = next;
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function SaveProperty({ item, compact = false }) {
  const saved = useSaved().has(item.slug);
  const Icon = saved ? PiBookmarkSimpleFill : PiBookmarkSimple;
  return (
    <div className={compact ? undefined : "flex flex-wrap gap-x-3 items-center"}>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={`Guardar ${item.title}`}
        title={saved ? "Quitar de guardadas" : "Guardar propiedad"}
        onClick={() => toggleSaved(item.slug)}
        className={`inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors text-xs font-semibold ${compact ? "" : "text-[var(--brand-accent)] min-h-9 hover:underline"}`}
      >
        <Icon size={compact ? 21 : 17} />
        {!compact && (saved ? "Guardada" : "Guardar")}
      </button>
    </div>
  );
}

export function savedInquiryUrl(items) {
  const message = [
    `Hola ${SITE_CONFIG.brandName}, ¿me podrían confirmar la disponibilidad de ${items.length === 1 ? "esta propiedad" : "estas propiedades"}?`,
    ...items.map((item) => `${item.code} · ${item.location} · ${getOperationLabel(item)} · ${item.priceLabel}`),
  ].join("\n");
  return buildWhatsAppUrl(message);
}
