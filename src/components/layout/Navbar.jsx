"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { PiArrowUpRight } from "react-icons/pi";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";

function getNavLinks(pathname, isMapQuery) {
  const isHome = pathname === "/";
  const isValuation = pathname.startsWith("/tasacion") || pathname.startsWith("/vender");
  const isCatalogPath = pathname.startsWith("/catalogo");
  const isMapActive = isCatalogPath && isMapQuery;
  const isPropertiesActive = (isCatalogPath && !isMapQuery) || (!isHome && !isValuation && !isCatalogPath);

  return [
    { label: "Propiedades", href: "/catalogo", active: isPropertiesActive },
    { label: "Mapa", href: "/catalogo?vista=mapa", active: isMapActive },
    { label: "Tasación", href: "/tasacion", active: isValuation },
  ];
}

function NavLinksInner({ mobile = false, lightText = false }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const isMapQuery = searchParams?.get("vista") === "mapa";
  const isHome = pathname === "/";
  const navLinks = getNavLinks(pathname, isMapQuery);

  if (mobile) {
    return (
      <>
        <Link
          href="/"
          className={`whitespace-nowrap transition-colors ${
            isHome
              ? lightText
                ? "text-white font-semibold underline underline-offset-4"
                : "text-[var(--brand-accent)] font-semibold underline underline-offset-4"
              : lightText
              ? "text-white/80 hover:text-white"
              : "text-[#5A5852] hover:text-[#121312]"
          }`}
        >
          Portada
        </Link>
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`whitespace-nowrap transition-colors ${
              link.active
                ? lightText
                  ? "text-white font-semibold underline underline-offset-4"
                  : "text-[var(--brand-accent)] font-semibold underline underline-offset-4"
                : lightText
                ? "text-white/80 hover:text-white"
                : "text-[#5A5852] hover:text-[#121312]"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </>
    );
  }

  return navLinks.map((link) => (
    <Link
      key={link.href}
      href={link.href}
      className={`relative inline-flex items-center h-9 whitespace-nowrap transition-colors duration-200 ${
        link.active
          ? lightText
            ? "text-white font-semibold"
            : "text-[#121312] font-semibold"
          : lightText
          ? "text-white/85 hover:text-white"
          : "text-[#5A5852] hover:text-[#121312]"
      }`}
    >
      <span>{link.label}</span>
      {link.active && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 inset-x-0 h-[2px] ${
            lightText ? "bg-white" : "bg-[var(--brand-accent)]"
          }`}
        />
      )}
    </Link>
  ));
}

function NavLinksFallback({ mobile = false, lightText = false }) {
  const links = [
    { label: "Propiedades", href: "/catalogo" },
    { label: "Mapa", href: "/catalogo?vista=mapa" },
    { label: "Tasación", href: "/tasacion" },
  ];

  const baseColor = lightText ? "text-white/85" : "text-[#5A5852]";

  if (mobile) {
    return (
      <>
        <Link href="/" className={`whitespace-nowrap ${baseColor}`}>
          Portada
        </Link>
        {links.map((link) => (
          <Link key={link.href} href={link.href} className={`whitespace-nowrap ${baseColor}`}>
            {link.label}
          </Link>
        ))}
      </>
    );
  }

  return links.map((link) => (
    <Link
      key={link.href}
      href={link.href}
      className={`inline-flex items-center h-9 whitespace-nowrap ${baseColor} transition-colors duration-200`}
    >
      {link.label}
    </Link>
  ));
}

export default function Navbar() {
  const pathname = usePathname() || "/";
  const isDarkHeroPage = pathname === "/" || pathname.startsWith("/catalogo");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const lightText = isDarkHeroPage && !scrolled;

  const whatsappUrl = buildWhatsAppUrl(
    `Hola ${SITE_CONFIG.brandName}, quisiera coordinar una visita presencial por una propiedad.`
  );

  const headerPositionClass = isDarkHeroPage ? "fixed top-0 inset-x-0" : "sticky top-0";
  const headerSurfaceClass = scrolled
    ? "bg-[#F4F1EA]/90 backdrop-blur-md border-b border-[#D5D0C5]/80 shadow-[0_6px_24px_rgba(18,19,18,0.06)]"
    : isDarkHeroPage
    ? "bg-gradient-to-b from-[#121312]/45 to-transparent border-b border-transparent"
    : "bg-transparent border-b border-transparent";

  return (
    <header
      className={`${headerPositionClass} ${headerSurfaceClass} z-50 w-full transition-all duration-300 ease-editorial`}
    >
      <nav
        aria-label="Navegación principal"
        className="max-w-7xl mx-auto px-4 h-16 md:h-20 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3 sm:gap-4"
      >
        <Link href="/" className="md:justify-self-start flex items-center gap-2.5 sm:gap-3 min-w-0 group">
          <div
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border transition-colors bg-white p-0.5 overflow-hidden shrink-0 ${
              lightText
                ? "border-white/40 group-hover:border-white"
                : "border-[#D5D0C5] group-hover:border-[#121312]"
            }`}
          >
            <Image
              src={SITE_CONFIG.logoUrl}
              alt={SITE_CONFIG.brandName}
              fill
              priority
              className="object-contain"
              sizes="40px"
            />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`font-serif text-lg sm:text-xl md:text-[1.4rem] leading-none font-medium tracking-tight truncate transition-colors duration-300 ${
                lightText
                  ? "text-white drop-shadow-[0_1px_10px_rgba(0,0,0,0.35)]"
                  : "text-[#121312]"
              }`}
            >
              {SITE_CONFIG.brandName}
            </span>
            <span
              className={`hidden xl:inline-flex items-center gap-1.5 text-xs leading-none whitespace-nowrap pt-0.5 transition-colors duration-300 ${
                lightText ? "text-white/80" : "text-[#5A5852]"
              }`}
            >
              <span className={lightText ? "text-white/55" : "text-[var(--brand-accent)]"}>/</span>
              <span>{SITE_CONFIG.locationLabel}</span>
            </span>
          </div>
        </Link>

        <div className="hidden md:flex md:justify-self-center items-center gap-8 text-sm font-medium shrink-0">
          <Suspense fallback={<NavLinksFallback lightText={lightText} />}>
            <NavLinksInner lightText={lightText} />
          </Suspense>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="md:justify-self-end inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-3.5 sm:px-5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.98] text-white text-[11px] sm:text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap shrink-0"
        >
          <span className="hidden min-[380px]:inline">{SITE_CONFIG.primaryCtaLabel}</span>
          <span className="min-[380px]:hidden">Visitar</span>
          <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </a>
      </nav>

      <div
        className={`flex md:hidden items-center justify-between sm:justify-start gap-4 sm:gap-6 px-4 py-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs font-medium transition-colors duration-300 ${
          scrolled
            ? "border-t border-[#D5D0C5]/75 bg-transparent"
            : lightText
            ? "bg-[#121312]/35 border-t border-white/10"
            : "border-t border-[#D5D0C5]/60 bg-[#F4F1EA]/70"
        }`}
      >
        <Suspense fallback={<NavLinksFallback mobile lightText={lightText} />}>
          <NavLinksInner mobile lightText={lightText} />
        </Suspense>
      </div>
    </header>
  );
}
