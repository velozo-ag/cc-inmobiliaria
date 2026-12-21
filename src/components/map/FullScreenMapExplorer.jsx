"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "@/components/property/PropertyImage";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";
import styles from "./Explorer.module.css";
import { SaveProperty } from "@/components/property/SavedProperties";
import {
  PiArrowClockwiseLight,
  PiArrowCounterClockwiseLight,
  PiArrowUpRight,
  PiBedLight,
  PiBathtubLight,
  PiCarLight,
  PiRulerLight,
  PiImagesLight,
  PiCornersOutLight,
  PiCubeLight,
  PiListLight,
  PiMagnifyingGlassLight,
  PiMapPinLight,
  PiMapTrifoldLight,
  PiSpinnerGapLight,
  PiSquareLight,
  PiWhatsappLogoLight,
  PiXLight,
} from "react-icons/pi";
import {
  PROPERTIES,
  SITE_CONFIG,
  buildWhatsAppUrl,
  getOperationBadgeClass,
  getOperationLabel,
  matchesOperationFilter,
} from "@/data/properties";
import { loadMaplibreGl } from "@/lib/loadMaplibre";
import {
  DEFAULT_CITY_CENTER,
  MAP_STYLE_URL,
  applyMarkerStyle,
  buildMarkerNode,
  createOfficeMarkerElement,
} from "@/lib/mapMarkers";

const OPERATION_PILLS = ["Todas", "Venta", "Alquiler"];

