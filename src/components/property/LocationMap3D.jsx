"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  PiArrowClockwiseLight,
  PiArrowCounterClockwiseLight,
  PiArrowUpRight,
  PiCornersOutLight,
  PiCubeLight,
  PiMapPinLight,
  PiMapTrifoldLight,
  PiSpinnerGapLight,
  PiSquareLight,
} from "react-icons/pi";
import { PROPERTIES, SITE_CONFIG, getOperationBadgeClass, getOperationLabel } from "@/data/properties";
import { loadMaplibreGl } from "@/lib/loadMaplibre";

const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const DEFAULT_CITY_CENTER = [-58.8385, -27.4765];

function formatShortUsd(value) {
  if (!value) return "USD";
  return `USD ${Math.round(value / 1000)}k`;
}

function applyMarkerStyle(wrap, prop, isSelected, isMuted) {
  const badge = wrap.querySelector('[data-role="badge"]');
  const accent = wrap.querySelector('[data-role="accent"]');
  const tip = wrap.querySelector('[data-role="tip"]');
  if (!badge || !accent || !tip) return;

  wrap.style.zIndex = isSelected ? "30" : "10";
  wrap.style.opacity = isMuted ? "0.6" : "1";

  badge.className = isSelected
    ? "inline-flex items-stretch bg-[#121312] text-white text-[11px] font-semibold tracking-tight tabular-nums border border-[#121312] shadow-[0_6px_16px_rgba(18,19,18,0.28)] whitespace-nowrap transition-transform duration-200 -translate-y-0.5"
    : "inline-flex items-stretch bg-[#F4F1EA] text-[#121312] text-[10px] font-semibold tracking-tight tabular-nums border border-[#121312]/75 shadow-[0_4px_10px_rgba(18,19,18,0.14)] whitespace-nowrap hover:bg-[#121312] hover:text-white hover:-translate-y-0.5 transition-all duration-200";

  accent.className = isSelected ? "w-1.5 bg-[#A80038] shrink-0" : "w-1 bg-[#A80038] shrink-0";
  tip.style.borderTop = isSelected ? "6px solid #121312" : "5px solid #121312";
}

function buildMarkerNode(prop, isSelected, isMuted, onSelect, onHoverStart, onHoverEnd) {
  const wrap = document.createElement("button");
  wrap.type = "button";
  wrap.setAttribute("aria-label", `Ver ${prop.title}`);
  wrap.style.cursor = "pointer";
  wrap.style.display = "flex";
  wrap.style.flexDirection = "column";
  wrap.style.alignItems = "center";
  wrap.style.background = "transparent";
  wrap.style.border = "0";
  wrap.style.padding = "0";

  const badge = document.createElement("span");
  badge.dataset.role = "badge";

  const accent = document.createElement("span");
  accent.dataset.role = "accent";

  const label = document.createElement("span");
  label.className = "px-2 py-1";
  label.textContent = `${prop.code} · ${formatShortUsd(prop.priceValue)}`;

  badge.appendChild(accent);
  badge.appendChild(label);

  const tip = document.createElement("span");
  tip.dataset.role = "tip";
  tip.style.width = "0";
  tip.style.height = "0";
  tip.style.borderLeft = "5px solid transparent";
  tip.style.borderRight = "5px solid transparent";

  wrap.appendChild(badge);
  wrap.appendChild(tip);
  wrap.addEventListener("click", onSelect);
  wrap.addEventListener("mouseenter", onHoverStart);
  wrap.addEventListener("mouseleave", onHoverEnd);

  applyMarkerStyle(wrap, prop, isSelected, isMuted);
  return wrap;
}

