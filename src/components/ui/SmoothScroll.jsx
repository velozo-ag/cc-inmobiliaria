"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export default function SmoothScroll() {
  const pathname = usePathname() || "/";
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.28,
      smoothWheel: true,
      wheelMultiplier: 1.08,
      anchors: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      virtualScroll: ({ event }) => !(event?.ctrlKey || event?.metaKey),
    });

    const handleScrollLock = (event) => {
      if (event?.detail?.locked) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    window.addEventListener("cc:scroll-lock", handleScrollLock);

    return () => {
      window.removeEventListener("cc:scroll-lock", handleScrollLock);
      lenis.destroy();
    };
  }, [isAdminRoute]);

  return null;
}
