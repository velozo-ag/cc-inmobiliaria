"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  PiArrowsOutSimpleLight,
  PiCaretLeftLight,
  PiCaretRightLight,
  PiRulerLight,
  PiXLight,
} from "react-icons/pi";
import PropertyFloorplan, { PropertyFloorplanPreview } from "@/components/property/PropertyFloorplan";
import { getOperationBadgeClass, getOperationLabel } from "@/data/properties";

export default function PropertyGallery({ item, title, gallery = [], primaryImage }) {
  const images = gallery.length > 0 ? gallery : [primaryImage].filter(Boolean);
  const hasFloorplan = Boolean(item?.floorplan?.rooms?.length);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxMode, setLightboxMode] = useState(null);

  const scrollTrackRef = useRef(null);
  const lightboxTrackRef = useRef(null);
  const lightboxThumbsRef = useRef(null);
  const suppressMainScrollUntilRef = useRef(0);
  const suppressLightboxScrollUntilRef = useRef(0);
  const pointerStartRef = useRef(null);
  const activeIndexRef = useRef(0);

  const safeActiveIndex =
    images.length > 0 ? Math.max(0, Math.min(activeIndex, images.length - 1)) : 0;

  useEffect(() => {
    activeIndexRef.current = safeActiveIndex;
  }, [safeActiveIndex]);

  const visibleThumbs = images.slice(0, 4);
  const overflowCount = Math.max(0, images.length - 4);

  const syncTrackToIndex = useCallback((track, idx, smooth = true) => {
    if (!track || track.clientWidth === 0) return;
    track.scrollTo({
      left: idx * track.clientWidth,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  const goToSlide = useCallback(
    (idx, { smooth = true } = {}) => {
      if (images.length === 0) return;
      const clamped = (idx + images.length) % images.length;
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);

      if (scrollTrackRef.current) {
        suppressMainScrollUntilRef.current = smooth ? Date.now() + 520 : Date.now() + 120;
        syncTrackToIndex(scrollTrackRef.current, clamped, smooth);
      }

      if (lightboxTrackRef.current) {
        suppressLightboxScrollUntilRef.current = smooth ? Date.now() + 520 : Date.now() + 120;
        syncTrackToIndex(lightboxTrackRef.current, clamped, smooth);
      }
    },
    [images.length, syncTrackToIndex]
  );

  const openPhotoLightbox = useCallback(
    (idx) => {
      if (images.length === 0) return;
      const clamped = Math.max(0, Math.min(idx, images.length - 1));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      setLightboxMode("photo");
    },
    [images.length]
  );

  const closeLightbox = useCallback(() => {
    const currentIdx = activeIndexRef.current;
    setLightboxMode(null);
    if (scrollTrackRef.current) {
      suppressMainScrollUntilRef.current = Date.now() + 120;
      syncTrackToIndex(scrollTrackRef.current, currentIdx, false);
    }
  }, [syncTrackToIndex]);

  const handleMainScroll = () => {
    if (Date.now() < suppressMainScrollUntilRef.current) return;
    const track = scrollTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIdx !== activeIndexRef.current && nextIdx >= 0 && nextIdx < images.length) {
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  };

  const handleLightboxScroll = () => {
    if (Date.now() < suppressLightboxScrollUntilRef.current) return;
    const track = lightboxTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIdx !== activeIndexRef.current && nextIdx >= 0 && nextIdx < images.length) {
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
    }
  };

  const handleSlidePointerDown = (e) => {
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSlideClick = (idx, e) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (start) {
      const movedX = Math.abs(e.clientX - start.x);
      const movedY = Math.abs(e.clientY - start.y);
      if (movedX > 10 || movedY > 10) return;
    }
    openPhotoLightbox(idx);
  };

  useEffect(() => {
    const openFloorplanHandler = () => {
      if (hasFloorplan) setLightboxMode("floorplan");
    };
    window.addEventListener("cc:open-floorplan", openFloorplanHandler);
    return () => window.removeEventListener("cc:open-floorplan", openFloorplanHandler);
  }, [hasFloorplan]);

  useEffect(() => {
    if (lightboxMode !== "photo") return undefined;
    const frame = window.requestAnimationFrame(() => {
      const track = lightboxTrackRef.current;
      if (track) {
        suppressLightboxScrollUntilRef.current = Date.now() + 140;
        syncTrackToIndex(track, activeIndexRef.current, false);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lightboxMode, syncTrackToIndex]);

  useEffect(() => {
    if (lightboxMode !== "photo") return;
    const thumbStrip = lightboxThumbsRef.current;
    if (!thumbStrip) return;
    const activeThumb = thumbStrip.children[safeActiveIndex];
    if (activeThumb && typeof activeThumb.scrollIntoView === "function") {
      activeThumb.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [lightboxMode, safeActiveIndex]);

  useEffect(() => {
    const syncOnResize = () => {
      if (scrollTrackRef.current) {
        suppressMainScrollUntilRef.current = Date.now() + 120;
        syncTrackToIndex(scrollTrackRef.current, activeIndexRef.current, false);
      }
      if (lightboxTrackRef.current) {
        suppressLightboxScrollUntilRef.current = Date.now() + 120;
        syncTrackToIndex(lightboxTrackRef.current, activeIndexRef.current, false);
      }
    };
    window.addEventListener("resize", syncOnResize);
    return () => window.removeEventListener("resize", syncOnResize);
  }, [syncTrackToIndex]);

  useEffect(() => {
    if (!lightboxMode) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (lightboxMode === "photo" && e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(activeIndexRef.current + 1);
      } else if (lightboxMode === "photo" && e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(activeIndexRef.current - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxMode, closeLightbox, goToSlide]);

  if (images.length === 0) return null;

  return (
    <>
      <div className="mb-10 sm:mb-14 space-y-2.5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:items-stretch">
          <div className="lg:col-span-8 relative aspect-[16/10] overflow-hidden bg-[#ECE8DF] group">
            <span
              className={`pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${getOperationBadgeClass(
                item
              )}`}
            >
              {getOperationLabel(item)}
            </span>

            <div
              ref={scrollTrackRef}
              onScroll={handleMainScroll}
              data-lenis-prevent
              className="w-full h-full flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onPointerDown={handleSlidePointerDown}
                  onClick={(e) => handleSlideClick(idx, e)}
                  aria-label={`Ampliar fotografía ${idx + 1} de ${title}`}
                  className="relative w-full h-full shrink-0 snap-center snap-always cursor-zoom-in block select-none"
                >
                  <Image
                    src={imgUrl}
                    alt={`${title} vista ${idx + 1}`}
                    fill
                    priority={idx === 0}
                    loading={idx === 0 ? "eager" : "lazy"}
                    quality={90}
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 66vw"
                  />
                </button>
              ))}
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(safeActiveIndex - 1);
                  }}
                  aria-label="Foto anterior"
                  className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 bg-[#121312]/70 hover:bg-[#121312] text-white border border-white/20 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <PiCaretLeftLight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSlide(safeActiveIndex + 1);
                  }}
                  aria-label="Foto siguiente"
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-2.5 bg-[#121312]/70 hover:bg-[#121312] text-white border border-white/20 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <PiCaretRightLight className="w-4 h-4" />
                </button>
              </>
            )}

            <span className="pointer-events-none absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 z-20 px-2.5 py-1 bg-[#121312]/75 text-white text-[11px] font-medium tabular-nums">
              {safeActiveIndex + 1} / {images.length}
            </span>
          </div>

          <div className="lg:col-span-4 lg:relative">
            <div className="lg:absolute lg:inset-0 flex flex-col gap-3">
              <div
                className={`grid grid-cols-2 gap-2.5 lg:flex-[3] lg:min-h-0 ${
                  visibleThumbs.length <= 2
                    ? "grid-rows-1 h-[120px] sm:h-[160px] lg:h-auto"
                    : "grid-rows-2 h-[210px] sm:h-[260px] lg:h-auto"
                }`}
              >
                {visibleThumbs.map((imgUrl, idx) => {
                  const isLastWithOverflow = idx === 3 && overflowCount > 0;
                  const isFullSpanThird = visibleThumbs.length === 3 && idx === 2;

                  return (
                    <button
                      key={`thumb-${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (isLastWithOverflow) {
                          openPhotoLightbox(4);
                        } else {
                          goToSlide(idx);
                        }
                      }}
                      aria-label={
                        isLastWithOverflow
                          ? `Ver ${overflowCount} fotografías más de ${title}`
                          : `Ir a fotografía ${idx + 1} de ${title}`
                      }
                      className={`relative w-full h-full overflow-hidden rounded-none transition-all cursor-pointer bg-[#ECE8DF] ${
                        isFullSpanThird ? "col-span-2" : ""
                      } ${
                        safeActiveIndex === idx && !isLastWithOverflow
                          ? "ring-2 ring-[var(--brand-accent)] opacity-100"
                          : "opacity-80 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={imgUrl}
                        alt={`${title} miniatura ${idx + 1}`}
                        fill
                        quality={75}
                        className="object-cover"
                        sizes="(max-width: 1024px) 50vw, 18vw"
                      />

                      {isLastWithOverflow && (
                        <span className="absolute inset-0 bg-[#121312]/65 flex items-center justify-center text-lg font-semibold text-white tabular-nums">
                          +{overflowCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {hasFloorplan && (
                <button
                  type="button"
                  onClick={() => setLightboxMode("floorplan")}
                  aria-label={`Abrir croquis interactivo de ${title}`}
                  className="h-[175px] sm:h-[200px] lg:h-auto lg:flex-[2] lg:min-h-0 w-full overflow-hidden rounded-none border border-[#D5D0C5] hover:border-[#121312] transition-colors cursor-pointer bg-[#F4F1EA]"
                >
                  <PropertyFloorplanPreview item={item} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-[#5A5852]">
          <span>Deslizá o usá las flechas ({images.length} fotos)</span>
          <div className="flex flex-wrap items-center gap-4">
            {hasFloorplan && (
              <button
                type="button"
                onClick={() => setLightboxMode("floorplan")}
                className="inline-flex items-center gap-1.5 text-[#121312] hover:text-[var(--brand-accent)] transition-colors cursor-pointer"
              >
                <PiRulerLight className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                <span>Croquis interactivo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openPhotoLightbox(safeActiveIndex)}
              className="inline-flex items-center gap-1.5 text-[#121312] hover:text-[var(--brand-accent)] transition-colors cursor-pointer"
            >
              <PiArrowsOutSimpleLight className="w-3.5 h-3.5" />
              <span>Ampliar</span>
            </button>
          </div>
        </div>
      </div>

      {lightboxMode && (
        <div
          role="dialog"
          aria-modal="true"
          data-lenis-prevent
          aria-label={
            lightboxMode === "floorplan"
              ? `Croquis interactivo de ${title}`
              : `Galería de ${title}`
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
          className="fixed inset-0 z-[100] h-[100dvh] bg-[#121312]/96 text-white flex flex-col p-3 sm:p-6 md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b border-white/15 pb-3 sm:pb-4 shrink-0">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[11px] sm:text-xs min-w-0">
              <button
                type="button"
                onClick={() => openPhotoLightbox(safeActiveIndex)}
                className={`px-2.5 sm:px-3 py-1.5 border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  lightboxMode === "photo"
                    ? "bg-white text-[#121312] border-white font-semibold"
                    : "border-white/25 text-white/85 hover:text-white"
                }`}
              >
                Fotos ({safeActiveIndex + 1}/{images.length})
              </button>
              {hasFloorplan && (
                <button
                  type="button"
                  onClick={() => setLightboxMode("floorplan")}
                  className={`px-2.5 sm:px-3 py-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                    lightboxMode === "floorplan"
                      ? "bg-white text-[#121312] border-white font-semibold"
                      : "border-white/25 text-white/85 hover:text-white"
                  }`}
                >
                  Croquis
                </button>
              )}
              <span className="hidden lg:inline text-white/75 truncate max-w-md">{title}</span>
            </div>

            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Cerrar visor"
              className="p-2 border border-white/25 hover:bg-white hover:text-[#121312] transition-colors cursor-pointer shrink-0"
            >
              <PiXLight className="w-5 h-5" />
            </button>
          </div>

          {lightboxMode === "photo" ? (
            <div className="flex-1 min-h-0 flex flex-col gap-3 pt-3">
              <div className="relative flex-1 min-h-0 flex items-center justify-center">
                <div
                  ref={lightboxTrackRef}
                  onScroll={handleLightboxScroll}
                  data-lenis-prevent
                  className="w-full h-full flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {images.map((imgUrl, idx) => (
                    <div
                      key={`lb-slide-${imgUrl}-${idx}`}
                      className="relative w-full h-full shrink-0 snap-center snap-always flex items-center justify-center"
                    >
                      <div className="relative w-full max-w-5xl h-full">
                        <Image
                          src={imgUrl}
                          alt={`${title} vista ampliada ${idx + 1}`}
                          fill
                          loading={Math.abs(idx - safeActiveIndex) <= 1 ? "eager" : "lazy"}
                          quality={90}
                          className="object-contain select-none"
                          sizes="100vw"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => goToSlide(safeActiveIndex - 1)}
                      aria-label="Imagen anterior"
                      className="absolute left-1 sm:left-3 z-20 p-2.5 sm:p-3 bg-[#121312]/80 border border-white/25 hover:bg-white hover:text-[#121312] transition-colors cursor-pointer"
                    >
                      <PiCaretLeftLight className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => goToSlide(safeActiveIndex + 1)}
                      aria-label="Siguiente imagen"
                      className="absolute right-1 sm:right-3 z-20 p-2.5 sm:p-3 bg-[#121312]/80 border border-white/25 hover:bg-white hover:text-[#121312] transition-colors cursor-pointer"
                    >
                      <PiCaretRightLight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div
                  ref={lightboxThumbsRef}
                  data-lenis-prevent
                  className="shrink-0 w-fit max-w-full mx-auto flex items-center gap-2 overflow-x-auto pb-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {images.map((imgUrl, idx) => {
                    const isCurrent = idx === safeActiveIndex;
                    return (
                      <button
                        key={`lb-thumb-${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        aria-label={`Ver fotografía ${idx + 1}`}
                        className={`relative w-16 sm:w-20 aspect-[16/10] shrink-0 overflow-hidden bg-[#1D1E1C] border transition-all cursor-pointer ${
                          isCurrent
                            ? "border-white ring-1 ring-white opacity-100"
                            : "border-white/20 opacity-55 hover:opacity-90"
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`${title} miniatura ampliada ${idx + 1}`}
                          fill
                          quality={60}
                          className="object-cover"
                          sizes="80px"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto py-3 sm:py-5 flex items-start justify-center">
              <PropertyFloorplan
                item={item}
                onOpenPhoto={(idx) => openPhotoLightbox(idx)}
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}
