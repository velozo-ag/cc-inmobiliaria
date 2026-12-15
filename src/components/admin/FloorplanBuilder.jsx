"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiCopySimpleLight,
  PiPlusLight,
  PiRulerLight,
  PiTrashLight,
} from "react-icons/pi";
import AdminConfirmModal from "@/components/admin/AdminConfirmModal";

const ORIENTATIONS = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

const ROOM_KINDS = [
  { value: "social", label: "Área social", fill: "#EFECE3" },
  { value: "private", label: "Área privada", fill: "#E7E1D4" },
  { value: "service", label: "Servicios", fill: "#DFD9CC" },
  { value: "exterior", label: "Exterior / Cochera", fill: "#DCE4DD" },
];

const FURNITURE_OPTIONS = [
  { value: "", label: "Sin mobiliario" },
  { value: "living", label: "Living / Sillones" },
  { value: "bed", label: "Dormitorio / Cama" },
  { value: "kitchen", label: "Cocina / Mesada" },
  { value: "bath", label: "Baño / Sanitarios" },
  { value: "garage", label: "Cochera / Auto" },
  { value: "balcony", label: "Balcón / Patio" },
];

const TEMPLATES = {
  depto1: {
    orientation: "NE",
    scaleLabel: "Planta esquemática · Depto 1 dormitorio",
    rooms: [
      {
        id: "balcon",
        label: "Balcón",
        detail: "Expansión al frente con ventilación cruzada.",
        x: 20,
        y: 16,
        w: 170,
        h: 36,
        kind: "exterior",
        furniture: "balcony",
        photoIndex: 0,
      },
      {
        id: "estar",
        label: "Estar / Comedor",
        detail: "Ambiente principal integrado con salida al balcón.",
        x: 20,
        y: 52,
        w: 170,
        h: 112,
        kind: "social",
        furniture: "living",
        photoIndex: 0,
      },
      {
        id: "cocina",
        label: "Cocina",
        detail: "Mesada equipada con lavadero incorporado.",
        x: 20,
        y: 164,
        w: 170,
        h: 48,
        kind: "service",
        furniture: "kitchen",
        photoIndex: 1,
      },
      {
        id: "dorm1",
        label: "Dormitorio",
        detail: "Placard empotrado y buena entrada de luz.",
        x: 190,
        y: 52,
        w: 110,
        h: 100,
        kind: "private",
        furniture: "bed",
        photoIndex: 2,
      },
      {
        id: "bano",
        label: "Baño",
        detail: "Baño completo con ventilación.",
        x: 190,
        y: 152,
        w: 110,
        h: 60,
        kind: "service",
        furniture: "bath",
        photoIndex: 3,
      },
    ],
  },
  depto2: {
    orientation: "N",
    scaleLabel: "Planta esquemática · Depto 2 dormitorios",
    rooms: [
      {
        id: "balcon",
        label: "Balcón",
        detail: "Expansión semicubierta al frente.",
        x: 20,
        y: 16,
        w: 148,
        h: 34,
        kind: "exterior",
        furniture: "balcony",
        photoIndex: 0,
      },
      {
        id: "estar",
        label: "Estar / Comedor",
        detail: "Amplio living comedor con acceso al balcón.",
        x: 20,
        y: 50,
        w: 148,
        h: 112,
        kind: "social",
        furniture: "living",
        photoIndex: 0,
      },
      {
        id: "cocina",
        label: "Cocina",
        detail: "Cocina independiente con amoblamiento completo.",
        x: 20,
        y: 162,
        w: 148,
        h: 50,
        kind: "service",
        furniture: "kitchen",
        photoIndex: 1,
      },
      {
        id: "dorm1",
        label: "Dorm. Principal",
        detail: "Dormitorio principal luminoso con placard.",
        x: 168,
        y: 16,
        w: 132,
        h: 72,
        kind: "private",
        furniture: "bed",
        photoIndex: 2,
      },
      {
        id: "dorm2",
        label: "Dormitorio 2",
        detail: "Segundo dormitorio o escritorio.",
        x: 168,
        y: 88,
        w: 132,
        h: 68,
        kind: "private",
        furniture: "bed",
        photoIndex: 3,
      },
      {
        id: "bano",
        label: "Baño completo",
        detail: "Baño principal en sector íntimo.",
        x: 168,
        y: 156,
        w: 132,
        h: 56,
        kind: "service",
        furniture: "bath",
        photoIndex: 4,
      },
    ],
  },
  casa3: {
    orientation: "E",
    scaleLabel: "Planta esquemática · Casa 3 dormitorios",
    rooms: [
      {
        id: "cochera",
        label: "Cochera",
        detail: "Acceso vehicular cubierto con portón.",
        x: 18,
        y: 16,
        w: 84,
        h: 96,
        kind: "exterior",
        furniture: "garage",
        photoIndex: 0,
      },
      {
        id: "patio",
        label: "Patio / Galería",
        detail: "Sector verde con galería y parrilla.",
        x: 18,
        y: 112,
        w: 84,
        h: 100,
        kind: "exterior",
        furniture: "balcony",
        photoIndex: 1,
      },
      {
        id: "living",
        label: "Living / Comedor",
        detail: "Área social principal integrada a galería.",
        x: 102,
        y: 16,
        w: 104,
        h: 120,
        kind: "social",
        furniture: "living",
        photoIndex: 0,
      },
      {
        id: "cocina",
        label: "Cocina",
        detail: "Cocina comedor con isla y salida lateral.",
        x: 102,
        y: 136,
        w: 104,
        h: 76,
        kind: "service",
        furniture: "kitchen",
        photoIndex: 2,
      },
      {
        id: "dorm1",
        label: "Dorm. Suite",
        detail: "Dormitorio principal en suite.",
        x: 206,
        y: 16,
        w: 96,
        h: 64,
        kind: "private",
        furniture: "bed",
        photoIndex: 3,
      },
      {
        id: "dorm2",
        label: "Dormitorio 2",
        detail: "Segundo dormitorio con vista lateral.",
        x: 206,
        y: 80,
        w: 96,
        h: 48,
        kind: "private",
        furniture: "bed",
        photoIndex: 4,
      },
      {
        id: "dorm3",
        label: "Dormitorio 3",
        detail: "Tercer dormitorio o estudio.",
        x: 206,
        y: 128,
        w: 96,
        h: 48,
        kind: "private",
        furniture: "bed",
        photoIndex: 5,
      },
      {
        id: "bano",
        label: "Baño",
        detail: "Baño compartido de dormitorios.",
        x: 206,
        y: 176,
        w: 96,
        h: 36,
        kind: "service",
        furniture: "bath",
        photoIndex: 5,
      },
    ],
  },
};

