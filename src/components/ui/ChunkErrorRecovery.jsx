"use client";

import { useEffect } from "react";

const RELOAD_STORAGE_KEY = "cc_chunk_reload_at";
const RELOAD_COOLDOWN_MS = 20000;

function isChunkLoadFailure(errorLike) {
  if (!errorLike) return false;
  const name = String(errorLike.name || "");
  const message = String(errorLike.message || errorLike || "");
  return (
    name === "ChunkLoadError" ||
    /ChunkLoadError/i.test(message) ||
    /Loading chunk .* failed/i.test(message) ||
    /Failed to load chunk/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message)
  );
}

function trySingleReloadRecovery() {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const lastReloadAt = raw ? Number(raw) : 0;
    if (Number.isFinite(lastReloadAt) && Date.now() - lastReloadAt < RELOAD_COOLDOWN_MS) {
      return;
    }
    window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
    window.location.reload();
  } catch {
    // Sin acceso a sessionStorage o recarga bloqueada
  }
}

export default function ChunkErrorRecovery() {
  useEffect(() => {
    const handleWindowError = (event) => {
      const target = event?.target;
      if (
        target &&
        target.tagName === "SCRIPT" &&
        typeof target.src === "string" &&
        target.src.includes("/_next/static/")
      ) {
        trySingleReloadRecovery();
        return;
      }

      if (isChunkLoadFailure(event?.error || event?.message)) {
        trySingleReloadRecovery();
      }
    };

    const handleUnhandledRejection = (event) => {
      if (isChunkLoadFailure(event?.reason)) {
        trySingleReloadRecovery();
      }
    };

    window.addEventListener("error", handleWindowError, true);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      window.removeEventListener("error", handleWindowError, true);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);

  return null;
}
