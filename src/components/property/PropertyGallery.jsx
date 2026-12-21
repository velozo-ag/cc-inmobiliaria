"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "@/components/property/PropertyImage";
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
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const scrollTrackRef = useRef(null);
  const lightboxThumbsRef = useRef(null);
  const suppressMainScrollUntilRef = useRef(0);
  const lastNavTimeRef = useRef(0);
  const pointerStartRef = useRef(null);
  const inlineTouchStartRef = useRef(null);
  const lightboxTouchRef = useRef(null);
  const activeIndexRef = useRef(0);

  const safeActiveIndex =
    images.length > 0 ? Math.max(0, Math.min(activeIndex, images.length - 1)) : 0;
  const photoAlt = lightboxMode === "photo" ? item?.imageAlts?.[images[safeActiveIndex]]?.trim() : "";

  useEffect(() => {
    activeIndexRef.current = safeActiveIndex;
  }, [safeActiveIndex]);

  const visibleThumbs = images.slice(0, 4);
  const overflowCount = Math.max(0, images.length - 4);

  const syncInlineTrack = useCallback((idx, smooth = true) => {
    const track = scrollTrackRef.current;
    if (!track || track.clientWidth === 0) return;
    suppressMainScrollUntilRef.current = smooth ? Date.now() + 450 : Date.now() + 90;
    track.scrollTo({
      left: idx * track.clientWidth,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  const goToSlide = useCallback(
    (idx, { syncInline = true, allowSmooth = true } = {}) => {
      if (images.length === 0) return;
      const clamped = (idx + images.length) % images.length;
      const now = Date.now();
      const isRapid = now - lastNavTimeRef.current < 260;
      lastNavTimeRef.current = now;

      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      setDragOffsetX(0);
      setIsDragging(false);

      if (syncInline && !lightboxMode) {
        syncInlineTrack(clamped, allowSmooth && !isRapid);
      }
    },
    [images.length, lightboxMode, syncInlineTrack]
  );

  const openPhotoLightbox = useCallback(
    (idx) => {
      if (images.length === 0) return;
      const clamped = Math.max(0, Math.min(idx, images.length - 1));
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      setDragOffsetX(0);
      setIsDragging(false);
      setLightboxMode("photo");
    },
    [images.length]
  );

  const closeLightbox = useCallback(() => {
    const currentIdx = activeIndexRef.current;
    setLightboxMode(null);
    setDragOffsetX(0);
    setIsDragging(false);
    syncInlineTrack(currentIdx, false);
  }, [syncInlineTrack]);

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

  const handleInlineTouchStart = (e) => {
    if (images.length <= 1 || !e.touches?.[0]) return;
    const track = scrollTrackRef.current;
    inlineTouchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      scrollLeft: track ? track.scrollLeft : 0,
    };
  };

  const handleInlineTouchEnd = (e) => {
    const start = inlineTouchStartRef.current;
    inlineTouchStartRef.current = null;
    if (!start || !e.changedTouches?.[0] || images.length <= 1) return;
    const track = scrollTrackRef.current;
    if (track && Math.abs(track.scrollLeft - start.scrollLeft) > 8) {
      return;
    }
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      goToSlide(activeIndexRef.current + (dx < 0 ? 1 : -1));
    }
  };

  const handleLightboxTouchStart = (e) => {
    if (images.length <= 1 || !e.touches?.[0]) return;
    lightboxTouchRef.current = {
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      lockedHorizontal: false,
      aborted: false,
    };
  };

  const handleLightboxTouchMove = (e) => {
    const state = lightboxTouchRef.current;
    if (!state || state.aborted || !e.touches?.[0]) return;
    const dx = e.touches[0].clientX - state.startX;
    const dy = e.touches[0].clientY - state.startY;

    if (!state.lockedHorizontal) {
      if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
        state.aborted = true;
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        state.lockedHorizontal = true;
        setIsDragging(true);
      }
    }

    if (state.lockedHorizontal) {
      setDragOffsetX(dx);
    }
  };

  const handleLightboxTouchEnd = (e) => {
    const state = lightboxTouchRef.current;
    lightboxTouchRef.current = null;
    if (!state || !state.lockedHorizontal || !e.changedTouches?.[0]) {
      setIsDragging(false);
      setDragOffsetX(0);
      return;
    }

    const dx = e.changedTouches[0].clientX - state.startX;
    setIsDragging(false);

    if (Math.abs(dx) > 48) {
      goToSlide(activeIndexRef.current + (dx < 0 ? 1 : -1), { syncInline: false });
    } else {
      setDragOffsetX(0);
    }
  };

  useEffect(() => {
    const openFloorplanHandler = () => {
      if (hasFloorplan) setLightboxMode("floorplan");
    };
    window.addEventListener("cc:open-floorplan", openFloorplanHandler);
    return () => window.removeEventListener("cc:open-floorplan", openFloorplanHandler);
  }, [hasFloorplan]);

  useEffect(() => {
    if (lightboxMode !== "photo") return;
    const thumbStrip = lightboxThumbsRef.current;
    if (!thumbStrip) return;
    const activeThumb = thumbStrip.children[safeActiveIndex];
    if (!activeThumb) return;

    const stripLeft = thumbStrip.scrollLeft;
    const stripRight = stripLeft + thumbStrip.clientWidth;
    const thumbLeft = activeThumb.offsetLeft;
    const thumbRight = thumbLeft + activeThumb.offsetWidth;

    if (thumbLeft < stripLeft || thumbRight > stripRight) {
      thumbStrip.scrollLeft = Math.max(
        0,
        thumbLeft - (thumbStrip.clientWidth - activeThumb.offsetWidth) / 2
      );
    }
  }, [lightboxMode, safeActiveIndex]);

  useEffect(() => {
    const syncOnResize = () => {
      syncInlineTrack(activeIndexRef.current, false);
    };
    window.addEventListener("resize", syncOnResize);
    return () => window.removeEventListener("resize", syncOnResize);
  }, [syncInlineTrack]);

  useEffect(() => {
    if (!lightboxMode) return undefined;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("cc:scroll-lock", { detail: { locked: true } }));

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (lightboxMode === "photo" && e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(activeIndexRef.current + 1, { syncInline: false });
      } else if (lightboxMode === "photo" && e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(activeIndexRef.current - 1, { syncInline: false });
      } else if (lightboxMode === "photo" && e.key === "Home") {
        e.preventDefault();
        goToSlide(0, { syncInline: false });
      } else if (lightboxMode === "photo" && e.key === "End") {
        e.preventDefault();
        goToSlide(images.length - 1, { syncInline: false });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overflow = prevBodyOverflow;
      window.dispatchEvent(new CustomEvent("cc:scroll-lock", { detail: { locked: false } }));
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxMode, images.length, closeLightbox, goToSlide]);

  if (images.length === 0) return null;

  const prevIndex = images.length > 1 ? (safeActiveIndex - 1 + images.length) % images.length : 0;
  const nextIndex = images.length > 1 ? (safeActiveIndex + 1) % images.length : 0;
  const nextWarmIndex = images.length > 2 ? (safeActiveIndex + 2) % images.length : null;
  const stageSlots =
    images.length > 2
      ? [
          { key: `lb-slot-${prevIndex}`, idx: prevIndex, offsetPct: -100 },
          { key: `lb-slot-${safeActiveIndex}`, idx: safeActiveIndex, offsetPct: 0 },
          { key: `lb-slot-${nextIndex}`, idx: nextIndex, offsetPct: 100 },
        ]
      : images.length === 2
      ? [
          { key: `lb-dup-${prevIndex}`, idx: prevIndex, offsetPct: -100 },
          { key: `lb-slot-${safeActiveIndex}`, idx: safeActiveIndex, offsetPct: 0 },
          { key: `lb-slot-${nextIndex}`, idx: nextIndex, offsetPct: 100 },
        ]
      : [{ key: "lb-slot-0", idx: 0, offsetPct: 0 }];

  return (
    <>
      <div className="mb-10 sm:mb-14 space-y-2.5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:items-stretch">
          <div className="lg:col-span-8 relative w-full min-w-0 overflow-hidden bg-[#ECE8DF] group">
            <div aria-hidden="true" className="w-full pt-[62.5%]" />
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
              onTouchStart={handleInlineTouchStart}
              onTouchEnd={handleInlineTouchEnd}
              className="absolute inset-0 flex gallery-inline-track"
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
                    alt={item?.imageAlts?.[imgUrl] || `${title} vista ${idx + 1}`}
                    fill
                    priority={idx === 0}
                    loading={idx === 0 || idx === safeActiveIndex ? "eager" : "lazy"}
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
                        alt={item?.imageAlts?.[imgUrl] || `${title} miniatura ${idx + 1}`}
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
          <span className="tabular-nums">
            {images.length} {images.length === 1 ? "fotografía" : "fotografías"}
          </span>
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

      {lightboxMode &&
        typeof document !== "undefined" &&
        createPortal(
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
            className="cc-gallery-enter fixed inset-0 z-[9999] w-screen h-[100dvh] bg-[#121312]/96 text-white flex flex-col p-3 sm:p-6 md:p-8 overscroll-none"
          >
            <div className="grid grid-cols-[1fr_auto] lg:grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4 border-b border-white/15 pb-3 sm:pb-4 shrink-0">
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
              </div>
              <div className={`col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1 min-w-0 ${photoAlt ? "" : "hidden lg:block"}`}>
                <p className="truncate text-xs text-white/75">{title}</p>
                {photoAlt && (
                  <p className="mt-1 max-h-[18dvh] overflow-y-auto wrap-anywhere text-sm leading-snug">
                    {photoAlt}
                  </p>
                )}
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
              <div className="flex-1 min-h-0 flex flex-col gap-3 pt-3 touch-none">
                <div
                  className="relative flex-1 min-h-0 overflow-hidden select-none"
                  onTouchStart={handleLightboxTouchStart}
                  onTouchMove={handleLightboxTouchMove}
                  onTouchEnd={handleLightboxTouchEnd}
                >
                  <div
                    className={`relative w-full h-full ${
                      isDragging ? "" : "transition-transform duration-150 ease-out"
                    }`}
                    style={
                      dragOffsetX !== 0
                        ? { transform: `translate3d(${dragOffsetX}px, 0, 0)` }
                        : undefined
                    }
                  >
                    {stageSlots.map((slot) => (
                      <div
                        key={slot.key}
                        onClick={(e) => {
                          if (slot.offsetPct === 0 && e.target === e.currentTarget) {
                            closeLightbox();
                          }
                        }}
                        style={{ transform: `translate3d(${slot.offsetPct}%, 0, 0)` }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <div className="relative w-full max-w-5xl h-full pointer-events-none">
                          <Image
                            src={images[slot.idx]}
                            alt={item?.imageAlts?.[images[slot.idx]] || `${title} vista ampliada ${slot.idx + 1}`}
                            fill
                            loading="eager"
                            decoding="sync"
                            quality={90}
                            className="object-contain select-none"
                            sizes="100vw"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {nextWarmIndex !== null && (
                    <div
                      className="pointer-events-none fixed -left-[9999px] top-0 w-screen max-w-5xl h-px overflow-hidden opacity-0"
                      aria-hidden="true"
                    >
                      <Image
                        src={images[nextWarmIndex]}
                        alt=""
                        fill
                        quality={90}
                        loading="eager"
                        sizes="100vw"
                      />
                    </div>
                  )}

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => goToSlide(safeActiveIndex - 1, { syncInline: false })}
                        aria-label="Imagen anterior"
                        className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 sm:p-3 bg-[#121312]/80 border border-white/25 hover:bg-white hover:text-[#121312] active:scale-95 transition-all cursor-pointer"
                      >
                        <PiCaretLeftLight className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goToSlide(safeActiveIndex + 1, { syncInline: false })}
                        aria-label="Siguiente imagen"
                        className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 sm:p-3 bg-[#121312]/80 border border-white/25 hover:bg-white hover:text-[#121312] active:scale-95 transition-all cursor-pointer"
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
                          onClick={() => goToSlide(idx, { syncInline: false })}
                          aria-label={`Ver fotografía ${idx + 1}`}
                          className={`relative w-16 sm:w-20 aspect-[16/10] shrink-0 overflow-hidden bg-[#1D1E1C] border transition-all cursor-pointer ${
                            isCurrent
                              ? "border-white ring-1 ring-white opacity-100"
                              : "border-white/20 opacity-55 hover:opacity-90"
                          }`}
                        >
                          <Image
                            src={imgUrl}
                            alt={item?.imageAlts?.[imgUrl] || `${title} miniatura ampliada ${idx + 1}`}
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
              <div className="flex-1 min-h-0 overflow-y-auto py-3 sm:py-5 flex items-start justify-center overscroll-contain">
                <PropertyFloorplan
                  item={item}
                  onOpenPhoto={(idx) => openPhotoLightbox(idx)}
                />
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
