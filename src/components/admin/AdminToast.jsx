"use client";

import {
  PiCheckCircleLight,
  PiInfoLight,
  PiWarningCircleLight,
  PiXLight,
} from "react-icons/pi";

const TOAST_STYLES = {
  success: {
    container: "bg-white border-[#121312] border-l-[#A80038] text-[#121312]",
    iconColor: "text-[#A80038]",
    messageColor: "text-[#5A5852]",
    Icon: PiCheckCircleLight,
  },
  error: {
    container: "bg-[#FCE7EE] border-[#A80038] border-l-[#A80038] text-[#7F002A]",
    iconColor: "text-[#A80038]",
    messageColor: "text-[#7F002A]",
    Icon: PiWarningCircleLight,
  },
  info: {
    container: "bg-[#F4F1EA] border-[#D5D0C5] border-l-[#A37C32] text-[#121312]",
    iconColor: "text-[#A37C32]",
    messageColor: "text-[#5A5852]",
    Icon: PiInfoLight,
  },
};

export function AdminToastContainer({ toasts = [], onDismiss, onPause, onResume }) {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-[95] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      aria-relevant="additions removals"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = style.Icon;

        return (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            onMouseEnter={() => onPause?.(toast.id)}
            onMouseLeave={() => onResume?.(toast.id)}
            className={`pointer-events-auto animate-view-enter rounded-none border border-l-4 shadow-md p-3.5 flex items-start gap-3 ${style.container}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} />
            <div className="flex-1 min-w-0 space-y-0.5">
              {toast.title && (
                <p className="text-xs font-semibold leading-snug">{toast.title}</p>
              )}
              {toast.message && (
                <p className={`text-xs leading-snug ${style.messageColor}`}>
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Cerrar notificación"
              className="h-7 w-7 -mr-1 -mt-1 flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/5 cursor-pointer shrink-0 transition-all"
            >
              <PiXLight className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