const VIEWBOX_W = 320;
const VIEWBOX_H = 228;
const CANVAS_PAD = 8;
const MIN_W = 36;
const MIN_H = 28;
const SNAP = 4;

function snap(value) {
  return Math.round(value / SNAP) * SNAP;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function createEmptyFloorplan() {
  return {
    orientation: "N",
    scaleLabel: "Planta esquemática",
    rooms: [],
  };
}

export function sanitizeFloorplan(fp) {
  if (!fp || !Array.isArray(fp.rooms) || fp.rooms.length === 0) return null;

  const seenIds = new Set();
  const rooms = fp.rooms
    .filter((r) => r && typeof r.label === "string" && r.label.trim() !== "")
    .map((r, idx) => {
      let id = (r.id || `amb-${idx + 1}`).toString().trim() || `amb-${idx + 1}`;
      while (seenIds.has(id)) {
        id = `${id}-${idx + 1}`;
      }
      seenIds.add(id);

      const w = clamp(Math.round(Number(r.w) || 80), MIN_W, VIEWBOX_W - CANVAS_PAD * 2);
      const h = clamp(Math.round(Number(r.h) || 56), MIN_H, VIEWBOX_H - CANVAS_PAD * 2);
      const x = clamp(Math.round(Number(r.x) ?? 20), CANVAS_PAD, VIEWBOX_W - CANVAS_PAD - w);
      const y = clamp(Math.round(Number(r.y) ?? 20), CANVAS_PAD, VIEWBOX_H - CANVAS_PAD - h);

      return {
        id,
        label: r.label.trim(),
        detail: (r.detail || "").toString().trim(),
        x,
        y,
        w,
        h,
        kind: ROOM_KINDS.some((k) => k.value === r.kind) ? r.kind : "social",
        furniture: FURNITURE_OPTIONS.some((f) => f.value === r.furniture) ? r.furniture : "",
        photoIndex: Math.max(0, parseInt(r.photoIndex, 10) || 0),
      };
    });

  if (rooms.length === 0) return null;

  return {
    orientation: ORIENTATIONS.includes(fp.orientation) ? fp.orientation : "N",
    scaleLabel: (fp.scaleLabel || "Planta esquemática").toString().trim() || "Planta esquemática",
    rooms,
  };
}

export default function FloorplanBuilder({
  enabled,
  onToggleEnabled,
  value,
  onChange,
  images = [],
}) {
  const fp = useMemo(() => {
    if (!value || typeof value !== "object") return createEmptyFloorplan();
    return {
      orientation: value.orientation || "N",
      scaleLabel: value.scaleLabel ?? "Planta esquemática",
      rooms: Array.isArray(value.rooms) ? value.rooms : [],
    };
  }, [value]);

  const [selectedId, setSelectedId] = useState(() => fp.rooms[0]?.id || null);
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const effectiveSelectedId = useMemo(() => {
    if (fp.rooms.length === 0) return null;
    return fp.rooms.some((r) => r.id === selectedId) ? selectedId : fp.rooms[0].id;
  }, [fp.rooms, selectedId]);

  const selectedRoom = useMemo(
    () => fp.rooms.find((r) => r.id === effectiveSelectedId) || null,
    [fp.rooms, effectiveSelectedId]
  );

  const updateFp = (updater) => {
    const next = typeof updater === "function" ? updater(fp) : updater;
    onChange?.(next);
  };

  const updateRoom = (roomId, patch) => {
    updateFp((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    }));
  };

  const applyTemplateImmediate = (key) => {
    if (key === "clear") {
      updateFp({ ...fp, rooms: [] });
      setSelectedId(null);
      return;
    }
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    const clonedRooms = tpl.rooms.map((r) => ({ ...r }));
    updateFp({
      orientation: tpl.orientation,
      scaleLabel: tpl.scaleLabel,
      rooms: clonedRooms,
    });
    setSelectedId(clonedRooms[0]?.id || null);
  };

  const handleApplyTemplate = (key) => {
    if (fp.rooms.length > 0) {
      if (key === "clear") {
        setPendingConfirm({
          key: "clear",
          title: "Vaciar croquis",
          description: `Se eliminarán los ${fp.rooms.length} ambientes cargados en el plano actual.`,
          confirmLabel: "Vaciar croquis",
          variant: "danger",
        });
        return;
      }
      setPendingConfirm({
        key,
        title: "Reemplazar croquis actual",
        description: `Tenés ${fp.rooms.length} ambientes dibujados. ¿Querés reemplazarlos con esta plantilla?`,
        confirmLabel: "Aplicar plantilla",
        variant: "warning",
      });
      return;
    }
    applyTemplateImmediate(key);
  };

  const handleAddRoom = () => {
    const idx = fp.rooms.length + 1;
    let newId = `amb-${idx}`;
    const existing = new Set(fp.rooms.map((r) => r.id));
    let counter = idx;
    while (existing.has(newId)) {
      counter += 1;
      newId = `amb-${counter}`;
    }

    const offset = ((fp.rooms.length * 16) % 96);
    const newRoom = {
      id: newId,
      label: `Ambiente ${idx}`,
      detail: "",
      x: 24 + offset,
      y: 24 + (offset % 64),
      w: 96,
      h: 64,
      kind: "social",
      furniture: "",
      photoIndex: 0,
    };
    updateFp((prev) => ({
      ...prev,
      rooms: [...prev.rooms, newRoom],
    }));
    setSelectedId(newRoom.id);
  };

  const handleDuplicateRoom = () => {
    if (!selectedRoom) return;
    let suffix = 2;
    let newId = `${selectedRoom.id}-${suffix}`;
    const existing = new Set(fp.rooms.map((r) => r.id));
    while (existing.has(newId)) {
      suffix += 1;
      newId = `${selectedRoom.id}-${suffix}`;
    }

    const copy = {
      ...selectedRoom,
      id: newId,
      label: `${selectedRoom.label} (copia)`,
      x: clamp(selectedRoom.x + 16, CANVAS_PAD, VIEWBOX_W - CANVAS_PAD - selectedRoom.w),
      y: clamp(selectedRoom.y + 16, CANVAS_PAD, VIEWBOX_H - CANVAS_PAD - selectedRoom.h),
    };
    updateFp((prev) => ({
      ...prev,
      rooms: [...prev.rooms, copy],
    }));
    setSelectedId(copy.id);
  };

  const handleDeleteRoom = (roomId) => {
    const remaining = fp.rooms.filter((r) => r.id !== roomId);
    updateFp((prev) => ({
      ...prev,
      rooms: remaining,
    }));
    setSelectedId(remaining[0]?.id || null);
  };

  const clientToSvgCoords = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    const x = ((clientX - rect.left) / rect.width) * 320;
    const y = -18 + ((clientY - rect.top) / rect.height) * 246;
    return { x, y };
  };

  const startPointerAction = (e, mode, room) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(room.id);
    const point = clientToSvgCoords(e.clientX, e.clientY);
    dragRef.current = {
      mode,
      roomId: room.id,
      startX: point.x,
      startY: point.y,
      origX: room.x,
      origY: room.y,
      origW: room.w,
      origH: room.h,
    };
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Fallback si el elemento no soporta capture
      }
    }
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const point = clientToSvgCoords(e.clientX, e.clientY);
    const dx = point.x - drag.startX;
    const dy = point.y - drag.startY;

    if (drag.mode === "move") {
      const nextX = clamp(
        snap(drag.origX + dx),
        CANVAS_PAD,
        VIEWBOX_W - CANVAS_PAD - drag.origW
      );
      const nextY = clamp(
        snap(drag.origY + dy),
        CANVAS_PAD,
        VIEWBOX_H - CANVAS_PAD - drag.origH
      );
      updateRoom(drag.roomId, { x: nextX, y: nextY });
    } else if (drag.mode === "resize") {
      const nextW = clamp(
        snap(drag.origW + dx),
        MIN_W,
        VIEWBOX_W - CANVAS_PAD - drag.origX
      );
      const nextH = clamp(
        snap(drag.origH + dy),
        MIN_H,
        VIEWBOX_H - CANVAS_PAD - drag.origY
      );
      updateRoom(drag.roomId, { w: nextW, h: nextH });
    }
  };

  const stopPointerAction = () => {
    dragRef.current = null;
  };

  const photoChoices = useMemo(() => {
    const count = Math.max(images.length, 6);
    return Array.from({ length: count }, (_, idx) => {
      const img = images[idx];
      if (img) {
        const prefix = img.is_cover ? `Foto #${idx + 1} (Portada)` : `Foto #${idx + 1}`;
        return {
          index: idx,
          label: img.alt_text ? `${prefix} - ${img.alt_text}` : prefix,
        };
      }
      return {
        index: idx,
        label: `Foto #${idx + 1}`,
      };
    });
  }, [images]);

  const inputClass =
    "w-full h-9 px-2.5 rounded-none border border-[#D5D0C5] bg-white text-xs text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[10px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  return (
    <div className="pt-5 border-t border-[#D5D0C5] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="inline-flex items-start sm:items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(enabled)}
            onChange={(e) => onToggleEnabled?.(e.target.checked)}
            className="w-4 h-4 mt-0.5 sm:mt-0 accent-[#A80038]"
          />
          <span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121312]">
              <PiRulerLight className="w-4 h-4 text-[#A80038]" />
              <span>Incluir croquis interactivo (opcional)</span>
            </span>
            <span className="block text-[11px] text-[#5A5852]">
              Opcional. Si queda desactivado, la ficha pública oculta el croquis y su botón.
            </span>
          </span>
        </label>

        {enabled && (
          <span className="text-[11px] text-[#5A5852] tabular-nums">
            {fp.rooms.length} {fp.rooms.length === 1 ? "ambiente" : "ambientes"} en planta
          </span>
        )}
      </div>

      {enabled && (
        <div className="border border-[#D5D0C5] bg-[#F4F1EA]/70 p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-2">
              <label htmlFor="fp-orientation" className={labelClass}>
                Orientación luz
              </label>
              <select
                id="fp-orientation"
                value={fp.orientation}
                onChange={(e) => updateFp({ ...fp, orientation: e.target.value })}
                className={inputClass}
              >
                {ORIENTATIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label htmlFor="fp-scale" className={labelClass}>
                Título de escala / referencia
              </label>
              <input
                id="fp-scale"
                type="text"
                value={fp.scaleLabel}
                onChange={(e) => updateFp({ ...fp, scaleLabel: e.target.value })}
                placeholder="Planta esquemática · 68 m² cubiertos"
                className={inputClass}
              />
            </div>

            <div className="md:col-span-5 flex flex-wrap items-center gap-1.5 md:justify-end">
              <button
                type="button"
                onClick={() => handleApplyTemplate("depto1")}
                className="h-8 px-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-[11px] font-medium text-[#121312] cursor-pointer"
              >
                Plantilla 1 Dorm
              </button>
              <button
                type="button"
                onClick={() => handleApplyTemplate("depto2")}
                className="h-8 px-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-[11px] font-medium text-[#121312] cursor-pointer"
              >
                Plantilla 2 Dorm
              </button>
              <button
                type="button"
                onClick={() => handleApplyTemplate("casa3")}
                className="h-8 px-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-[11px] font-medium text-[#121312] cursor-pointer"
              >
                Plantilla Casa
              </button>
              <button
                type="button"
                onClick={() => handleApplyTemplate("clear")}
                className="h-8 px-2.5 border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-[11px] text-[#5A5852] cursor-pointer"
              >
                Vaciar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-7 space-y-2">
              <div className="border border-[#D5D0C5] bg-[#F4F1EA] p-2">
                <svg
                  ref={svgRef}
                  viewBox="0 -18 320 246"
                  className="w-full aspect-[320/246] select-none touch-none bg-[#F4F1EA]"
                  onPointerMove={handlePointerMove}
                  onPointerUp={stopPointerAction}
                  onPointerCancel={stopPointerAction}
                  onPointerLeave={stopPointerAction}
                >
                  <defs>
                    <pattern
                      id="fp-editor-grid"
                      width="16"
                      height="16"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 16 0 L 0 0 0 16"
                        fill="none"
                        stroke="#D5D0C5"
                        strokeWidth="0.6"
                        strokeOpacity="0.65"
                      />
                    </pattern>
                  </defs>

                  <rect x="0" y="-18" width="320" height="246" fill="url(#fp-editor-grid)" />

                  <text
                    x="160"
                    y="-5"
                    textAnchor="middle"
                    fontSize="7"
                    fontFamily="var(--font-jakarta), sans-serif"
                    fill="#A80038"
                  >
                    ORIENTACIÓN ({fp.orientation})
                  </text>

                  {fp.rooms.map((room) => {
                    const isSelected = room.id === effectiveSelectedId;
                    const isExterior = room.kind === "exterior";
                    const kindMeta = ROOM_KINDS.find((k) => k.value === room.kind);
                    const fill = isSelected ? "#A80038" : kindMeta?.fill || "#EFECE3";

                    return (
                      <g
                        key={room.id}
                        onPointerDown={(e) => startPointerAction(e, "move", room)}
                        style={{ cursor: "move" }}
                      >
                        <rect
                          x={room.x}
                          y={room.y}
                          width={room.w}
                          height={room.h}
                          fill={fill}
                          stroke={isSelected ? "#7F002A" : "#121312"}
                          strokeWidth={isExterior ? 1.4 : 2}
                          strokeDasharray={isExterior ? "4 3" : undefined}
                        />
                        <text
                          x={room.x + room.w / 2}
                          y={room.y + room.h / 2 + 3}
                          textAnchor="middle"
                          fontSize={room.w < 68 ? "7.2" : "8.4"}
                          fontFamily="var(--font-jakarta), sans-serif"
                          fontWeight={isSelected ? "700" : "600"}
                          fill={isSelected ? "#FFFFFF" : "#121312"}
                          pointerEvents="none"
                        >
                          {room.label}
                        </text>

                        {isSelected && (
                          <rect
                            x={room.x + room.w - 8}
                            y={room.y + room.h - 8}
                            width="9"
                            height="9"
                            fill="#FFFFFF"
                            stroke="#121312"
                            strokeWidth="1.2"
                            style={{ cursor: "nwse-resize" }}
                            onPointerDown={(e) => startPointerAction(e, "resize", room)}
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
              <p className="text-[11px] text-[#5A5852]">
                Hacé clic en un ambiente para editarlo, arrastralo para moverlo o usá el cuadro blanco de la esquina inferior derecha para redimensionarlo.
              </p>
            </div>

            <div className="xl:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#121312]">
                  Ambientes ({fp.rooms.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddRoom}
                  className="h-8 px-3 bg-[#121312] hover:bg-[#A80038] text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PiPlusLight className="w-3.5 h-3.5" />
                  <span>Agregar ambiente</span>
                </button>
              </div>

              {fp.rooms.length === 0 ? (
                <div className="border border-dashed border-[#D5D0C5] bg-white p-5 text-center space-y-1">
                  <p className="text-xs font-medium text-[#121312]">
                    No hay ambientes cargados todavía
                  </p>
                  <p className="text-[11px] text-[#5A5852]">
                    Elegí una plantilla arriba o pulsá Agregar ambiente para armar el plano desde cero.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {fp.rooms.map((room) => {
                      const active = room.id === effectiveSelectedId;
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => setSelectedId(room.id)}
                          className={`h-7 px-2.5 text-[11px] border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#A80038] text-white border-[#A80038] font-semibold"
                              : "bg-white text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
                          }`}
                        >
                          {room.label}
                        </button>
                      );
                    })}
                  </div>

                  {selectedRoom && (
                    <div
                      data-no-wizard-enter="true"
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")
                        ) {
                          e.preventDefault();
                          e.stopPropagation();
                          e.target.blur();
                        }
                      }}
                      className="border border-[#D5D0C5] bg-white p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D5D0C5]">
                        <span className="text-xs font-semibold text-[#121312] truncate">
                          Editando: {selectedRoom.label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={handleDuplicateRoom}
                            title="Duplicar ambiente"
                            className="h-7 px-2 border border-[#D5D0C5] hover:border-[#121312] text-[11px] text-[#121312] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PiCopySimpleLight className="w-3.5 h-3.5" />
                            <span>Duplicar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoom(selectedRoom.id)}
                            title="Eliminar ambiente"
                            className="h-7 px-2 border border-[#D5D0C5] hover:border-[#A80038] hover:text-[#A80038] text-[11px] text-[#5A5852] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PiTrashLight className="w-3.5 h-3.5" />
                            <span>Quitar</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label htmlFor="fp-room-label" className={labelClass}>
                            Nombre del ambiente *
                          </label>
                          <input
                            id="fp-room-label"
                            type="text"
                            value={selectedRoom.label}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, { label: e.target.value })
                            }
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label htmlFor="fp-room-kind" className={labelClass}>
                            Zona
                          </label>
                          <select
                            id="fp-room-kind"
                            value={selectedRoom.kind}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, { kind: e.target.value })
                            }
                            className={inputClass}
                          >
                            {ROOM_KINDS.map((k) => (
                              <option key={k.value} value={k.value}>
                                {k.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label htmlFor="fp-room-furn" className={labelClass}>
                            Mobiliario
                          </label>
                          <select
                            id="fp-room-furn"
                            value={selectedRoom.furniture || ""}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, { furniture: e.target.value })
                            }
                            className={inputClass}
                          >
                            {FURNITURE_OPTIONS.map((f) => (
                              <option key={f.value || "none"} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label htmlFor="fp-room-photo" className={labelClass}>
                            Fotografía vinculada
                          </label>
                          <select
                            id="fp-room-photo"
                            value={selectedRoom.photoIndex ?? 0}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, {
                                photoIndex: Math.max(0, parseInt(e.target.value, 10) || 0),
                              })
                            }
                            className={inputClass}
                          >
                            {photoChoices.map((p) => (
                              <option key={p.index} value={p.index}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label htmlFor="fp-room-detail" className={labelClass}>
                            Descripción breve al hacer clic
                          </label>
                          <input
                            id="fp-room-detail"
                            type="text"
                            value={selectedRoom.detail || ""}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, { detail: e.target.value })
                            }
                            placeholder="Ej. Orientación norte con salida directa al balcón."
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 pt-1">
                        <div>
                          <label htmlFor="fp-room-x" className={labelClass}>
                            X
                          </label>
                          <input
                            id="fp-room-x"
                            type="number"
                            value={selectedRoom.x}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, {
                                x: clamp(
                                  Number(e.target.value) || 0,
                                  CANVAS_PAD,
                                  VIEWBOX_W - CANVAS_PAD - selectedRoom.w
                                ),
                              })
                            }
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label htmlFor="fp-room-y" className={labelClass}>
                            Y
                          </label>
                          <input
                            id="fp-room-y"
                            type="number"
                            value={selectedRoom.y}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, {
                                y: clamp(
                                  Number(e.target.value) || 0,
                                  CANVAS_PAD,
                                  VIEWBOX_H - CANVAS_PAD - selectedRoom.h
                                ),
                              })
                            }
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label htmlFor="fp-room-w" className={labelClass}>
                            Ancho
                          </label>
                          <input
                            id="fp-room-w"
                            type="number"
                            value={selectedRoom.w}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, {
                                w: clamp(
                                  Number(e.target.value) || MIN_W,
                                  MIN_W,
                                  VIEWBOX_W - CANVAS_PAD - selectedRoom.x
                                ),
                              })
                            }
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>
                        <div>
                          <label htmlFor="fp-room-h" className={labelClass}>
                            Alto
                          </label>
                          <input
                            id="fp-room-h"
                            type="number"
                            value={selectedRoom.h}
                            onChange={(e) =>
                              updateRoom(selectedRoom.id, {
                                h: clamp(
                                  Number(e.target.value) || MIN_H,
                                  MIN_H,
                                  VIEWBOX_H - CANVAS_PAD - selectedRoom.y
                                ),
                              })
                            }
                            className={`${inputClass} tabular-nums`}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(pendingConfirm)}
        variant={pendingConfirm?.variant || "warning"}
        title={pendingConfirm?.title || "Confirmar acción"}
        description={pendingConfirm?.description || ""}
        confirmLabel={pendingConfirm?.confirmLabel || "Confirmar"}
        cancelLabel="Cancelar"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const targetKey = pendingConfirm?.key;
          setPendingConfirm(null);
          if (targetKey) {
            applyTemplateImmediate(targetKey);
          }
        }}
      />
    </div>
  );
}
