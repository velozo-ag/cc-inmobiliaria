"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  PiCrosshairLight,
  PiMagnifyingGlassLight,
  PiMapPinLight,
  PiSpinnerGapLight,
  PiXLight,
} from "react-icons/pi";
import { loadMaplibreGl } from "@/lib/loadMaplibre";

const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const DEFAULT_CENTER = [-58.8341, -27.4692];

function parseCoordPair(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (
    lat === "" ||
    lng === "" ||
    lat === null ||
    lng === null ||
    Math.abs(nLat) > 90 ||
    Math.abs(nLng) > 180 ||
    !Number.isFinite(nLat) ||
    !Number.isFinite(nLng) ||
    nLat === 0 ||
    nLng === 0
  ) {
    return null;
  }
  return { lat: nLat, lng: nLng };
}

function looksLikeMapsOrCoords(text) {
  const t = text.trim();
  if (/^https?:\/\//i.test(t)) return true;
  if (/^-?\d{1,2}\.\d+\s*[,;\s]\s*-?\d{1,3}\.\d+$/.test(t)) return true;
  return false;
}

export default function AdminLocationPicker({
  lat,
  lng,
  onLocationResolved,
  onCoordsChange,
  onNotify,
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [mapReady, setMapReady] = useState(false);

  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const mlRef = useRef(null);
  const onCoordsChangeRef = useRef(onCoordsChange);
  const lastMarkerSourceRef = useRef("");

  useEffect(() => {
    onCoordsChangeRef.current = onCoordsChange;
  }, [onCoordsChange]);

  const parsedCoords = useMemo(() => parseCoordPair(lat, lng), [lat, lng]);
  const initialCoords = useRef(parsedCoords);

  const placeMarker = (nextLat, nextLng, shouldFly = true) => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!map || !ml) return;

    if (!markerRef.current) {
      const marker = new ml.Marker({
        color: "#A80038",
        draggable: true,
      })
        .setLngLat([nextLng, nextLat])
        .addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLngLat();
        const rLat = Number(pos.lat.toFixed(6));
        const rLng = Number(pos.lng.toFixed(6));
        lastMarkerSourceRef.current = `${rLat},${rLng}`;
        onCoordsChangeRef.current?.(rLat, rLng);
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([nextLng, nextLat]);
    }

    if (shouldFly) {
      map.flyTo({
        center: [nextLng, nextLat],
        zoom: Math.max(map.getZoom(), 15.5),
        duration: 600,
      });
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map = null;
    const initial = initialCoords.current;

    loadMaplibreGl()
      .then((maplibregl) => {
        if (cancelled) return;
        mlRef.current = maplibregl;

        if (typeof maplibregl.setWorkerUrl === "function") {
          maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.js`);
        }

        map = new maplibregl.Map({
          container,
          style: MAP_STYLE_URL,
          center: initial ? [initial.lng, initial.lat] : DEFAULT_CENTER,
          zoom: initial ? 15.6 : 13.3,
          scrollZoom: false,
          attributionControl: { compact: true },
        });

        map.addControl(
          new maplibregl.NavigationControl({ showCompass: false }),
          "top-right"
        );

        map.on("load", () => {
          if (cancelled) return;
          mapRef.current = map;
          setMapReady(true);

          if (initial) {
            placeMarker(initial.lat, initial.lng, false);
          }
        });

        map.on("click", (e) => {
          const rLat = Number(e.lngLat.lat.toFixed(6));
          const rLng = Number(e.lngLat.lng.toFixed(6));
          lastMarkerSourceRef.current = `${rLat},${rLng}`;
          placeMarker(rLat, rLng, false);
          onCoordsChangeRef.current?.(rLat, rLng);
        });
      })
      .catch(() => {
        setMapReady(false);
      });

    return () => {
      cancelled = true;
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (map) {
        map.remove();
      }
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    if (!mapReady) return;
    if (!parsedCoords) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }
    const sig = `${parsedCoords.lat},${parsedCoords.lng}`;
    const fromDirectMapInteraction = lastMarkerSourceRef.current === sig;
    if (fromDirectMapInteraction) {
      lastMarkerSourceRef.current = "";
      return;
    }
    placeMarker(parsedCoords.lat, parsedCoords.lng, true);
  }, [mapReady, parsedCoords]);

  const handleLookup = async () => {
    const text = query.trim();
    if (!text) return;

    setSearching(true);
    setSuggestions([]);

    try {
      if (looksLikeMapsOrCoords(text)) {
        const res = await fetch(
          `/api/admin/geocode?mode=resolve-maps&url=${encodeURIComponent(text)}`,
          { cache: "no-store" }
        );
        const payload = await res.json().catch(() => null);
        if (!res.ok || !payload?.data) {
          throw new Error(payload?.error || "No se pudo interpretar ese enlace o coordenada");
        }
        const resolved = payload.data;
        if (resolved.lat != null && resolved.lng != null) {
          placeMarker(resolved.lat, resolved.lng, true);
        }
        onLocationResolved?.(resolved);
        onNotify?.({
          type: "success",
          title: "Ubicación extraída",
          message:
            resolved.address ||
            `Pin ubicado en ${resolved.lat}, ${resolved.lng}.`,
        });
      } else {
        const res = await fetch(
          `/api/admin/geocode?mode=search&q=${encodeURIComponent(text)}`,
          { cache: "no-store" }
        );
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.error || "Error buscando dirección");
        }
        const list = Array.isArray(payload?.data) ? payload.data : [];
        if (list.length === 0) {
          onNotify?.({
            type: "info",
            title: "Sin coincidencias",
            message:
              "Probá buscar calle y altura o pegá el enlace directo desde Google Maps.",
          });
        } else {
          setSuggestions(list);
        }
      }
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo resolver la ubicación",
        message: err.message || "Intentá con otro enlace o dirección.",
      });
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSuggestion = (item) => {
    setSuggestions([]);
    setQuery(item.address || item.display_name || "");
    if (item.lat != null && item.lng != null) {
      placeMarker(item.lat, item.lng, true);
    }
    onLocationResolved?.(item);
    onNotify?.({
      type: "success",
      title: "Dirección seleccionada",
      message: item.address || `${item.lat}, ${item.lng}`,
    });
  };

  const handleReverseFromPin = async () => {
    if (!parsedCoords) return;
    setReversing(true);
    try {
      const res = await fetch(
        `/api/admin/geocode?mode=reverse&lat=${encodeURIComponent(
          parsedCoords.lat
        )}&lng=${encodeURIComponent(parsedCoords.lng)}`,
        { cache: "no-store" }
      );
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo obtener la dirección del pin");
      }
      onLocationResolved?.(payload.data);
      onNotify?.({
        type: "success",
        title: "Dirección completada",
        message: payload.data.address || "Se actualizaron los datos según el pin.",
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error consultando calle",
        message: err.message || "Completá los campos manualmente.",
      });
    } finally {
      setReversing(false);
    }
  };

  return (
    <div
      data-no-wizard-enter="true"
      className="sm:col-span-2 lg:col-span-4 border border-[#D5D0C5] bg-[#F4F1EA]/70 p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121312]">
            <PiMapPinLight className="w-4 h-4 text-[#A80038]" />
            <span>Ubicador rápido (Google Maps, búsqueda o pin en el mapa)</span>
          </span>
          <p className="text-[11px] text-[#5A5852]">
            Pegá un link de Google Maps (ej. maps.app.goo.gl o URL completa), buscá una calle o hacé clic/arrastrá el pin rojo en el mapa.
          </p>
        </div>
      </div>

      <div className="relative flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <PiMagnifyingGlassLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                e.stopPropagation();
                handleLookup();
              } else if (e.key === "Escape") {
                if (suggestions.length > 0) {
                  e.preventDefault();
                  e.stopPropagation();
                  setSuggestions([]);
                } else if (query) {
                  e.preventDefault();
                  e.stopPropagation();
                  setQuery("");
                }
              }
            }}
            placeholder="Pegá enlace de Google Maps, coordenadas (-27.47, -58.82) o calle y altura..."
            className="w-full h-10 pl-9 pr-9 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
              }}
              aria-label="Limpiar búsqueda de ubicación"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#5A5852] hover:text-[#121312] cursor-pointer"
            >
              <PiXLight className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={searching || !query.trim()}
          onClick={handleLookup}
          className="h-10 px-4 rounded-none bg-[#121312] hover:bg-[#A80038] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          {searching ? (
            <>
              <PiSpinnerGapLight className="w-4 h-4 animate-spin" />
              <span>Buscando...</span>
            </>
          ) : (
            <>
              <PiMapPinLight className="w-4 h-4" />
              <span>Ubicar</span>
            </>
          )}
        </button>
      </div>

      {suggestions.length > 0 && (
        <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5] max-h-48 overflow-y-auto">
          {suggestions.map((s, idx) => (
            <button
              key={`${s.lat}-${s.lng}-${idx}`}
              type="button"
              onClick={() => handleSelectSuggestion(s)}
              className="w-full text-left px-3 py-2 text-xs hover:bg-[#FCE7EE]/40 flex flex-col gap-0.5 cursor-pointer transition-colors"
            >
              <span className="font-semibold text-[#121312]">
                {s.address || s.street_label || s.display_name}
              </span>
              <span className="text-[11px] text-[#5A5852] truncate">{s.display_name}</span>
            </button>
          ))}
        </div>
      )}

      <div className="relative h-[240px] w-full border border-[#D5D0C5] bg-[#ECE8DF]">
        <div ref={containerRef} className="w-full h-full" />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#ECE8DF]/80 text-xs text-[#5A5852]">
            Cargando mapa de Corrientes...
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A5852]">
        <span className="tabular-nums">
          {parsedCoords
            ? `Pin actual: ${parsedCoords.lat}, ${parsedCoords.lng} (podés arrastrarlo o hacer clic en otro punto)`
            : "Sin pin definido todavía. Buscá arriba o hacé clic directamente sobre el mapa."}
        </span>

        <button
          type="button"
          disabled={!parsedCoords || reversing}
          onClick={handleReverseFromPin}
          className="h-8 px-3 border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] disabled:opacity-45 text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <PiCrosshairLight className="w-3.5 h-3.5 text-[#A80038]" />
          <span>
            {reversing ? "Consultando calle..." : "Completar dirección desde el pin"}
          </span>
        </button>
      </div>
    </div>
  );
}
