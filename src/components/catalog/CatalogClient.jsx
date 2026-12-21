"use client";

import { useState, useMemo } from "react";
import Image from "@/components/property/PropertyImage";
import Link from "next/link";
import {
  PiArrowCounterClockwiseLight,
  PiArrowUpRight,
  PiListLight,
  PiMagnifyingGlassLight,
  PiMapPinLight,
  PiMapTrifoldLight,
  PiStarFill,
  PiWhatsappLogoLight,
} from "react-icons/pi";
import LocationMap3D from "@/components/property/LocationMap3D";
import { SaveProperty } from "@/components/property/SavedProperties";
import cards from "./CatalogCards.module.css";
import Reveal from "@/components/ui/Reveal";
import {
  PROPERTIES,
  SITE_CONFIG,
  buildWhatsAppUrl,
  getOperationBadgeClass,
  getOperationLabel,
  matchesOperationFilter,
} from "@/data/properties";

function normalizeQuery(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function withinUsdLimit(item, operation) {
  if (item.saleCurrency == null && item.rentCurrency == null) {
    return item.priceLabel?.startsWith("USD ") && item.priceValue > 0 && item.priceValue <= 100000;
  }
  const sale = item.forSale && item.saleCurrency === "USD" && item.salePrice > 0 && item.salePrice <= 100000;
  const rent = item.forRent && item.rentCurrency === "USD" && item.rentPrice > 0 && item.rentPrice <= 100000;
  if (operation === "Alquiler") return rent;
  if (operation === "Venta") return sale;
  return sale || rent;
}

function matchesFilter(value, selected) {
  if (!selected || selected === "Todas") return true;
  const val = String(value || "").toLowerCase();
  const sel = selected.toLowerCase();
  if (val === sel) return true;
  return val.split(/\s*[\/·,|]\s*/).some((part) => part.trim() === sel);
}

export default function CatalogClient({ properties = PROPERTIES, initialFilters = {} }) {
  const { searchLabels } = SITE_CONFIG.hero;
  const [selectedOperation, setSelectedOperation] = useState(initialFilters.operacion || "Todas");
  const [selectedCategory, setSelectedCategory] = useState(initialFilters.categoria || "Todas");
  const [selectedZone, setSelectedZone] = useState(initialFilters.zona || "Todas");
  const [selectedType, setSelectedType] = useState(initialFilters.tipo || "Todas");
  const [onlyGarage, setOnlyGarage] = useState(Boolean(initialFilters.cochera));
  const [onlyOutdoor, setOnlyOutdoor] = useState(false);
  const [under100k, setUnder100k] = useState(Boolean(initialFilters.max));
  const [sortOrder, setSortOrder] = useState("featured");
  const [searchQuery, setSearchQuery] = useState(initialFilters.q || "");
  const [alertWish, setAlertWish] = useState("");
  const [viewMode, setViewMode] = useState(initialFilters.vista === "mapa" ? "mapa" : "lista");

  const filteredItems = useMemo(() => {
    const query = normalizeQuery(searchQuery);
    const list = properties.filter((item) => {
      const matchOp = matchesOperationFilter(item, selectedOperation);
      const matchCat = matchesFilter(item.category, selectedCategory);
      const matchZone = matchesFilter(item.zoneFilter, selectedZone);
      const matchType = matchesFilter(item.typeFilter, selectedType);
      const matchGarage = !onlyGarage || item.hasGarage;
      const matchOutdoor = !onlyOutdoor || item.hasOutdoor;
      const matchPriceCap = !under100k || withinUsdLimit(item, selectedOperation);
      const matchQuery = !query || normalizeQuery(
        [item.code, item.title, item.location, item.neighborhood, item.summary].join(" ")
      ).includes(query);

      return (
        matchOp &&
        matchCat &&
        matchZone &&
        matchType &&
        matchGarage &&
        matchOutdoor &&
        matchPriceCap &&
        matchQuery
      );
    });

    if (sortOrder === "price-asc") {
      return [...list].sort((a, b) => a.priceValue - b.priceValue);
    }
    if (sortOrder === "price-desc") {
      return [...list].sort((a, b) => b.priceValue - a.priceValue);
    }
    return list;
  }, [
    properties,
    selectedOperation,
    selectedCategory,
    selectedZone,
    selectedType,
    onlyGarage,
    onlyOutdoor,
    under100k,
    sortOrder,
    searchQuery,
  ]);

  const handleReset = () => {
    setSelectedOperation("Todas");
    setSelectedCategory("Todas");
    setSelectedZone("Todas");
    setSelectedType("Todas");
    setOnlyGarage(false);
    setOnlyOutdoor(false);
    setUnder100k(false);
    setSortOrder("featured");
    setSearchQuery("");
  };

  const handleCustomAlertSubmit = (e) => {
    e.preventDefault();
    const text = [
      `Hola ${SITE_CONFIG.brandName}, quiero dejar registrada una búsqueda activa para que me avisen cuando ingrese una propiedad compatible.`,
      alertWish.trim()
        ? `Qué estoy buscando: ${alertWish.trim()}`
        : `Preferencia actual: ${selectedOperation}, ${selectedCategory}, zona ${selectedZone}, rango ${selectedType}.`,
    ].join("\n");
    window.open(buildWhatsAppUrl(text), "_blank", "noopener,noreferrer");
  };

  return (
    <main id="contenido-principal" className="flex-1 max-w-7xl w-full mx-auto px-4 pt-8 pb-24">
      <div className="pb-6 mb-10 border-b border-[#D5D0C5] space-y-4">
        <div className="bg-[#D5D0C5] text-[#121312] border border-[#D5D0C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-px">
          <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-operation" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              {searchLabels.operationLabel}
            </label>
            <select
              id="catalog-operation"
              value={selectedOperation}
              onChange={(e) => setSelectedOperation(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
            >
              {searchLabels.operationOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-category" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              {searchLabels.field1Label}
            </label>
            <select
              id="catalog-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
            >
              {searchLabels.field1Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-zone" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              {searchLabels.field2Label}
            </label>
            <select
              id="catalog-zone"
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
            >
              {searchLabels.field2Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-type" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              {searchLabels.field3Label}
            </label>
            <select
              id="catalog-type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
            >
              {searchLabels.field3Options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-sort" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              Ordenar
            </label>
            <select
              id="catalog-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-[#121312] focus:outline-none cursor-pointer"
            >
              <option value="featured">Destacadas</option>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-2 p-3.5 lg:p-4 bg-[#F4F1EA]">
            <label htmlFor="catalog-search" className="block text-[11px] font-medium text-[#5A5852] mb-1">
              Calle o barrio
            </label>
            <div className="relative">
              <PiMagnifyingGlassLight className="w-3.5 h-3.5 absolute left-0 top-1/2 -translate-y-1/2 text-[#5A5852]" />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ej. Belgrano"
                className="w-full pl-5 pr-1 bg-transparent text-sm font-semibold text-[#121312] placeholder:font-normal placeholder:text-[#5A5852]/70 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              aria-pressed={onlyGarage}
              onClick={() => setOnlyGarage((prev) => !prev)}
              className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                onlyGarage
                  ? "bg-[var(--brand-accent)] text-white border-[var(--brand-accent)]"
                  : "bg-white/80 text-[#5A5852] border-[#D5D0C5] hover:border-[#121312] hover:text-[#121312]"
              }`}
            >
              Con cochera
            </button>
            <button
              type="button"
              aria-pressed={onlyOutdoor}
              onClick={() => setOnlyOutdoor((prev) => !prev)}
              className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                onlyOutdoor
                  ? "bg-[var(--brand-accent)] text-white border-[var(--brand-accent)]"
                  : "bg-white/80 text-[#5A5852] border-[#D5D0C5] hover:border-[#121312] hover:text-[#121312]"
              }`}
            >
              Balcón o patio
            </button>
            <button
              type="button"
              aria-pressed={under100k}
              onClick={() => setUnder100k((prev) => !prev)}
              className={`px-3 py-1.5 border transition-colors cursor-pointer ${
                under100k
                  ? "bg-[var(--brand-accent)] text-white border-[var(--brand-accent)]"
                  : "bg-white/80 text-[#5A5852] border-[#D5D0C5] hover:border-[#121312] hover:text-[#121312]"
              }`}
            >
              Hasta USD 100.000
            </button>
            {(selectedOperation !== "Todas" ||
              selectedCategory !== "Todas" ||
              selectedZone !== "Todas" ||
              selectedType !== "Todas" ||
              onlyGarage ||
              onlyOutdoor ||
              under100k ||
              searchQuery) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2 py-1.5 font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                <PiArrowCounterClockwiseLight className="w-3.5 h-3.5" />
                <span>Limpiar</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span role="status" className="text-[#5A5852] tabular-nums">
              <strong key={filteredItems.length} className="cc-count text-[#121312]">{filteredItems.length}</strong> de{" "}
              {properties.length} {SITE_CONFIG.unitPlural.toLowerCase()}
            </span>

            <div className="inline-flex border border-[#D5D0C5]" role="group" aria-label="Vista del catálogo">
              <button
                type="button"
                aria-pressed={viewMode === "lista"}
                onClick={() => setViewMode("lista")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  viewMode === "lista"
                    ? "bg-[#121312] text-white"
                    : "bg-white text-[#5A5852] hover:text-[#121312]"
                }`}
              >
                <PiListLight className="w-3.5 h-3.5" />
                <span>Lista</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "mapa"}
                onClick={() => setViewMode("mapa")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  viewMode === "mapa"
                    ? "bg-[#121312] text-white"
                    : "bg-white text-[#5A5852] hover:text-[#121312]"
                }`}
              >
                <PiMapTrifoldLight className="w-3.5 h-3.5" />
                <span>Mapa</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "mapa" ? (
        <div key="view-mapa" className="animate-view-enter space-y-4">
          {filteredItems.length === 0 && (
            <div className="p-4 border border-[#D5D0C5] bg-[#ECE8DF] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[#121312]">
                No hay {SITE_CONFIG.unitPlural.toLowerCase()} que coincidan con esa combinación.
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1.5 bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white font-semibold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Limpiar filtros
              </button>
            </div>
          )}
          {filteredItems.some((item) => item.mapCoords) && (
            <LocationMap3D key="catalog-map" properties={filteredItems} tall interactiveZoom />
          )}
          {filteredItems.some((item) => !item.mapCoords) && (
            <button type="button" onClick={() => setViewMode("lista")} className="text-sm text-[var(--brand-accent)] hover:underline">
              Hay propiedades sin ubicación en el mapa. Ver la lista completa
            </button>
          )}
        </div>
      ) : filteredItems.length === 0 ? (
        <div key="view-empty" className="animate-view-enter py-16 text-center space-y-4 border-b border-[#D5D0C5]">
          <p className="text-2xl font-sans font-medium">
            No hay {SITE_CONFIG.unitPlural.toLowerCase()} que coincidan con esa combinación
          </p>
          <p className="text-sm text-[#5A5852] max-w-md mx-auto">
            Probá quitar un filtro o contanos qué buscás para que te avisemos cuando ingrese una opción.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="px-6 py-3 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Ver todas las opciones
          </button>
        </div>
      ) : (
        <div key="view-lista" className={`animate-view-enter ${cards.results}`}>
          {filteredItems.map((item, idx) => {
            const itemWaUrl = buildWhatsAppUrl(
              `Hola ${SITE_CONFIG.brandName}, consulto por ${item.title} (${item.code}) en ${item.location}. Valor publicado: ${item.priceLabel}.`
            );
            const photoCount = item.gallery?.length || 1;
            const cardBody = (
              <article className="group h-full flex flex-col justify-between gap-5">
                <div className="space-y-4 flex-1 flex flex-col">
                  <div className={cards.photo}>
                    <Link href={`/${item.slug}`}>
                      <Image
                        src={item.image}
                        alt={item.imageAlt || item.title}
                        fill
                        priority={idx < 2}
                        quality={80}
                        className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.03]"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </Link>
                    <div className={cards.tools}>
                      <span className={getOperationBadgeClass(item)}>{getOperationLabel(item)}</span>
                      <SaveProperty item={item} compact />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5D0C5] pb-2.5 text-xs shrink-0">
                    <span className="inline-flex items-center gap-1.5 text-[#5A5852] tabular-nums min-w-0">
                      {item.pinned && (
                        <PiStarFill
                          className="w-3.5 h-3.5 text-[var(--brand-gold-accent)] shrink-0"
                          aria-label="Propiedad destacada"
                        />
                      )}
                      <span className="truncate">
                        {item.category} · {photoCount} {photoCount === 1 ? "foto" : "fotos"}
                      </span>
                    </span>
                    <span className="font-semibold text-base text-[#121312] tabular-nums">
                      {item.priceLabel}
                    </span>
                  </div>

                  <div className="space-y-2 flex-1 flex flex-col">
                    <p className="inline-flex items-center gap-1.5 text-xs text-[#5A5852] min-w-0 max-w-full">
                      <PiMapPinLight className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </p>

                    <Link href={`/${item.slug}`} className="block">
                      <h2 className="text-2xl font-sans font-medium tracking-tight leading-snug line-clamp-2 md:min-h-[2.6em] group-hover:underline">
                        {item.title}
                      </h2>
                    </Link>

                    <p className="text-sm text-[#5A5852] leading-relaxed line-clamp-2 md:min-h-[2.85em]">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#D5D0C5] space-y-4 shrink-0">
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium tabular-nums">
                    {[
                      item.bedrooms > 0 && `${item.bedrooms} ${item.bedrooms === 1 ? "dormitorio" : "dormitorios"}`,
                      item.bathrooms > 0 && `${item.bathrooms} ${item.bathrooms === 1 ? "baño" : "baños"}`,
                      item.totalM2 > 0 ? `${item.totalM2} m² totales` : item.coveredM2 > 0 && `${item.coveredM2} m² cubiertos`,
                      item.hasGarage && "Cochera",
                    ].filter(Boolean).join(" · ") || item.primaryMetric}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <a
                      href={itemWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5852] hover:text-[#121312] hover:underline"
                    >
                      <PiWhatsappLogoLight className="w-4 h-4 shrink-0" />
                      <span>WhatsApp directo</span>
                    </a>

                    <Link
                      href={`/${item.slug}`}
                      className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.98] text-white text-xs font-medium transition-all duration-200 whitespace-nowrap"
                    >
                      <span>{SITE_CONFIG.detailCtaLabel}</span>
                      <PiArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  </div>
                </div>
              </article>
            );

            return idx < 2 ? (
              <div key={item.slug} className="h-full">
                {cardBody}
              </div>
            ) : (
              <Reveal key={item.slug} delay={(idx % 2) * 50} className="h-full">
                {cardBody}
              </Reveal>
            );
          })}
        </div>
      )}

      <Reveal className="mt-16 sm:mt-20 border border-[#D5D0C5] bg-[#ECE8DF] p-5 sm:p-7 md:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="lg:col-span-5 space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
              Búsqueda personalizada
            </span>
            <h2 className="text-2xl md:text-3xl font-sans font-medium tracking-tight">
              ¿Buscás otra propiedad?
            </h2>
            <p className="text-sm text-[#5A5852] leading-relaxed">
              Contanos qué propiedad necesitás y te avisamos por WhatsApp apenas ingrese una opción acorde.
            </p>
          </div>

          <form onSubmit={handleCustomAlertSubmit} className="lg:col-span-7 flex flex-col sm:flex-row gap-3">
            <label htmlFor="custom-alert-input" className="sr-only">
              Describí qué propiedad buscás
            </label>
            <input
              id="custom-alert-input"
              type="text"
              value={alertWish}
              onChange={(e) => setAlertWish(e.target.value)}
              placeholder="Ej: Depto 2 dormitorios con cochera en B° Libertad hasta USD 120.000"
              className="flex-1 min-w-0 h-12 px-4 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/70 focus:outline-none focus:border-[var(--brand-accent)]"
            />
            <button
              type="submit"
              className="h-12 px-5 sm:px-6 w-full sm:w-auto rounded-none bg-[#121312] hover:bg-[var(--brand-accent)] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <PiWhatsappLogoLight className="w-4 h-4 shrink-0" />
              <span>Avisarme por WhatsApp</span>
            </button>
          </form>
        </div>
      </Reveal>
    </main>
  );
}
