"use client";

import { useEffect, useId, useRef } from "react";
import {
  PiCheckLight,
  PiTrashLight,
  PiWarningLight,
  PiXLight,
} from "react-icons/pi";

const VARIANT_STYLES = {
  danger: {
    bar: "bg-[#A80038]",
    badge: "bg-[#FCE7EE] border-[#A80038]/35 text-[#A80038]",
    confirmBtn: "bg-[#A80038] hover:bg-[#7F002A] text-white",
    Icon: PiTrashLight,
  },
  warning: {
    bar: "bg-[#A37C32]",
    badge: "bg-[#FBF3DB] border-[#A37C32]/40 text-[#825F1E]",
    confirmBtn: "bg-[#A80038] hover:bg-[#7F002A] text-white",
    Icon: PiWarningLight,
  },
  primary: {
    bar: "bg-[#121312]",
    badge: "bg-[#ECE8DF] border-[#D5D0C5] text-[#121312]",
    confirmBtn: "bg-[#121312] hover:bg-[#A80038] text-white",
    Icon: PiCheckLight,
  },
};

export default function AdminConfirmModal({
  open = false,
  title = "Confirmar acción",
  description = "",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "danger",
  loading = false,
  enterConfirms = true,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = window.requestAnimationFrame(() => {
      dialogRef.current?.focus();
    });

    const handleKeyDown = (e) => {
      if (loading) {
        if (e.key === "Escape") {
          e.preventDefault();
        }
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel?.();
        return;
      }

      if (e.key === "Enter" && enterConfirms) {
        const active = document.activeElement;
        if (active === cancelBtnRef.current || active === closeBtnRef.current) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onConfirm?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, loading, enterConfirms, onConfirm, onCancel]);

  if (!open) return null;

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.danger;
  const Icon = style.Icon;

  return (
    <div
      className="fixed inset-0 z-[90] bg-[#121312]/65 flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onCancel?.();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className="w-full max-w-md bg-white border border-[#121312] shadow-2xl animate-view-enter focus:outline-none"
      >
        <div className={`h-1 w-full ${style.bar}`} />

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-9 h-9 border shrink-0 flex items-center justify-center ${style.badge}`}
              >
                <Icon className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1 min-w-0">
                <h3
                  id={titleId}
                  className="text-lg font-serif font-medium text-[#121312] leading-snug"
                >
                  {title}
                </h3>
                {description && (
                  <p id={descId} className="text-xs sm:text-sm text-[#5A5852] leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              disabled={loading}
              onClick={() => onCancel?.()}
              aria-label="Cerrar confirmación"
              className="h-8 w-8 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-[#121312] inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
            >
              <PiXLight className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-3 border-t border-[#D5D0C5] flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#5A5852] hidden sm:inline">
              {enterConfirms ? "Enter confirma · Esc cancela" : "Esc para cancelar"}
            </span>

            <div className="flex items-center gap-2 ml-auto">
              <button
                ref={cancelBtnRef}
                type="button"
                disabled={loading}
                onClick={() => onCancel?.()}
                className="h-9 px-4 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer disabled:opacity-50 transition-colors"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => onConfirm?.()}
                className={`h-9 px-5 text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60 transition-colors ${style.confirmBtn}`}
              >
                {loading ? "Procesando..." : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