export default function LocationMap3D({
  activeSlug = "",
  properties = PROPERTIES,
  tall = false,
  interactiveZoom = false,
}) {
  const isSingleMode = Boolean(activeSlug);
  const [zoneFilter, setZoneFilter] = useState("Todos");
  const [is3D, setIs3D] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(
    activeSlug || properties[0]?.slug || ""
  );
  const [hoveredCard, setHoveredCard] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const wrapperRef = useRef(null);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const maplibreglRef = useRef(null);
  const markersRef = useRef(new Map());
  const auto3DTriggeredRef = useRef(false);
  const manual2DOverrideRef = useRef(false);
  const visiblePropertiesRef = useRef([]);
  const is3DRef = useRef(false);
  const hasFittedOnceRef = useRef(false);

  const neighborhoods = useMemo(() => {
    const unique = Array.from(new Set(properties.map((p) => p.neighborhood).filter(Boolean)));
    return ["Todos", ...unique];
  }, [properties]);

  const effectiveZoneFilter = neighborhoods.includes(zoneFilter) ? zoneFilter : "Todos";

  const visibleProperties = useMemo(() => {
    if (isSingleMode || effectiveZoneFilter === "Todos") return properties;
    return properties.filter((p) => p.neighborhood === effectiveZoneFilter);
  }, [isSingleMode, effectiveZoneFilter, properties]);

  useEffect(() => {
    visiblePropertiesRef.current = visibleProperties;
  }, [visibleProperties]);

  useEffect(() => {
    is3DRef.current = is3D;
  }, [is3D]);

  const propsKey = visibleProperties.map((p) => p.slug).join(",");

  const selectedProperty =
    visibleProperties.find((p) => p.slug === selectedSlug) ||
    properties.find((p) => p.slug === activeSlug) ||
    visibleProperties[0] ||
    null;

  const activate3D = (mapInstance, duration = 720) => {
    const map = mapInstance || mapRef.current;
    if (!map) return;
    if (map.getLayer("building-3d")) {
      map.setLayoutProperty("building-3d", "visibility", "visible");
    }
    setIs3D(true);
    map.easeTo({
      pitch: 48,
      bearing: -16,
      duration,
    });
  };

  const fitBoundsForList = (list, instant = false, pitchVal = 0) => {
    const map = mapRef.current;
    const ml = maplibreglRef.current;
    if (!map || !ml) return;

    const coordsList = list
      .map((p) => p.mapCoords)
      .filter((c) => c && typeof c.lng === "number" && typeof c.lat === "number");

    if (coordsList.length === 0) return;

    if (coordsList.length === 1) {
      map.flyTo({
        center: [coordsList[0].lng, coordsList[0].lat],
        zoom: 15.6,
        pitch: pitchVal,
        bearing: pitchVal > 0 ? -16 : 0,
        duration: instant ? 0 : 620,
      });
      return;
    }

    const bounds = new ml.LngLatBounds();
    coordsList.forEach((c) => bounds.extend([c.lng, c.lat]));
    if (effectiveZoneFilter === "Todos") {
      bounds.extend([SITE_CONFIG.officeCoords.lng, SITE_CONFIG.officeCoords.lat]);
    }

    const mapWidth = containerRef.current?.clientWidth || 800;
    const pad = mapWidth < 500 ? 40 : 76;

    map.fitBounds(bounds, {
      padding: { top: pad, right: pad, bottom: pad, left: pad },
      maxZoom: 14.6,
      pitch: pitchVal,
      bearing: pitchVal > 0 ? -16 : 0,
      duration: instant ? 0 : 650,
    });
  };

  const flyToProperty = (prop, enable3DAuto = true) => {
    const map = mapRef.current;
    if (!map || !prop?.mapCoords) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shouldUse3D = enable3DAuto && !manual2DOverrideRef.current ? true : is3D;

    if (shouldUse3D && map.getLayer("building-3d")) {
      map.setLayoutProperty("building-3d", "visibility", "visible");
      setIs3D(true);
    }

    const opts = {
      center: [prop.mapCoords.lng, prop.mapCoords.lat],
      zoom: 16.1,
      pitch: shouldUse3D ? 48 : 0,
      bearing: shouldUse3D ? -16 : 0,
    };
    if (reduced) map.jumpTo(opts);
    else map.flyTo({ ...opts, duration: 680, curve: 1.2, essential: true });
  };

  const handleZoomOutCity = () => {
    const map = mapRef.current;
    if (!map) return;
    setHoveredCard(null);
    const list = visiblePropertiesRef.current;
    if (!isSingleMode && list.length > 0) {
      fitBoundsForList(list, false, is3DRef.current ? 48 : 0);
      return;
    }
    const targetZoom = Math.max(12.8, map.getZoom() - 1.8);
    map.easeTo({ zoom: targetZoom, duration: 480 });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map = null;
    let resizeObserver = null;
    let rafId = 0;
    const activeMarkers = markersRef.current;
    auto3DTriggeredRef.current = false;
    hasFittedOnceRef.current = false;

    loadMaplibreGl()
      .then((maplibregl) => {
        if (cancelled) return;
        maplibreglRef.current = maplibregl;

        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.js`);
        }

        const initialList = visiblePropertiesRef.current;
        const focusProp =
          properties.find((p) => p.slug === activeSlug) || initialList[0] || null;
        const startCenter =
          isSingleMode && focusProp?.mapCoords
            ? [focusProp.mapCoords.lng, focusProp.mapCoords.lat]
            : DEFAULT_CITY_CENTER;

        const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
        map = new maplibregl.Map({
          container,
          style: MAP_STYLE_URL,
          center: startCenter,
          zoom: isSingleMode ? 15.8 : 13.4,
          minZoom: 10.5,
          maxZoom: 18.5,
          pitch: 0,
          bearing: 0,
          maxPitch: 60,
          cooperativeGestures: interactiveZoom ? isTouchDevice : true,
          scrollZoom: true,
          locale: {
            "CooperativeGesturesHandler.WindowsHelpText": "Usá Ctrl + rueda para hacer zoom",
            "CooperativeGesturesHandler.MacHelpText": "Usá Cmd + rueda para hacer zoom",
            "CooperativeGesturesHandler.MobileHelpText": "Usá dos dedos para mover el mapa",
          },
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
          map.resize();
          setMapReady(true);
        };

        map.on("style.load", () => {
          if (cancelled || !map) return;
          if (map.getLayer("building-3d")) {
            map.setLayoutProperty("building-3d", "visibility", "none");
          }
          map.resize();
          if (!isSingleMode) {
            fitBoundsForList(visiblePropertiesRef.current, true, 0);
            hasFittedOnceRef.current = true;
          }
        });

        map.on("load", markLoaded);
        map.once("idle", markLoaded);
        map.on("movestart", () => setHoveredCard(null));
        map.on("zoomstart", () => setHoveredCard(null));
        map.on("dragstart", () => setHoveredCard(null));
        map.on("click", () => setHoveredCard(null));

        rafId = requestAnimationFrame(() => {
          if (map) map.resize();
        });

        const officeEl = document.createElement("div");
        officeEl.className =
          "px-2 py-0.5 bg-[#121312] text-white text-[10px] font-medium tracking-tight border border-white/50 whitespace-nowrap pointer-events-none";
        officeEl.textContent = "Oficina · Don Bosco 1180";

        new maplibregl.Marker({ element: officeEl, anchor: "bottom" })
          .setLngLat([SITE_CONFIG.officeCoords.lng, SITE_CONFIG.officeCoords.lat])
          .addTo(map);

        resizeObserver = new ResizeObserver(() => {
          if (map) map.resize();
        });
        resizeObserver.observe(container);
      })
      .catch(() => {
        if (!cancelled) setMapError(true);
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      activeMarkers.forEach(({ marker }) => marker.remove());
      activeMarkers.clear();
      if (map) map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlug, tall]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = maplibreglRef.current;
    const container = containerRef.current;
    if (!map || !ml || !container || !mapReady) return;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();
    setHoveredCard(null);

    const list = visiblePropertiesRef.current;
    list.forEach((prop) => {
      if (!prop.mapCoords) return;
      const isSel = prop.slug === (activeSlug || selectedProperty?.slug);
      const isMuted = isSingleMode && !isSel;

      const node = buildMarkerNode(
        prop,
        isSel,
        isMuted,
        () => {
          setSelectedSlug(prop.slug);
          setHoveredCard(null);
          const use3D = !manual2DOverrideRef.current;
          if (use3D && map.getLayer("building-3d")) {
            map.setLayoutProperty("building-3d", "visibility", "visible");
            setIs3D(true);
          }
          map.flyTo({
            center: [prop.mapCoords.lng, prop.mapCoords.lat],
            zoom: 16.3,
            pitch: use3D ? 48 : 0,
            bearing: use3D ? -16 : 0,
            duration: 900,
            essential: true,
          });
        },
        () => {
          if (!map) return;
          if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          const point = map.project([prop.mapCoords.lng, prop.mapCoords.lat]);
          const rect = container.getBoundingClientRect();
          const halfW = 128;
          const clampedX = Math.min(Math.max(point.x, halfW), Math.max(halfW, rect.width - halfW));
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

    if (!isSingleMode && hasFittedOnceRef.current) {
      fitBoundsForList(list, false, is3DRef.current ? 48 : 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propsKey, mapReady, activeSlug, isSingleMode]);

  useEffect(() => {
    if (!mapReady || auto3DTriggeredRef.current || manual2DOverrideRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targetEl = wrapperRef.current;
    if (!targetEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !auto3DTriggeredRef.current) {
          auto3DTriggeredRef.current = true;
          window.setTimeout(() => {
            if (!manual2DOverrideRef.current) {
              activate3D(mapRef.current, 1150);
            }
          }, 350);
          observer.disconnect();
        }
      },
      { threshold: 0.55 }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
  }, [mapReady]);

  useEffect(() => {
    markersRef.current.forEach(({ element, prop }, slug) => {
      const isSelected = slug === selectedProperty?.slug;
      applyMarkerStyle(element, prop, isSelected, isSingleMode && !isSelected);
    });
  }, [selectedProperty?.slug, isSingleMode, mapReady]);

  const handleToggle3D = () => {
    const next3D = !is3D;
    manual2DOverrideRef.current = !next3D;
    setIs3D(next3D);
    const map = mapRef.current;
    if (!map) return;

    if (map.getLayer("building-3d")) {
      map.setLayoutProperty("building-3d", "visibility", next3D ? "visible" : "none");
    }

    map.easeTo({
      pitch: next3D ? 48 : 0,
      bearing: next3D ? -16 : 0,
      duration: 650,
    });
  };

  const handleRotate = (delta) => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: map.getBearing() + delta, duration: 400 });
  };

  const handleZoneChange = (hood) => {
    if (hood === effectiveZoneFilter) return;
    setHoveredCard(null);
    setZoneFilter(hood);
  };

  const googleMapsUrl = selectedProperty?.mapCoords
    ? `https://www.google.com/maps/search/?api=1&query=${selectedProperty.mapCoords.lat},${selectedProperty.mapCoords.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE_CONFIG.addressDisplay)}`;

  const loadingOverlay = (
    <div
      aria-live="polite"
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#ECE8DF] transition-opacity duration-400 ${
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
        <p className="text-[11px] text-[#5A5852]">
          {selectedProperty?.location || SITE_CONFIG.locationLabel}
        </p>
      </div>
    </div>
  );

  const hoverPreviewCard = hoveredCard && (
    <div
      className={`hidden md:block pointer-events-none absolute z-40 w-60 -translate-x-1/2 ${
        hoveredCard.placeBelow ? "translate-y-0" : "-translate-y-full"
      } bg-[#F4F1EA] border border-[#121312] shadow-[0_14px_30px_rgba(18,19,18,0.24)] overflow-hidden`}
      style={{ left: hoveredCard.x, top: hoveredCard.y }}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECE8DF]">
        <Image
          key={hoveredCard.prop.slug}
          src={hoveredCard.prop.image}
          alt={hoveredCard.prop.title}
          fill
          quality={75}
          className="object-cover"
          sizes="240px"
        />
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
            {hoveredCard.prop.code} · {hoveredCard.prop.neighborhood}
          </span>
          <span className="text-[#121312] font-semibold tabular-nums">
            {hoveredCard.prop.priceLabel}
          </span>
        </div>
        <p className="font-serif text-sm font-medium text-[#121312] leading-snug line-clamp-1">
          {hoveredCard.prop.title}
        </p>
        <p className="text-[11px] text-[#5A5852] truncate">{hoveredCard.prop.primaryMetric}</p>
      </div>
    </div>
  );

  return (
    <div ref={wrapperRef} className="border border-[#D5D0C5] bg-white">
      <div className="px-3.5 py-3 sm:px-5 sm:py-4 border-b border-[#D5D0C5] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        {isSingleMode ? (
          <p className="inline-flex items-center gap-2 text-xs font-medium text-[#121312]">
            <PiMapPinLight className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
            <span>{selectedProperty?.location}</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar mapa por barrio">
            {neighborhoods.map((hood) => (
              <button
                key={hood}
                type="button"
                onClick={() => handleZoneChange(hood)}
                className={`px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  effectiveZoneFilter === hood
                    ? "bg-[#121312] text-white border-[#121312]"
                    : "bg-[#F4F1EA] text-[#5A5852] border-[#D5D0C5] hover:text-[#121312]"
                }`}
              >
                {hood}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!isSingleMode && (
            <button
              type="button"
              onClick={() => fitBoundsForList(visibleProperties, false, is3D ? 48 : 0)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-xs font-medium text-[#121312] transition-colors cursor-pointer"
            >
              <PiCornersOutLight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              <span>Encuadrar</span>
            </button>
          )}

          {isSingleMode && selectedProperty && (
            <>
              <button
                type="button"
                onClick={() => flyToProperty(selectedProperty, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-xs font-medium text-[#121312] transition-colors cursor-pointer"
              >
                <PiMapPinLight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>Centrar</span>
              </button>
              <button
                type="button"
                onClick={handleZoomOutCity}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] transition-colors cursor-pointer"
              >
                <PiCornersOutLight className="w-3.5 h-3.5 text-[#5A5852]" />
                <span>Alejar</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleToggle3D}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-xs font-medium tabular-nums transition-colors cursor-pointer ${
              is3D
                ? "bg-[#121312] text-white border-[#121312]"
                : "bg-white text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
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
            <div className="inline-flex border border-[#D5D0C5]">
              <button
                type="button"
                onClick={() => handleRotate(-30)}
                aria-label="Rotar a la izquierda"
                className="p-1.5 bg-white hover:bg-[#F4F1EA] text-[#121312] cursor-pointer transition-colors"
              >
                <PiArrowCounterClockwiseLight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleRotate(30)}
                aria-label="Rotar a la derecha"
                className="p-1.5 border-l border-[#D5D0C5] bg-white hover:bg-[#F4F1EA] text-[#121312] cursor-pointer transition-colors"
              >
                <PiArrowClockwiseLight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {isSingleMode && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#121312] bg-white hover:bg-[#121312] hover:text-white text-xs font-medium text-[#121312] transition-colors"
            >
              <PiMapTrifoldLight className="w-3.5 h-3.5" />
              <span>Google Maps</span>
              <PiArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {isSingleMode ? (
        <div
          onMouseLeave={() => setHoveredCard(null)}
          className="relative w-full h-[340px] sm:h-[420px] lg:h-[460px] bg-[#ECE8DF] overflow-hidden"
        >
          {mapError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <p className="text-sm text-[#121312]">
                No se pudo iniciar el mapa interactivo en este navegador.
              </p>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-[#121312] text-white text-xs font-semibold uppercase tracking-wider"
              >
                Abrir en Google Maps
              </a>
            </div>
          ) : (
            <>
              <div ref={containerRef} className="w-full h-full" />
              {hoverPreviewCard}
              {loadingOverlay}
            </>
          )}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D5D0C5] ${
            tall ? "lg:h-[620px]" : "lg:h-[580px]"
          }`}
        >
          <div
            onMouseLeave={() => setHoveredCard(null)}
            data-lenis-prevent={interactiveZoom ? true : undefined}
            className={`lg:col-span-8 relative w-full bg-[#ECE8DF] overflow-hidden ${
              tall ? "h-[380px] sm:h-[480px] lg:h-full" : "h-[340px] sm:h-[430px] lg:h-full"
            }`}
          >
            {mapError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <p className="text-sm text-[#121312]">
                  No se pudo iniciar el mapa interactivo en este navegador.
                </p>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#121312] text-white text-xs font-semibold uppercase tracking-wider"
                >
                  Abrir en Google Maps
                </a>
              </div>
            ) : (
              <>
                <div ref={containerRef} className="w-full h-full lg:absolute lg:inset-0" />
                {hoverPreviewCard}
                {loadingOverlay}
              </>
            )}
          </div>

          <div
            data-lenis-prevent
            className="lg:col-span-4 p-4 sm:p-5 lg:h-full lg:overflow-y-auto flex flex-col justify-between gap-4 bg-[#F4F1EA]/45"
          >
            {selectedProperty ? (
              <div key={selectedProperty.slug} className="space-y-3.5">
                <Link
                  href={`/${selectedProperty.slug}`}
                  className="relative aspect-[16/10] shrink-0 block overflow-hidden bg-[#ECE8DF]"
                >
                  <Image
                    key={selectedProperty.slug}
                    src={selectedProperty.image}
                    alt={selectedProperty.title}
                    fill
                    quality={75}
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 30vw"
                  />
                  <span
                    className={`pointer-events-none absolute top-3 left-3 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] ${getOperationBadgeClass(
                      selectedProperty
                    )}`}
                  >
                    {getOperationLabel(selectedProperty)}
                  </span>
                </Link>

                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#D5D0C5] pb-2 text-xs tabular-nums">
                  <span className="text-[var(--brand-accent)] font-semibold">
                    {selectedProperty.code} · {selectedProperty.neighborhood}
                  </span>
                  <span className="text-[#121312] font-semibold tabular-nums">
                    {selectedProperty.priceLabel}
                  </span>
                </div>

                <div className="space-y-1">
                  <h4 className="text-lg font-serif font-medium text-[#121312] leading-snug line-clamp-2">
                    {selectedProperty.title}
                  </h4>
                  <p className="text-xs text-[#5A5852] truncate">{selectedProperty.location}</p>
                  <p className="text-xs font-medium text-[#121312] tabular-nums">
                    {selectedProperty.primaryMetric} · {selectedProperty.secondaryMetric}
                  </p>
                </div>

                <div className="pt-1 flex flex-wrap gap-1.5">
                  {visibleProperties.map((prop) => (
                    <button
                      key={prop.slug}
                      type="button"
                      onClick={() => {
                        setSelectedSlug(prop.slug);
                        flyToProperty(prop, true);
                      }}
                      className={`px-2 py-1 text-[11px] font-medium tabular-nums border transition-colors cursor-pointer ${
                        selectedProperty.slug === prop.slug
                          ? "bg-[#121312] text-white border-[#121312]"
                          : "bg-white text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
                      }`}
                    >
                      {prop.code}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#5A5852]">No hay unidades en esta selección.</p>
            )}

            <div className="space-y-2 pt-3 border-t border-[#D5D0C5]">
              {selectedProperty && (
                <Link
                  href={`/${selectedProperty.slug}`}
                  className="w-full py-3 px-4 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Abrir ficha técnica</span>
                  <PiArrowUpRight className="w-4 h-4" />
                </Link>
              )}

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-[#121312] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <PiMapTrifoldLight className="w-4 h-4 text-[var(--brand-accent)]" />
                <span>Abrir en Google Maps</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
