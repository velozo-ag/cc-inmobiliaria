"use client";

import { useMemo, useState } from "react";
import Image from "@/components/property/PropertyImage";
import Link from "next/link";
import { PiArrowUpRight, PiMapPinLight } from "react-icons/pi";
import Reveal from "@/components/ui/Reveal";
import {
  PROPERTIES,
  SITE_CONFIG,
  getOperationBadgeClass,
  getOperationLabel,
  getPropertyOperations,
} from "@/data/properties";

const TABS = [
  { id: "destacadas", label: "Selección destacada" },
  { id: "Departamentos", label: "Departamentos" },
  { id: "Casas", label: "Casas" },
];

function formatMinUsd(list) {
  if (!list.length) return "";
  const minVal = Math.min(...list.map((p) => p.priceValue));
  return `Desde USD ${minVal.toLocaleString("es-AR")}`;
}

function getCategoryOperationsLabel(list) {
  const ops = new Set(list.flatMap((item) => getPropertyOperations(item)));
  if (ops.has("Venta") && ops.has("Alquiler")) return "Venta y Alquiler";
  if (ops.has("Alquiler")) return "Alquiler";
  return "Venta";
}

export default function HomeShowcase({ properties = PROPERTIES }) {
  const [activeTab, setActiveTab] = useState("destacadas");

  const apartments = useMemo(
    () => properties.filter((p) => p.category === "Departamentos"),
    [properties]
  );
  const houses = useMemo(
    () => properties.filter((p) => p.category === "Casas"),
    [properties]
  );

  const featuredSelection = useMemo(() => {
    const slugs = [
      "edificio_jen_belgrano_200_cochera",
      "casa_venta_av_3_de_abril_1000",
      "depto_torre_santa_rita_b_la_cruz",
      "depto_belgrano_2000_b_libertad",
    ];
    const preferred = slugs
      .map((slug) => properties.find((p) => p.slug === slug))
      .filter(Boolean);
    if (preferred.length >= 4) return preferred.slice(0, 4);

    const seen = new Set(preferred.map((p) => p.slug));
    const pinned = properties.filter((p) => p.pinned && !seen.has(p.slug));
    const combined = [...preferred, ...pinned];
    combined.forEach((p) => seen.add(p.slug));
    const rest = properties.filter((p) => !seen.has(p.slug));
    return [...combined, ...rest].slice(0, 4);
  }, [properties]);

  const displayedItems = useMemo(() => {
    if (activeTab === "Departamentos") return apartments.slice(0, 4);
    if (activeTab === "Casas") return houses.slice(0, 4);
    return featuredSelection;
  }, [activeTab, apartments, houses, featuredSelection]);

  const categoryCards = [
    {
      title: "Departamentos",
      href: "/catalogo?categoria=Departamentos",
      count: apartments.length,
      unitLabel: apartments.length === 1 ? "unidad" : "unidades",
      operationsLabel: getCategoryOperationsLabel(apartments),
      priceHint: formatMinUsd(apartments),
      description: "1 a 3 dormitorios en B° Libertad, B° La Cruz y B° San Martín.",
      image:
        apartments.find((p) => p.slug === "edificio_jen_belgrano_200_cochera")?.image ||
        apartments[0]?.image,
    },
    {
      title: "Casas",
      href: "/catalogo?categoria=Casas",
      count: houses.length,
      unitLabel: houses.length === 1 ? "unidad" : "unidades",
      operationsLabel: getCategoryOperationsLabel(houses),
      priceHint: formatMinUsd(houses),
      description: "Plantas amplias con cochera y patio en Av. 3 de Abril y B° San Martín.",
      image:
        houses.find((p) => p.slug === "casa_venta_av_3_de_abril_1000")?.image ||
        houses[0]?.image,
    },
  ];

  const leadItem = displayedItems[0];
  const sideItems = displayedItems.slice(1);
  const catalogHref =
    activeTab === "destacadas"
      ? "/catalogo"
      : `/catalogo?categoria=${encodeURIComponent(activeTab)}`;

  return (
    <section className="max-w-7xl mx-auto px-4 py-16 sm:py-24 lg:py-28 space-y-12 sm:space-y-16">
      <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#D5D0C5]">
        <div className="space-y-3 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-accent)]">
            Propiedades · Corrientes Capital
          </p>
          <h2 className="text-3xl md:text-5xl font-sans font-medium tracking-tight leading-[1.08] text-balance">
            {SITE_CONFIG.catalogTitle}
          </h2>
          <p className="text-sm md:text-base text-[#5A5852] leading-relaxed max-w-[54ch]">
            {SITE_CONFIG.catalogSubtitle}
          </p>
        </div>

        <Link
          href="/catalogo"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)] hover:underline whitespace-nowrap shrink-0"
        >
          <span>Ver todas las propiedades ({properties.length})</span>
          <PiArrowUpRight className="w-4 h-4" />
        </Link>
      </Reveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {categoryCards.map((cat, idx) => (
          <Reveal key={cat.title} delay={idx * 80}>
            <Link
              href={cat.href}
              className="group relative aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-[#1D1E1C] block border border-[#D5D0C5]"
            >
              {cat.image && (
                <Image
                  src={cat.image}
                  alt={`${cat.title} en Corrientes Capital`}
                  fill
                  quality={90}
                  className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.04]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              )}

              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#121312]/90 via-[#121312]/35 to-transparent"
              />

              <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-7 text-white flex flex-col justify-end gap-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-white/85 tabular-nums">
                  <span>
                    {cat.count} {cat.unitLabel}
                  </span>
                  <span>·</span>
                  <span>{cat.operationsLabel}</span>
                  <span>·</span>
                  <span className="tabular-nums">{cat.priceHint}</span>
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-2xl sm:text-3xl font-sans font-medium leading-tight">
                      {cat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/85 line-clamp-2 max-w-[42ch]">
                      {cat.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center justify-center w-10 h-10 bg-white/15 group-hover:bg-[var(--brand-accent)] border border-white/30 group-hover:border-[var(--brand-accent)] text-white transition-colors shrink-0">
                    <PiArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>

      <Reveal className="space-y-6 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrar mosaico de portada">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#121312] text-white border-[#121312]"
                      : "bg-[#F4F1EA] text-[#5A5852] border-[#D5D0C5] hover:border-[#121312] hover:text-[#121312]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Link
            href={catalogHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121312] hover:text-[var(--brand-accent)] transition-colors whitespace-nowrap"
          >
            <span>
              {activeTab === "destacadas"
                ? `Explorar las ${properties.length} propiedades`
                : `Ver todos en ${activeTab}`}
            </span>
            <PiArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {displayedItems.length <= 2 ? (
          <div key={activeTab} className="animate-view-enter grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedItems.map((item) => (
              <Link
                key={item.slug}
                href={`/${item.slug}`}
                className="group relative aspect-[16/10] overflow-hidden bg-[#ECE8DF] border border-[#D5D0C5] block"
              >
                <Image
                  src={item.image}
                  alt={item.imageAlt || item.title}
                  fill
                  quality={90}
                  className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <span
                  className={`pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${getOperationBadgeClass(
                    item
                  )}`}
                >
                  {getOperationLabel(item)}
                </span>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#121312]/88 via-[#121312]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/85 tabular-nums">
                    <span>
                      {getOperationLabel(item)} · {item.neighborhood}
                    </span>
                    <span className="font-semibold text-white tabular-nums">{item.priceLabel}</span>
                  </div>
                  <h3 className="text-xl font-sans font-medium leading-snug group-hover:underline">
                    {item.title}
                  </h3>
                  <p className="text-xs text-white/80 tabular-nums">
                    {item.primaryMetric} · {item.secondaryMetric}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div key={activeTab} className="animate-view-enter grid grid-cols-1 lg:grid-cols-12 gap-4">
            {leadItem && (
              <Link
                href={`/${leadItem.slug}`}
                className="lg:col-span-7 group relative aspect-[16/10] lg:aspect-auto lg:min-h-[430px] overflow-hidden bg-[#ECE8DF] border border-[#D5D0C5] block"
              >
                <Image
                  src={leadItem.image}
                  alt={leadItem.imageAlt || leadItem.title}
                  fill
                  quality={95}
                  className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
                <span
                  className={`pointer-events-none absolute top-3.5 left-3.5 z-20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${getOperationBadgeClass(
                    leadItem
                  )}`}
                >
                  {getOperationLabel(leadItem)}
                </span>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#121312]/90 via-[#121312]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 text-white space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/85 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <PiMapPinLight className="w-3.5 h-3.5 text-white/80 shrink-0" />
                      <span>
                        {getOperationLabel(leadItem)} · {leadItem.neighborhood}
                      </span>
                    </span>
                    <span className="font-semibold text-sm sm:text-base text-white tabular-nums">
                      {leadItem.priceLabel}
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-sans font-medium leading-tight group-hover:underline">
                    {leadItem.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-white/85 tabular-nums">
                    {leadItem.primaryMetric} · {leadItem.secondaryMetric} · {leadItem.tertiaryMetric}
                  </p>
                </div>
              </Link>
            )}

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              {sideItems.map((item, idx) => (
                <Link
                  key={item.slug}
                  href={`/${item.slug}`}
                  className={`group grid grid-cols-12 border border-[#D5D0C5] bg-white hover:border-[#121312] transition-colors overflow-hidden ${
                    sideItems.length === 3 && idx === 2 ? "sm:col-span-2 lg:col-span-1" : ""
                  }`}
                >
                  <div className="col-span-5 relative min-h-[120px] sm:min-h-[132px] bg-[#ECE8DF] overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.imageAlt || item.title}
                      fill
                      quality={80}
                      className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.04]"
                      sizes="(max-width: 1024px) 40vw, 18vw"
                    />
                    <span
                      className={`pointer-events-none absolute top-2 left-2 z-20 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] ${getOperationBadgeClass(
                        item
                      )}`}
                    >
                      {getOperationLabel(item)}
                    </span>
                  </div>
                  <div className="col-span-7 p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-[#5A5852] tabular-nums">
                        <span>
                          {getOperationLabel(item)} · {item.neighborhood}
                        </span>
                        <span className="font-semibold text-xs text-[#121312] tabular-nums">
                          {item.priceLabel}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-sans font-medium text-[#121312] leading-snug line-clamp-2 group-hover:underline">
                        {item.title}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A5852] pt-1.5 border-t border-[#D5D0C5]/70">
                      <span className="truncate tabular-nums">{item.primaryMetric}</span>
                      <PiArrowUpRight className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </Reveal>
    </section>
  );
}
