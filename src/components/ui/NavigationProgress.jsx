"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import LoadingSignature from "./LoadingSignature";

export default function NavigationProgress() {
  const pathname = usePathname();
  const curtain = useRef(null);
  const progress = useRef(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-cc-intro")) return;
    const panel = curtain.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let leaving = false;
    let animation;
    let frame;
    let pause;

    function hide() {
      root.removeAttribute("data-cc-intro");
      animation?.cancel();
    }

    function leave() {
      if (disposed || leaving || !root.hasAttribute("data-cc-intro")) return;
      leaving = true;
      if (motion.matches || !panel.animate) return hide();
      animation = panel.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
        {
          duration: 510,
          easing: "cubic-bezier(.72,0,.22,1)",
          fill: "forwards",
        }
      );
      animation.onfinish = hide;
    }

    async function loaded() {
      await Promise.allSettled([document.fonts?.ready, panel.querySelector("img")?.decode?.()]);
      if (disposed || leaving) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          pause = window.setTimeout(leave, 450);
        });
      });
    }

    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    const limit = window.setTimeout(leave, 4000);
    window.addEventListener("pagehide", hide);
    motion.addEventListener("change", hide);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(pause);
      animation?.cancel();
      clearTimeout(limit);
      window.removeEventListener("load", loaded);
      window.removeEventListener("pagehide", hide);
      motion.removeEventListener("change", hide);
    };
  }, []);

  useLayoutEffect(() => {
    const bar = progress.current;
    let delay;
    let timeout;

    function reset() {
      clearTimeout(delay);
      clearTimeout(timeout);
      bar.hidden = true;
    }

    function start(event) {
      if (event.defaultPrevented || event.button || event.altKey || event.metaKey ||
          event.ctrlKey || event.shiftKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname ||
          url.pathname.startsWith("/api/") || url.pathname.startsWith("/uploads/")) return;

      reset();
      delay = setTimeout(() => { bar.hidden = false; }, 150);
      timeout = setTimeout(reset, 10000);
    }

    window.addEventListener("click", start, true);
    window.addEventListener("pagehide", reset);
    return () => {
      reset();
      window.removeEventListener("click", start, true);
      window.removeEventListener("pagehide", reset);
    };
  }, [pathname]);

  return (
    <>
      <div ref={curtain} id="cc-intro">
        <LoadingSignature label="Cargando sitio" themed />
      </div>
      <div ref={progress} className="cc-progress" role="status" hidden>
        <span className="sr-only">Cargando sección</span>
      </div>
    </>
  );
}