function normalizeSearch(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function PropertyFacts({ item }) {
  const area = item.totalM2 || item.coveredM2;
  const facts = [
    area > 0 && [PiRulerLight, `${area} m²`, item.totalM2 ? "Superficie total" : "Superficie cubierta"],
    item.bedrooms > 0 && [PiBedLight, `${item.bedrooms} dorm.`, "Dormitorios"],
    item.bathrooms > 0 && [PiBathtubLight, `${item.bathrooms} ${item.bathrooms === 1 ? "baño" : "baños"}`, "Baños"],
    item.hasGarage && [PiCarLight, "Cochera", "Cochera"],
  ].filter(Boolean);
  return (
    <span className={styles.facts}>
      {facts.length ? facts.map(([Icon, text, label]) => (
        <span key={label} title={label}><Icon />{text}</span>
      )) : item.primaryMetric}
    </span>
  );
}

export default function FullScreenMapExplorer({
  properties = PROPERTIES,
  initialSelectedSlug = "",
}) {
  const [zoneFilter, setZoneFilter] = useState("Todos");
  const [operationFilter, setOperationFilter] = useState("Todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState(() =>
    properties.some((p) => p.slug === initialSelectedSlug) ? initialSelectedSlug : ""
  );
  const [detailPhotoIdx, setDetailPhotoIdx] = useState(0);
  const [detailOpen, setDetailOpen] = useState(Boolean(selectedSlug));
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileListOpen, setMobileListOpen] = useState(false);
  const [is3D, setIs3D] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const listRef = useRef(null);
  const detailRef = useRef(null);
  const searchRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const maplibreglRef = useRef(null);
  const markersRef = useRef(new Map());
  const cardRefs = useRef(new Map());
  const [area, setArea] = useState(null);
  const [moved, setMoved] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const visiblePropertiesRef = useRef([]);
  const is3DRef = useRef(false);
  const hasFittedOnceRef = useRef(false);
  const selectedSlugRef = useRef(selectedSlug);

  const neighborhoods = useMemo(() => {
    const unique = Array.from(new Set(properties.map((p) => p.neighborhood).filter(Boolean)));
    return ["Todos", ...unique];
  }, [properties]);

  const effectiveZoneFilter = neighborhoods.includes(zoneFilter) ? zoneFilter : "Todos";

  const visibleProperties = useMemo(() => {
    const query = normalizeSearch(searchQuery);
    return properties.filter((item) => {
      const matchZone =
        effectiveZoneFilter === "Todos" || item.neighborhood === effectiveZoneFilter;
      const matchOp = matchesOperationFilter(item, operationFilter);
      const { mapCoords } = item;
      if (area && (!mapCoords || !area.contains([mapCoords.lng, mapCoords.lat]))) return false;
      const fields = [item.code, item.title, item.location, item.neighborhood, mapCoords?.streetLabel];
      return matchZone && matchOp && (!query || normalizeSearch(fields.join(" ")).includes(query));
    });
  }, [properties, effectiveZoneFilter, operationFilter, searchQuery, area]);

  const selectedProperty = useMemo(
    () => properties.find((p) => p.slug === selectedSlug) || null,
    [properties, selectedSlug]
  );
  const activeSlug = detailOpen ? selectedProperty?.slug : null;

  useEffect(() => {
    visiblePropertiesRef.current = visibleProperties;
  }, [visibleProperties]);

  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);

  useLayoutEffect(() => {
    selectedSlugRef.current = activeSlug || "";
  }, [activeSlug]);

  const panelInsets = () => {
    const desktop = window.matchMedia("(min-width: 48rem)").matches;
    const list = listRef.current;
    const detail = detailRef.current;
    const showList = list.closest("main").dataset.list === "true";
    const showDetail = !detail.inert;
    const left = desktop ? (showList ? list.offsetWidth : 0) + (showDetail ? detail.offsetWidth : 0) : 0;
    const bottom = !desktop && showDetail ? detail.offsetHeight : 0;
    return { left, bottom, offset: [left / 2, -bottom / 2] };
  };

  const fitBoundsForList = (list, instant = false, pitchVal = 0) => {
    const map = mapRef.current;
    const ml = maplibreglRef.current;
    if (!map || !ml) return;

    const { left, bottom, offset } = panelInsets();

    const coordsList = list
      .map((p) => p.mapCoords)
      .filter((c) => c && typeof c.lng === "number" && typeof c.lat === "number");

    if (coordsList.length === 0) return;

    if (coordsList.length === 1) {
      map.flyTo({
        center: [coordsList[0].lng, coordsList[0].lat],
        offset,
        zoom: 15.6,
        pitch: pitchVal,
        bearing: pitchVal > 0 ? -16 : 0,
        duration: instant ? 0 : 620,
      });
      return;
    }

    const bounds = new ml.LngLatBounds();
    coordsList.forEach((c) => bounds.extend([c.lng, c.lat]));
    if (effectiveZoneFilter === "Todos" && operationFilter === "Todas" && !searchQuery.trim()) {
      bounds.extend([SITE_CONFIG.officeCoords.lng, SITE_CONFIG.officeCoords.lat]);
    }

    const mapWidth = containerRef.current?.clientWidth || 700;
    const sidePad = Math.min(92, Math.floor((mapWidth - left) / 4));

    map.fitBounds(bounds, {
      padding: { top: Math.min(108, containerRef.current.clientHeight / 3), bottom: bottom + 42, left: left + sidePad, right: sidePad },
      maxZoom: 14.8,
      pitch: pitchVal,
      bearing: pitchVal > 0 ? -16 : 0,
      duration: instant ? 0 : 650,
    });
  };

  const flyToProperty = (prop) => {
    if (!prop?.mapCoords) return;

    const runFly = () => {
      const map = mapRef.current;
      if (!map || selectedSlugRef.current !== prop.slug) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const shouldUse3D = is3DRef.current;

      if (shouldUse3D && map.getLayer("building-3d")) {
        map.setLayoutProperty("building-3d", "visibility", "visible");
        setIs3D(true);
      }

      const opts = {
        center: [prop.mapCoords.lng, prop.mapCoords.lat],
        offset: panelInsets().offset,
        zoom: 16.2,
        pitch: shouldUse3D ? 48 : 0,
        bearing: shouldUse3D ? -16 : 0,
      };
      if (reduced) map.easeTo({ ...opts, duration: 0 });
      else map.flyTo({ ...opts, duration: 720, curve: 1.18, essential: true });
    };

    requestAnimationFrame(runFly);
  };

  const highlightPin = (slug, active) => {
    const pin = markersRef.current.get(slug);
    if (pin && slug !== selectedSlugRef.current) {
      pin.element.style.zIndex = active ? "20" : "10";
      pin.element.toggleAttribute("data-highlight", active);
    }
  };

  const handleSelectProperty = (prop, scrollCardIntoView = false) => {
    if (!prop) return;
    highlightPin(prop.slug, false);
    setMoved(false);
    setSelectedSlug(prop.slug);
    setDetailOpen(true);
    setDetailPhotoIdx(0);
    setHoveredCard(null);
    setMobileListOpen(false);
    flyToProperty(prop);

    if (scrollCardIntoView) {
      const cardEl = cardRefs.current.get(prop.slug);
      const list = cardEl?.parentElement;
      if (list) {
        const cardRect = cardEl.getBoundingClientRect();
        const listRect = list.getBoundingClientRect();
        const delta = cardRect.top < listRect.top || cardRect.height > listRect.height
          ? cardRect.top - listRect.top
          : Math.max(0, cardRect.bottom - listRect.bottom);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (delta) list.scrollBy({ top: delta, behavior: reduced ? "instant" : "smooth" });
      }
    }
  };

  const handleCloseDetail = () => {
    if (selectedSlugRef.current) mapRef.current?.stop();
    setDetailOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setMobileListOpen(false);
      if (selectedSlugRef.current) {
        handleCloseDetail();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map = null;
    let rafId = 0;
    let fallbackTimer = 0;
    const activeMarkers = markersRef.current;
    const timeout = window.setTimeout(() => {
      if (!cancelled) setMapError(true);
    }, 15000);
    hasFittedOnceRef.current = false;

    loadMaplibreGl()
      .then((maplibregl) => {
        if (cancelled) return;
        maplibreglRef.current = maplibregl;

        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.js`);
        }

        const initialList = visiblePropertiesRef.current;
        const initialFocus =
          initialList.find((p) => p.slug === selectedSlugRef.current) || null;
        const startCenter = initialFocus?.mapCoords
          ? [initialFocus.mapCoords.lng, initialFocus.mapCoords.lat]
          : DEFAULT_CITY_CENTER;

        map = new maplibregl.Map({
          container,
          style: MAP_STYLE_URL,
          center: startCenter,
          zoom: initialFocus ? 16 : 13.5,
          minZoom: 4,
          maxZoom: 18.5,
          pitch: 0,
          bearing: 0,
          maxPitch: 60,
          cooperativeGestures: false,
          scrollZoom: true,
        });

        if (map.scrollZoom) {
          if (typeof map.scrollZoom.setWheelZoomRate === "function") {
            map.scrollZoom.setWheelZoomRate(1 / 210);
          }
          if (typeof map.scrollZoom.setZoomRate === "function") {
            map.scrollZoom.setZoomRate(1 / 75);
          }
        }

        mapRef.current = map;
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

        const markLoaded = () => {
          if (cancelled || !map) return;
          window.clearTimeout(timeout);
          window.clearTimeout(fallbackTimer);
          setMapError(false);
          map.resize();
          setMapReady(true);
        };

        map.on("style.load", () => {
          if (cancelled || !map) return;
          if (map.getLayer("building-3d")) {
            map.setLayoutProperty("building-3d", "visibility", "none");
          }
          map.resize();
          const focus = visiblePropertiesRef.current.find((p) => p.slug === selectedSlugRef.current);
          if (focus) {
            flyToProperty(focus);
          } else {
            fitBoundsForList(visiblePropertiesRef.current, true, 0);
          }
          hasFittedOnceRef.current = true;
          fallbackTimer = window.setTimeout(markLoaded, 1100);
        });

        map.on("load", markLoaded);
        map.once("idle", markLoaded);
        map.on("movestart", () => setHoveredCard(null));
        map.on("moveend", (event) => {
          if (event.originalEvent) setMoved(true);
        });
        map.on("click", (event) => {
          if (event.originalEvent.target.closest(".maplibregl-marker")) return;
          setHoveredCard(null);
          handleCloseDetail();
        });

        rafId = requestAnimationFrame(() => {
          if (map) map.resize();
        });

        new maplibregl.Marker({ element: createOfficeMarkerElement(), anchor: "bottom" })
          .setLngLat([SITE_CONFIG.officeCoords.lng, SITE_CONFIG.officeCoords.lat])
          .addTo(map);

      })
      .catch(() => {
        if (!cancelled) setMapError(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      window.clearTimeout(fallbackTimer);
      if (rafId) cancelAnimationFrame(rafId);
      activeMarkers.forEach(({ marker }) => marker.remove());
      activeMarkers.clear();
      if (map) map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = maplibreglRef.current;
    const container = containerRef.current;
    if (!map || !ml || !container || !mapReady) return;

    setHoveredCard(null);

    const list = visibleProperties;
    const retained = new Set(list);
    markersRef.current.forEach(({ marker, prop }, slug) => {
      if (retained.has(prop)) return;
      marker.remove();
      markersRef.current.delete(slug);
    });
    list.forEach((prop) => {
      if (!prop.mapCoords || markersRef.current.has(prop.slug)) return;
      const isSel = prop.slug === selectedSlugRef.current;

      const node = buildMarkerNode(
        prop,
        isSel,
        false,
        (e) => {
          e.stopPropagation();
          handleSelectProperty(prop, true);
        },
        () => {
          if (!map) return;
          if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          if (prop.slug === selectedSlugRef.current) return;
          const point = map.project([prop.mapCoords.lng, prop.mapCoords.lat]);
          const rect = container.getBoundingClientRect();
          const { left } = panelInsets();
          const halfW = 128;
          const clampedX = Math.min(Math.max(point.x, left + halfW), Math.max(left + halfW, rect.width - halfW));
          const placeBelow = point.y < 265;
          const topY = placeBelow
            ? Math.min(point.y + 12, Math.max(12, rect.height - 255))
            : point.y - 38;
          setHoveredCard({ prop, x: clampedX, y: topY, placeBelow });
        },
        () => {
          setHoveredCard((curr) => (curr?.prop?.slug === prop.slug ? null : curr));
        }
      );

      const marker = new ml.Marker({ element: node, anchor: "bottom" })
        .setLngLat([prop.mapCoords.lng, prop.mapCoords.lat])
        .addTo(map);

      markersRef.current.set(prop.slug, { marker, element: node, prop });
    });

    if (!area && hasFittedOnceRef.current && list.length > 0 && !selectedSlugRef.current) {
      fitBoundsForList(list, false, is3DRef.current ? 46 : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleProperties, area, mapReady]);

  useEffect(() => {
    markersRef.current.forEach(({ element }, slug) => {
      applyMarkerStyle(element, slug === activeSlug, false);
    });
  }, [activeSlug, mapReady]);

  const handleToggle3D = () => {
    const next3D = !is3D;
    setIs3D(next3D);
    const map = mapRef.current;
    if (!map) return;

    if (map.getLayer("building-3d")) {
      map.setLayoutProperty("building-3d", "visibility", next3D ? "visible" : "none");
    }

    map.easeTo({
      pitch: next3D ? 46 : 0,
      bearing: next3D ? -16 : 0,
      duration: 600,
    });
  };

  const handleRotate = (delta) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: map.getBearing() + delta, duration: 400 });
  };

  const selectedGoogleMapsUrl = activeSlug && selectedProperty?.mapCoords
    ? `https://www.google.com/maps/search/?api=1&query=${selectedProperty.mapCoords.lat},${selectedProperty.mapCoords.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE_CONFIG.addressDisplay)}`;

  const selectedWhatsappUrl = selectedProperty
    ? buildWhatsAppUrl(
        `Hola ${SITE_CONFIG.brandName}, vi en el mapa la propiedad ${selectedProperty.title} en ${selectedProperty.location} (${selectedProperty.code} · ${selectedProperty.priceLabel}) y quiero coordinar una visita.`
      )
    : buildWhatsAppUrl();

  const selectedGallery = useMemo(() => {
    if (!selectedProperty) return [];
    const photos = Array.isArray(selectedProperty.gallery) ? selectedProperty.gallery : [];
    return [...new Set([selectedProperty.image, ...photos].filter(Boolean))];
  }, [selectedProperty]);

  const activeDetailPhoto =
    selectedGallery[detailPhotoIdx] || selectedGallery[0] || selectedProperty?.image || "";

  const hoverPreviewCard = hoveredCard && (
    <div
      className={`hidden md:block pointer-events-none absolute z-40 w-60 -translate-x-1/2 ${
        hoveredCard.placeBelow ? "translate-y-0" : "-translate-y-full"
      } bg-[#F4F1EA] border border-[#121312] shadow-[0_14px_30px_rgba(18,19,18,0.24)] overflow-hidden`}
      style={{ left: hoveredCard.x, top: hoveredCard.y }}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECE8DF]">
        {hoveredCard.prop.image && (
          <Image
            key={hoveredCard.prop.slug}
            src={hoveredCard.prop.image}
            alt={hoveredCard.prop.imageAlt || hoveredCard.prop.title}
            fill
            quality={75}
            className="object-cover"
            sizes="240px"
          />
        )}
        <span
          className={`pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] ${getOperationBadgeClass(
            hoveredCard.prop
          )}`}
        >
          {getOperationLabel(hoveredCard.prop)}
        </span>
      </div>
      <div className="p-3 space-y-1">
        <div className="flex items-center justify-between text-[10px] tabular-nums">
          <span className="text-[var(--brand-accent)] font-semibold">
            {hoveredCard.prop.neighborhood}
          </span>
          <span className="text-[#121312] font-semibold tabular-nums">
            {hoveredCard.prop.priceLabel}
          </span>
        </div>
        <p className="font-sans text-sm font-medium text-[#121312] leading-snug line-clamp-1">
          {hoveredCard.prop.title}
        </p>
        <p className="text-[11px] text-[#5A5852] truncate">{hoveredCard.prop.primaryMetric}</p>
      </div>
    </div>
  );

  const resetArea = () => {
    setArea(null);
    setMoved(false);
    handleCloseDetail();
  };

  const clearFilters = () => {
    resetArea();
    setZoneFilter("Todos");
    setOperationFilter("Todas");
    setSearchQuery("");
  };

  const listPanelContent = (
    <>
      <header className={styles.listHead}>
        <div className={styles.heading}>
          <h2>Propiedades</h2>
          <button type="button" className={styles.close} aria-label="Cerrar listado"
            onClick={() => {
              if (window.matchMedia("(min-width: 48rem)").matches) setSidebarOpen(false);
              else setMobileListOpen(false);
            }}>
            <PiXLight size={21} />
          </button>
        </div>
        <form className={styles.search} role="search" onSubmit={(event) => {
          event.preventDefault();
          if (visibleProperties.length === 1) handleSelectProperty(visibleProperties[0]);
          else event.currentTarget.querySelector("input").blur();
        }}>
          <PiMagnifyingGlassLight size={21} />
          <input type="search" ref={searchRef} placeholder="Calle o barrio" value={searchQuery}
            autoComplete="off" aria-label="Buscar por calle o barrio"
            onChange={(event) => { resetArea(); setSearchQuery(event.target.value); }} />
          {searchQuery && (
            <button type="button" aria-label="Limpiar búsqueda" onClick={() => {
              resetArea();
              setSearchQuery("");
              searchRef.current?.focus();
            }}><PiXLight size={18} /></button>
          )}
        </form>
        <div className={styles.operations} role="group" aria-label="Operación">
          {OPERATION_PILLS.map((op) => (
            <button key={op} type="button" aria-pressed={operationFilter === op}
              onClick={() => { resetArea(); setOperationFilter(op); }}>
              {op}
            </button>
          ))}
        </div>
        <div className={styles.resultLine}>
          <span role="status">
            <strong className="cc-count" key={visibleProperties.length}>{visibleProperties.length}</strong>
            {visibleProperties.length === 1 ? " resultado" : " resultados"}
          </span>
          {area || searchQuery || operationFilter !== "Todas" || effectiveZoneFilter !== "Todos" ? (
            <button type="button" onClick={clearFilters}>Limpiar filtros</button>
          ) : (
            <Link href="/catalogo">Catálogo <PiArrowUpRight /></Link>
          )}
        </div>
      </header>
      <div className={styles.results}>
        {!visibleProperties.length && (
          <div className={styles.empty}>
            <h3>Sin coincidencias</h3>
            <p>Probá con otra calle o ampliá la zona.</p>
            <button type="button" onClick={clearFilters}>Ver todas las propiedades</button>
          </div>
        )}
        {visibleProperties.map((item) => (
          <article key={item.slug} className={styles.card} data-selected={activeSlug === item.slug}
            ref={(el) => {
              if (el) cardRefs.current.set(item.slug, el);
              else cardRefs.current.delete(item.slug);
            }}
            onMouseEnter={() => highlightPin(item.slug, true)}
            onMouseLeave={() => highlightPin(item.slug, false)}>
            <button type="button" className={styles.cardButton}
              aria-pressed={activeSlug === item.slug} aria-controls="map-detail"
              onFocus={() => highlightPin(item.slug, true)}
              onBlur={() => highlightPin(item.slug, false)}
              onClick={() => handleSelectProperty(item)}>
              <span className={styles.photo}>
                {item.image && <Image src={item.image} alt="" fill quality={75} sizes="(max-width: 767px) 92vw, 310px" />}
                <span className={styles.operation}>{getOperationLabel(item)}</span>
                {item.gallery?.length > 1 && (
                  <span className={styles.photoCount}><PiImagesLight size={15} /> {item.gallery.length}</span>
                )}
              </span>
              <span className={styles.price}>{item.priceLabel}</span>
              <span className={styles.cardTitle}>{item.title}</span>
              <span className={styles.address}><PiMapPinLight />{item.neighborhood || item.location}{!item.mapCoords && " · Sin pin"}</span>
              <PropertyFacts item={item} />
              <span className={styles.cardFoot}>
                <span>{activeSlug === item.slug ? "Seleccionada" : "Ver resumen"}</span>
              </span>
            </button>
            <div className={styles.save}><SaveProperty item={item} compact /></div>
          </article>
        ))}
      </div>
    </>
  );

  const subnavDetailContent = selectedProperty && (
    <>
      <header className={styles.detailHead}>
        <span>{getOperationLabel(selectedProperty)}</span>
        <button type="button" className={styles.close} aria-label="Cerrar resumen" onClick={handleCloseDetail}>
          <PiXLight size={21} />
        </button>
      </header>
      <div key={selectedProperty.slug} className={styles.summary}>
        <div className={styles.photo}>
          <Link href={`/${selectedProperty.slug}`} aria-label={`Ver ficha de ${selectedProperty.title}`}>
            {activeDetailPhoto && <Image key={activeDetailPhoto} src={activeDetailPhoto} alt={selectedProperty.imageAlts?.[activeDetailPhoto] || selectedProperty.title}
              fill loading="eager" quality={80} sizes="(max-width: 767px) 100vw, 380px" />}
          </Link>
          {selectedGallery.length > 1 && (
            <span className={styles.photoCount}><PiImagesLight size={16} /> {detailPhotoIdx + 1} / {selectedGallery.length}</span>
          )}
        </div>
        {selectedGallery.length > 1 && (
          <div className={styles.thumbs} role="group" aria-label="Fotos de la propiedad">
            {selectedGallery.map((src, index) => (
              <button key={src} type="button" aria-label={`Ver foto ${index + 1}`}
                aria-pressed={detailPhotoIdx === index} onClick={() => setDetailPhotoIdx(index)}>
                <Image src={src} alt="" fill sizes="64px" quality={75} />
              </button>
            ))}
          </div>
        )}
        <div className={styles.description}>
          <div className={styles.price}>{selectedProperty.priceLabel}</div>
          <h2>{selectedProperty.title}</h2>
          <p className={styles.address}><PiMapPinLight />{selectedProperty.location}{!selectedProperty.mapCoords && " · Sin pin"}</p>
          <PropertyFacts item={selectedProperty} />
          {selectedProperty.summary && <p className={styles.excerpt}>{selectedProperty.summary}</p>}
        </div>
      </div>
      <footer className={styles.actions}>
        <Link href={`/${selectedProperty.slug}`} className={styles.primary}>
          Ver ficha completa <PiArrowUpRight size={17} />
        </Link>
        <div>
          <SaveProperty item={selectedProperty} />
          {selectedProperty.mapCoords && (
            <a href={selectedGoogleMapsUrl} target="_blank" rel="noopener noreferrer"><PiMapTrifoldLight />Mapa</a>
          )}
          <a href={selectedWhatsappUrl} target="_blank" rel="noopener noreferrer"><PiWhatsappLogoLight />WhatsApp</a>
        </div>
      </footer>
    </>
  );

  return (
    <main
      data-lenis-prevent
      id="contenido-principal"
      data-list={sidebarOpen}
      data-detail={Boolean(activeSlug)}
      data-mobile-list={mobileListOpen}
      className={`${styles.explorer} w-full border-t border-[#D5D0C5] bg-[#ECE8DF]`}
    >
      <h1 className="sr-only">Mapa interactivo de propiedades en Corrientes Capital</h1>

      <aside ref={listRef} id="map-list" aria-label="Listado de propiedades en el mapa" className={styles.list}>
        {listPanelContent}
      </aside>

      <aside ref={detailRef} id="map-detail"
        aria-label={activeSlug ? `Resumen de ${selectedProperty.title}` : "Resumen de propiedad"}
        inert={!activeSlug}
        className={styles.detail}
      >
        {subnavDetailContent}
      </aside>

      <div onMouseLeave={() => setHoveredCard(null)} className={styles.viewport}>
        <div className={styles.toolbar}>
          <button type="button" aria-controls="map-list" className={styles.reopen}
            onClick={() => {
              if (window.matchMedia("(min-width: 48rem)").matches) {
                setSidebarOpen(true);
                if (activeSlug) flyToProperty(selectedProperty);
              } else {
                handleCloseDetail();
                setMobileListOpen(true);
              }
            }}>
            <PiListLight size={18} /> Ver lista ({visibleProperties.length})
          </button>
          <select aria-label="Filtrar por barrio" value={effectiveZoneFilter}
            onChange={(event) => { resetArea(); setZoneFilter(event.target.value); }}>
            {neighborhoods.map((hood) => (
              <option key={hood} value={hood}>{hood === "Todos" ? "Todos los barrios" : hood}</option>
            ))}
          </select>
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            {mapReady && (moved || area) && (
              <button
                type="button"
                className="flex items-center gap-1 bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-xs font-semibold px-3 h-9 shadow-sm cursor-pointer"
                onClick={() => {
                  if (!moved) return resetArea();
                  const map = mapRef.current;
                  const { left, bottom } = panelInsets();
                  const { clientWidth, clientHeight } = containerRef.current;
                  const bounds = new maplibreglRef.current.LngLatBounds();
                  for (const x of [left, clientWidth]) {
                    for (const y of [0, clientHeight - bottom]) bounds.extend(map.unproject([x, y]));
                  }
                  handleCloseDetail();
                  setArea(bounds);
                  setSidebarOpen(true);
                  setMoved(false);
                }}
              >
                {moved ? <PiMagnifyingGlassLight /> : <PiXLight />}
                {moved ? "Buscar en esta zona" : "Quitar zona"}
              </button>
            )}
            <button
              type="button"
              aria-label="Encuadrar propiedades"
              onClick={() => { setMoved(false); fitBoundsForList(visibleProperties, false, is3D ? 46 : 0); }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#D5D0C5] bg-[#F4F1EA]/95 hover:border-[#121312] text-xs font-medium text-[#121312] transition-colors cursor-pointer"
            >
              <PiCornersOutLight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span className="hidden lg:inline">Encuadrar</span>
            </button>

            <button
              type="button"
              onClick={handleToggle3D}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                is3D
                  ? "bg-[#121312] text-white border-[#121312]"
                  : "bg-[#F4F1EA]/95 text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
              }`}
            >
              {is3D ? (
                <>
                  <PiSquareLight className="w-3.5 h-3.5" />
                  <span>2D</span>
                </>
              ) : (
                <>
                  <PiCubeLight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                  <span>3D</span>
                </>
              )}
            </button>

            {is3D && (
              <div className="hidden lg:inline-flex border border-[#D5D0C5] bg-[#F4F1EA]/95">
                <button
                  type="button"
                  onClick={() => handleRotate(-30)}
                  aria-label="Rotar a la izquierda"
                  className="p-1.5 hover:bg-white text-[#121312] cursor-pointer transition-colors"
                >
                  <PiArrowCounterClockwiseLight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRotate(30)}
                  aria-label="Rotar a la derecha"
                  className="p-1.5 border-l border-[#D5D0C5] hover:bg-white text-[#121312] cursor-pointer transition-colors"
                >
                  <PiArrowClockwiseLight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div ref={containerRef} className={`${styles.canvas} cc-map`} />
        {mapError ? (
          <div className={`${styles.status} flex flex-col items-center justify-center p-8 text-center space-y-3`}>
            <p className="text-sm text-[#121312]">
              No se pudo iniciar el mapa interactivo en este navegador.
            </p>
            <button type="button" className="font-semibold text-[var(--brand-accent)] cursor-pointer" onClick={() => {
              setMapError(false);
              setIs3D(false);
              setAttempt((value) => value + 1);
            }}>Reintentar</button>
            <a
              href={selectedGoogleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 bg-[#121312] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Abrir en Google Maps
            </a>
          </div>
        ) : (
          <>
            {hoverPreviewCard}

            <div
              aria-hidden={mapReady}
              aria-live="polite"
              className={`${styles.status} flex flex-col items-center justify-center gap-3 bg-[#ECE8DF] transition-opacity duration-400 ${
                mapReady ? "opacity-0 pointer-events-none" : "opacity-100"
              }`}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-45"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #D5D0C5 1px, transparent 1px), linear-gradient(to bottom, #D5D0C5 1px, transparent 1px)",
                  backgroundSize: "32px 32px",
                }}
              />
              <div className="relative z-10 flex flex-col items-center gap-2.5 px-6 py-5 bg-[#F4F1EA]/95 border border-[#D5D0C5] text-center">
                <PiSpinnerGapLight className="w-6 h-6 text-[var(--brand-accent)] animate-spin" />
                <p className="text-xs font-semibold uppercase tracking-wider text-[#121312]">
                  Cargando mapa callejero
                </p>
                <p className="text-[11px] text-[#5A5852]">{SITE_CONFIG.locationLabel}</p>
              </div>
            </div>
          </>
        )}
      </div>

    </main>
  );
}
