"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export default function NavigationProgress() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const currentKey = `${pathname}?${searchParams?.toString() || ""}`;
  const currentKeyRef = useRef(currentKey);
  const timerRef = useRef(0);
  const [pendingState, setPendingState] = useState(null);

  useEffect(() => {
    currentKeyRef.current = currentKey;
  }, [currentKey]);

  useEffect(() => {
    const handleClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target;
      if (!target || typeof target.closest !== "function") return;
      const anchor = target.closest("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        const params = new URLSearchParams(url.search);
        const nextKey = `${url.pathname}?${params.toString()}`;
        if (nextKey === currentKeyRef.current) return;

        window.clearTimeout(timerRef.current);
        setPendingState({ targetKey: nextKey, startedFrom: currentKeyRef.current });
        timerRef.current = window.setTimeout(() => {
          setPendingState(null);
        }, 8000);
      } catch {
        // URL externa o invalida
      }
    };

    window.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener("click", handleClick, true);
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const isNavigating = Boolean(
    pendingState &&
      pendingState.startedFrom === currentKey &&
      pendingState.targetKey !== currentKey
  );

  if (!isNavigating) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[120] h-[2px] bg-[#A80038]/15 pointer-events-none overflow-hidden opacity-0 animate-[pageFade_180ms_120ms_ease-out_forwards]"
    >
      <div className="h-full w-2/3 bg-[#A80038] animate-nav-progress" />
    </div>
  );
}
