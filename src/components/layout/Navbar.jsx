"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SavedDrawer from "./SavedDrawer";
import { usePathname, useSearchParams } from "next/navigation";
import {
  PiArrowUpRight,
  PiShieldCheckLight,
  PiSignOutLight,
  PiSquaresFourLight,
} from "react-icons/pi";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";
import {
  ADMIN_SESSION_EVENT,
  fetchOptionalAdminSession,
  readCachedAdminSession,
  writeCachedAdminSession,
} from "@/lib/adminSessionClient";

function getNavLinks(pathname, isMapQuery) {
  const isHome = pathname === "/";
  const isValuation = pathname.startsWith("/tasacion") || pathname.startsWith("/vender");
  const isCatalogPath = pathname.startsWith("/catalogo");
  const isMapPath = pathname.startsWith("/mapa");
  const isAboutPath = pathname.startsWith("/about");
  const isMapActive = isMapPath || (isCatalogPath && isMapQuery);
  const isPropertiesActive =
    (isCatalogPath && !isMapQuery) ||
    (!isHome && !isValuation && !isCatalogPath && !isMapPath && !isAboutPath);

  return [
    { label: "Propiedades", href: "/catalogo", active: isPropertiesActive },
    { label: "Mapa", href: "/mapa", active: isMapActive },
    { label: "Tasación", href: "/tasacion", active: isValuation },
    { label: "Nosotros", href: "/about", active: isAboutPath },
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
          prefetch={true}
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
            aria-current={link.active ? "page" : undefined}
            prefetch={true}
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
      aria-current={link.active ? "page" : undefined}
      prefetch={true}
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
          className={`cc-nav-line absolute bottom-0 inset-x-0 h-[2px] ${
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
    { label: "Mapa", href: "/mapa" },
    { label: "Tasación", href: "/tasacion" },
    { label: "Nosotros", href: "/about" },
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

export default function Navbar({ properties }) {
  const pathname = usePathname() || "/";
  const isDarkHeroPage = pathname === "/" || pathname.startsWith("/catalogo");
  const [scrolled, setScrolled] = useState(false);
  const [adminSession, setAdminSession] = useState(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const cached = readCachedAdminSession();
      if (cached) {
        setAdminSession((prev) => prev || cached);
      }
    });

    fetchOptionalAdminSession().then((data) => {
      if (active) {
        setAdminSession(data);
      }
    });

    const handleSessionChange = (event) => {
      if (active) {
        setAdminSession(event?.detail || null);
      }
    };
    window.addEventListener(ADMIN_SESSION_EVENT, handleSessionChange);

    return () => {
      active = false;
      window.removeEventListener(ADMIN_SESSION_EVENT, handleSessionChange);
    };
  }, []);

  const handleAdminLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    writeCachedAdminSession(null);
    setAdminSession(null);
  };

  const lightText = isDarkHeroPage && !scrolled;

  const whatsappUrl = buildWhatsAppUrl(
    `Hola ${SITE_CONFIG.brandName}, quisiera coordinar una visita presencial por una propiedad.`
  );

  const headerPositionClass = isDarkHeroPage ? "fixed top-0 inset-x-0" : "sticky top-0";
  const headerSurfaceClass = !isDarkHeroPage
    ? "bg-[#F4F1EA]/98 border-b border-[#D5D0C5]"
    : scrolled
    ? "bg-[#F4F1EA]/98 border-b border-[#D5D0C5]"
    : "bg-transparent border-b border-transparent";

  return (
    <header
      className={`${headerPositionClass} ${headerSurfaceClass} shrink-0 z-50 w-full transition-[background-color,border-color] duration-200 ease-editorial`}
    >
      {adminSession?.user && (
        <div className="bg-[#121312] text-white border-b border-white/15">
          <div className="max-w-7xl mx-auto px-4 min-h-9 py-1.5 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span aria-hidden="true" className="w-2 h-2 bg-[#A80038] shrink-0" />
              <PiShieldCheckLight className="w-3.5 h-3.5 text-[#DFC182] shrink-0 hidden min-[380px]:block" />
              <span className="sm:hidden truncate text-white/90">Estás logueado</span>
              <span className="hidden sm:inline truncate text-white/85">
                Estás logueado como{" "}
                <strong className="font-semibold text-white">
                  {adminSession.user.full_name || adminSession.user.email}
                </strong>
              </span>
              {adminSession.user.role && (
                <span className="hidden md:inline-flex items-center px-1.5 py-0.5 bg-white/10 border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-white/85 shrink-0">
                  {adminSession.user.role}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleAdminLogout}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-white cursor-pointer transition-colors"
              >
                <PiSignOutLight className="w-3.5 h-3.5 shrink-0" />
                <span>Cerrar sesión</span>
              </button>
              <Link
                href="/admin/inmuebles"
                prefetch={false}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#A80038] hover:bg-[#7F002A] text-white text-[11px] font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                <PiSquaresFourLight className="w-3.5 h-3.5 shrink-0" />
                <span>Volver al panel</span>
              </Link>
            </div>
          </div>
        </div>
      )}
      <nav
        aria-label="Navegación principal"
        className="max-w-7xl mx-auto px-4 h-16 md:h-20 flex md:grid md:grid-cols-[1fr_auto_1fr] items-center justify-between gap-3 sm:gap-4"
      >
        <Link href="/" prefetch={true} className="md:justify-self-start flex items-center gap-2.5 sm:gap-3 min-w-0 group">
          <div className="relative w-14 h-11 sm:w-16 sm:h-12 shrink-0 overflow-hidden">
            <Image
              src={SITE_CONFIG.logoUrl}
              alt={SITE_CONFIG.brandName}
              fill
              priority
              className={`object-contain scale-[1.34] transition-opacity duration-200 ${
                lightText ? "opacity-0" : "opacity-100"
              }`}
              sizes="64px"
            />
            <Image
              src={SITE_CONFIG.logoDarkUrl}
              alt=""
              aria-hidden="true"
              fill
              priority
              className={`object-contain scale-[1.34] transition-opacity duration-200 ${
                lightText ? "opacity-100" : "opacity-0"
              }`}
              sizes="64px"
            />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`navbar-brand-name text-lg sm:text-xl md:text-[1.4rem] leading-none font-medium tracking-tight truncate transition-colors duration-300 ${
                lightText ? "text-white" : "text-[#121312]"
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

        <div className="hidden md:flex md:justify-self-center items-center gap-4 lg:gap-8 text-sm font-medium shrink-0">
          <Suspense fallback={<NavLinksFallback lightText={lightText} />}>
            <NavLinksInner lightText={lightText} />
          </Suspense>
        </div>

        <div className="md:justify-self-end flex items-center gap-2 lg:gap-4 shrink-0">
          {Array.isArray(properties) && <SavedDrawer properties={properties} lightText={lightText} />}
          <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="md:justify-self-end inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-10 px-3.5 sm:px-5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.98] text-white text-[11px] sm:text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap shrink-0"
        >
          <span className="hidden min-[460px]:inline">{SITE_CONFIG.primaryCtaLabel}</span>
          <span className="min-[460px]:hidden">Visitar</span>
          <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </nav>

      <div
        className={`flex md:hidden items-center justify-between sm:justify-start gap-4 sm:gap-6 px-4 py-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs font-medium transition-colors duration-300 ${
          scrolled
            ? "border-t border-[#D5D0C5]/75 bg-transparent"
            : lightText
            ? "bg-transparent border-t border-transparent"
            : "border-t border-[#D5D0C5]/60 bg-transparent"
        }`}
      >
        <Suspense fallback={<NavLinksFallback mobile lightText={lightText} />}>
          <NavLinksInner mobile lightText={lightText} />
        </Suspense>
      </div>
    </header>
  );
}
