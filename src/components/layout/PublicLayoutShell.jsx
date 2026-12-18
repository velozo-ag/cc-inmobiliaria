"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";

export default function PublicLayoutShell({ children, footer, properties }) {
  const pathname = usePathname() || "/";
  const isFullViewportMap = pathname === "/mapa" || pathname.startsWith("/mapa/");

  return (
    <div className={`flex flex-col bg-[#F4F1EA] text-[#121312] ${isFullViewportMap ? "h-[100dvh] overflow-hidden" : "min-h-[100dvh]"}`}>
      <Navbar properties={properties} />
      <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      {!isFullViewportMap && footer}
    </div>
  );
}
