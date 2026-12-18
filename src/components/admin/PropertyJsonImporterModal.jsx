"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  PiCheckCircleLight,
  PiCheckLight,
  PiCodeLight,
  PiCopySimpleLight,
  PiDownloadSimpleLight,
  PiFileTextLight,
  PiMagicWandLight,
  PiTrashLight,
  PiUploadSimpleLight,
  PiWarningCircleLight,
  PiXLight,
} from "react-icons/pi";
import { sanitizeFloorplan } from "@/components/admin/FloorplanBuilder";

const VALID_TYPES = new Set(["casa", "departamento", "lote", "quinta", "terreno", "local_comercial"]);
const VALID_STATUSES = new Set([
  "borrador",
  "publicada",
  "reservada",
  "vendida",
  "alquilada",
  "pausada",
]);
const VALID_ROLES = new Set(["propietario", "copropietario", "apoderado", "inquilino"]);
const VALID_CLIENT_TYPES = new Set(["propietario", "inquilino", "comprador", "garante", "mixto"]);

const COMPLETE_JSON_TEMPLATE = [
  {
    code: "CC-08",
    slug: "depto_san_martin_2_dormitorios_balcon",
    title: "Depto 2 Dormitorios con Balcón · B° Libertad",
    property_type: "departamento",
    status: "borrador",
    featured: false,
    for_sale: true,
    sale_price: 115000,
    sale_currency: "USD",
    for_rent: false,
    rent_price: null,
    rent_currency: "ARS",
    expenses_amount: 45000,
    address: "Belgrano 1840, Piso 4",
    neighborhood: "B° Libertad",
    zone_group: "B° Libertad / La Cruz",
    city: "Corrientes Capital",
    street_label: "Belgrano 1840 y España",
    lat: -27.47285,
    lng: -58.82914,
    rooms: 3,
    bedrooms: 2,
    bathrooms: 1,
    garages: 1,
    has_outdoor: true,
    covered_m2: 72,
    total_m2: 80,
    age_years: 4,
    condition_label: "Excelente",
    legal_status: "Escritura inmediata",
    summary:
      "Departamento luminoso de 3 ambientes con balcón corrido al frente, cochera cubierta y cocina integrada.",
    internal_notes: "Llaves en oficina. Visitas con 24 hs de anticipación.",
    specs: [
      { label: "Superficie cubierta", value: "72 m²" },
      { label: "Superficie total", value: "80 m²" },
      { label: "Orientación", value: "Norte" },
      { label: "Piso", value: "4" },
    ],
    amenities: [
      "Balcón al frente",
      "Cochera cubierta",
      "Aberturas DVH",
      "Aire acondicionado split",
    ],
    nearby_highlights: [
      "A 3 cuadras de Av. 3 de Abril",
      "Entorno residencial consolidado",
      "Supermercados y líneas urbanas en la esquina",
    ],
    floorplan: {
      orientation: "N",
      scaleLabel: "Planta esquemática · 72 m² cubiertos",
      rooms: [
        {
          id: "balcon",
          label: "Balcón",
          detail: "Balcón al frente con vista abierta.",
          x: 20,
          y: 16,
          w: 160,
          h: 34,
          kind: "exterior",
          furniture: "balcony",
          photoIndex: 0,
        },
        {
          id: "estar",
          label: "Estar / Comedor",
          detail: "Living comedor amplio con salida directa al balcón.",
          x: 20,
          y: 50,
          w: 160,
          h: 108,
          kind: "social",
          furniture: "living",
          photoIndex: 0,
        },
        {
          id: "cocina",
          label: "Cocina",
          detail: "Mesada de granito y sector de lavado.",
          x: 20,
          y: 158,
          w: 160,
          h: 52,
          kind: "service",
          furniture: "kitchen",
          photoIndex: 1,
        },
        {
          id: "dorm1",
          label: "Dorm. Principal",
          detail: "Dormitorio con placard completo.",
          x: 180,
          y: 16,
          w: 120,
          h: 72,
          kind: "private",
          furniture: "bed",
          photoIndex: 1,
        },
        {
          id: "dorm2",
          label: "Dormitorio 2",
          detail: "Segundo dormitorio o escritorio.",
          x: 180,
          y: 88,
          w: 120,
          h: 64,
          kind: "private",
          furniture: "bed",
          photoIndex: 1,
        },
        {
          id: "bano",
          label: "Baño",
          detail: "Baño completo con ventilación natural.",
          x: 180,
          y: 152,
          w: 120,
          h: 58,
          kind: "service",
          furniture: "bath",
          photoIndex: 1,
        },
      ],
    },
    images: [
      {
        url: "/images/unidades/depto_belgrano_2000_b_libertad/principal_16x10.jpg",
        alt_text: "Frente y estar comedor luminoso",
        is_cover: true,
        sort_order: 0,
      },
      {
        url: "/images/unidades/depto_belgrano_2000_b_libertad/galeria_01_16x10.jpg",
        alt_text: "Detalle interior y cocina",
        is_cover: false,
        sort_order: 1,
      },
    ],
    owner: {
      full_name: "Carlos Gómez",
      dni_cuit: "20-30445566-8",
      phone: "3794112233",
      whatsapp: "5493794112233",
      email: "carlos@ejemplo.com",
      client_type: "propietario",
      role: "propietario",
      ownership_pct: 100,
      is_primary: true,
    },
  },
];

function normalizePropertyType(raw) {
  const val = String(raw || "")
    .trim()
    .toLowerCase();
  if (val === "casas") return "casa";
  if (val === "departamentos" || val === "depto" || val === "deptos") return "departamento";
  if (val === "lotes") return "lote";
  if (val === "quintas") return "quinta";
  if (val === "terrenos") return "terreno";
  if (val === "local comercial" || val === "locales comerciales") return "local_comercial";
  return val;
}

function toNullableNumber(val) {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : NaN;
}

function toNullableInt(val) {
  if (val === null || val === undefined || val === "") return null;
  const num = parseInt(val, 10);
  return Number.isFinite(num) ? num : NaN;
}

function isValidImgUrl(raw) {
  const clean = String(raw || "").trim();
  if (!clean || clean.includes("..")) return false;
  return (
    clean.startsWith("/uploads/") ||
    clean.startsWith("/images/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://")
  );
}

function normalizeSpecs(rawSpecs) {
  if (!Array.isArray(rawSpecs)) return [];
  return rawSpecs
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      const label = String(s.label || "").trim();
      const value = String(s.value ?? "").trim();
      return label && value ? { label, value } : null;
    })
    .filter(Boolean);
}

function normalizeStringList(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item) => String(item || "").trim()).filter(Boolean);
}

function extractItemsArray(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.properties)) return parsed.properties;
    if (Array.isArray(parsed.items)) return parsed.items;
    if (Array.isArray(parsed.data)) return parsed.data;
    return [parsed];
  }
  return [];
}

function normalizeOwnerEntry(rawOwner) {
  if (!rawOwner || typeof rawOwner !== "object") return null;
  const clientId = rawOwner.client_id ? parseInt(rawOwner.client_id, 10) : null;
  const roleRaw = String(rawOwner.role || "propietario")
    .trim()
    .toLowerCase();
  const role = VALID_ROLES.has(roleRaw) ? roleRaw : "propietario";
  const ownershipPct = toNullableNumber(rawOwner.ownership_pct);
  const isPrimary = rawOwner.is_primary !== undefined ? Boolean(rawOwner.is_primary) : true;
  const notes = String(rawOwner.notes || "").trim();

  if (clientId && Number.isFinite(clientId) && clientId > 0) {
    return {
      mode: "existing_id",
      client_id: clientId,
      role,
      ownership_pct: ownershipPct !== null && !Number.isNaN(ownershipPct) ? ownershipPct : 100,
      is_primary: isPrimary,
      started_at: rawOwner.started_at ? String(rawOwner.started_at).trim() : "",
      ended_at: rawOwner.ended_at ? String(rawOwner.ended_at).trim() : "",
      notes,
    };
  }

  const clientTypeRaw = String(rawOwner.client_type || "propietario")
    .trim()
    .toLowerCase();
  return {
    mode: "contact",
    full_name: String(rawOwner.full_name || "").trim(),
    dni_cuit: String(rawOwner.dni_cuit || "").trim(),
    phone: String(rawOwner.phone || "").trim(),
    whatsapp: String(rawOwner.whatsapp || "").trim(),
    email: String(rawOwner.email || "")
      .trim()
      .toLowerCase(),
    address: String(rawOwner.address || "").trim(),
    client_type: VALID_CLIENT_TYPES.has(clientTypeRaw) ? clientTypeRaw : "propietario",
    client_notes: String(rawOwner.client_notes || "").trim(),
    role,
    ownership_pct: ownershipPct !== null && !Number.isNaN(ownershipPct) ? ownershipPct : 100,
    is_primary: isPrimary,
    started_at: rawOwner.started_at ? String(rawOwner.started_at).trim() : "",
    ended_at: rawOwner.ended_at ? String(rawOwner.ended_at).trim() : "",
    notes,
  };
}

function buildNormalizedEntry(raw, idx, autoCode, usedCodes) {
  const errors = [];
  const warnings = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      index: idx,
      code: "-",
      title: "Entrada inválida",
      errors: ["Cada elemento del JSON debe ser un objeto válido."],
      warnings: [],
      payload: null,
      ownerEntries: [],
    };
  }

  let code = String(raw.code || "")
    .trim()
    .toUpperCase();
  if (!code && autoCode) {
    let counter = idx + 1;
    let candidate = `IMP-${String(counter).padStart(2, "0")}`;
    while (usedCodes.has(candidate)) {
      counter += 1;
      candidate = `IMP-${String(counter).padStart(2, "0")}`;
    }
    code = candidate;
    warnings.push(`Código autogenerado (${code})`);
  }

  if (code.length < 2) {
    errors.push("code es obligatorio (mínimo 2 caracteres)");
  } else if (usedCodes.has(code)) {
    warnings.push(`El código ${code} ya existe o está repetido`);
  }
  if (code) {
    usedCodes.add(code);
  }

  const title = String(raw.title || "").trim();
  if (title.length < 3) {
    errors.push("title es obligatorio (mínimo 3 caracteres)");
  }

  const propertyType = normalizePropertyType(raw.property_type);
  if (!VALID_TYPES.has(propertyType)) {
    errors.push("property_type debe ser casa, departamento, lote, quinta, terreno o local_comercial");
  }

  const status = String(raw.status || "borrador")
    .trim()
    .toLowerCase();
  if (!VALID_STATUSES.has(status)) {
    errors.push("status inválido (borrador, publicada, reservada, vendida, alquilada, pausada)");
  }

  const salePrice = toNullableNumber(raw.sale_price);
  const rentPrice = toNullableNumber(raw.rent_price);
  const expensesAmount = toNullableNumber(raw.expenses_amount);

  if (Number.isNaN(salePrice) || (salePrice !== null && salePrice < 0)) {
    errors.push("sale_price inválido o negativo");
  }
  if (Number.isNaN(rentPrice) || (rentPrice !== null && rentPrice < 0)) {
    errors.push("rent_price inválido o negativo");
  }
  if (Number.isNaN(expensesAmount) || (expensesAmount !== null && expensesAmount < 0)) {
    errors.push("expenses_amount inválido o negativo");
  }

  let forSale = raw.for_sale !== undefined ? Boolean(raw.for_sale) : Boolean(salePrice && salePrice > 0);
  let forRent = raw.for_rent !== undefined ? Boolean(raw.for_rent) : Boolean(rentPrice && rentPrice > 0);
  if (!forSale && !forRent) {
    errors.push("Debe tener for_sale y/o for_rent en true");
  }

  const saleCurrency = String(raw.sale_currency || "USD")
    .trim()
    .toUpperCase();
  const rentCurrency = String(raw.rent_currency || "ARS")
    .trim()
    .toUpperCase();
  if (saleCurrency !== "USD" && saleCurrency !== "ARS") {
    errors.push("sale_currency debe ser USD o ARS");
  }
  if (rentCurrency !== "USD" && rentCurrency !== "ARS") {
    errors.push("rent_currency debe ser USD o ARS");
  }

  const lat = toNullableNumber(raw.lat);
  const lng = toNullableNumber(raw.lng);
  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    errors.push("lat o lng no son números válidos");
  }

  const rooms = toNullableInt(raw.rooms);
  const bedrooms = toNullableInt(raw.bedrooms);
  const bathrooms = toNullableInt(raw.bathrooms);
  const ageYears = toNullableInt(raw.age_years);
  const garages = raw.garages !== undefined && raw.garages !== null ? parseInt(raw.garages, 10) : 0;
  const coveredM2 = toNullableNumber(raw.covered_m2);
  const totalM2 = toNullableNumber(raw.total_m2);

  if (Number.isNaN(garages) || garages < 0) errors.push("garages inválido");
  if (Number.isNaN(coveredM2) || (coveredM2 !== null && coveredM2 < 0)) errors.push("covered_m2 inválido");
  if (Number.isNaN(totalM2) || (totalM2 !== null && totalM2 < 0)) errors.push("total_m2 inválido");

  const rawImages = Array.isArray(raw.images)
    ? raw.images
    : Array.isArray(raw.image_urls)
    ? raw.image_urls
    : [];
  const normalizedImages = rawImages
    .map((img, iIdx) => {
      if (typeof img === "string") {
        return {
          url: img.trim(),
          alt_text: title,
          is_cover: iIdx === 0,
          sort_order: iIdx,
        };
      }
      if (img && typeof img === "object") {
        return {
          url: String(img.url || "").trim(),
          alt_text: String(img.alt_text || title).trim(),
          is_cover: Boolean(img.is_cover),
          sort_order: Number.isFinite(Number(img.sort_order)) ? Number(img.sort_order) : iIdx,
        };
      }
      return null;
    })
    .filter((img) => img && img.url);

  if (normalizedImages.length > 0 && !normalizedImages.some((i) => i.is_cover)) {
    normalizedImages[0].is_cover = true;
  }

  for (const img of normalizedImages) {
    if (!isValidImgUrl(img.url)) {
      errors.push(`URL de imagen inválida (${img.url})`);
      break;
    }
  }

  const sanitizedFloorplan = raw.floorplan ? sanitizeFloorplan(raw.floorplan) : null;
  if (raw.floorplan && !sanitizedFloorplan) {
    warnings.push("El objeto floorplan no tenía ambientes válidos y se omitirá");
  }

  const rawOwners = [];
  if (Array.isArray(raw.owners)) {
    rawOwners.push(...raw.owners);
  }
  if (raw.owner && typeof raw.owner === "object") {
    rawOwners.push(raw.owner);
  }
  const ownerEntries = rawOwners.map(normalizeOwnerEntry).filter(Boolean);
  for (const owner of ownerEntries) {
    if (owner.mode === "contact") {
      if (owner.full_name.length < 2 || owner.phone.length < 6) {
        errors.push("Cada owner nuevo requiere full_name (>=2) y phone (>=6)");
      }
      if (owner.ownership_pct <= 0 || owner.ownership_pct > 100) {
        errors.push("ownership_pct de owner debe estar entre 1 y 100");
      }
    }
  }

  const payload = {
    code,
    slug: String(raw.slug || "").trim(),
    title,
    property_type: propertyType,
    status,
    featured: Boolean(raw.featured),
    for_sale: forSale,
    sale_price: salePrice,
    sale_currency: saleCurrency,
    for_rent: forRent,
    rent_price: rentPrice,
    rent_currency: rentCurrency,
    expenses_amount: expensesAmount,
    address: String(raw.address || "").trim(),
    neighborhood: String(raw.neighborhood || "").trim(),
    zone_group: String(raw.zone_group || "").trim(),
    city: String(raw.city || "Corrientes Capital").trim() || "Corrientes Capital",
    street_label: String(raw.street_label || "").trim(),
    lat,
    lng,
    rooms: Number.isNaN(rooms) ? null : rooms,
    bedrooms: Number.isNaN(bedrooms) ? null : bedrooms,
    bathrooms: Number.isNaN(bathrooms) ? null : bathrooms,
    garages: Number.isNaN(garages) ? 0 : garages,
    has_outdoor: Boolean(raw.has_outdoor),
    covered_m2: coveredM2,
    total_m2: totalM2,
    age_years: Number.isNaN(ageYears) ? null : ageYears,
    condition_label: String(raw.condition_label || "").trim(),
    legal_status: String(raw.legal_status || "").trim(),
    summary: String(raw.summary || "").trim(),
    internal_notes: String(raw.internal_notes || "").trim(),
    specs: normalizeSpecs(raw.specs),
    amenities: normalizeStringList(raw.amenities),
    nearby_highlights: normalizeStringList(raw.nearby_highlights),
    floorplan: sanitizedFloorplan,
    images: normalizedImages,
    owners: [],
  };

  return {
    index: idx,
    code,
    title,
    propertyType,
    status,
    forSale,
    forRent,
    salePrice,
    saleCurrency,
    rentPrice,
    rentCurrency,
    neighborhood: payload.neighborhood,
    imagesCount: normalizedImages.length,
    hasFloorplan: Boolean(sanitizedFloorplan),
    ownersCount: ownerEntries.length,
    errors,
    warnings,
    payload,
    ownerEntries,
  };
}

export default function PropertyJsonImporterModal({
  open,
  onClose,
  onImported,
  onAuthExpired,
  onNotify,
}) {
  const [jsonText, setJsonText] = useState("");
  const [autoGenerateCode, setAutoGenerateCode] = useState(true);
  const [existingCodes, setExistingCodes] = useState([]);
  const [importing, setImporting] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [results, setResults] = useState([]);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;

    const loadExistingCodes = async () => {
      try {
        const res = await fetch("/api/admin/proxy/admin/properties?limit=100", {
          cache: "no-store",
        });
        if (res.status === 401) {
          onAuthExpired?.();
          return;
        }
        const payload = await res.json().catch(() => null);
        if (!active || !res.ok || !Array.isArray(payload?.data)) return;
        setExistingCodes(
          payload.data
            .map((p) => String(p.code || "").trim().toUpperCase())
            .filter(Boolean)
        );
      } catch {
        // ignore optional duplicate code check failure
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !importing) {
        onClose?.();
      }
    };

    loadExistingCodes();
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      active = false;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, importing, onClose, onAuthExpired]);

  const parsedAnalysis = useMemo(() => {
    const trimmed = jsonText.trim();
    if (!trimmed) {
      return { parseError: "", entries: [] };
    }

    let rawParsed = null;
    try {
      rawParsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        parseError: `JSON inválido: ${err.message}`,
        entries: [],
      };
    }

    const rawList = extractItemsArray(rawParsed);
    if (rawList.length === 0) {
      return {
        parseError: "No se encontraron propiedades dentro del JSON.",
        entries: [],
      };
    }
    if (rawList.length > 50) {
      return {
        parseError: "Por seguridad el lote máximo permitido por envío es de 50 propiedades.",
        entries: [],
      };
    }

    const usedCodes = new Set(existingCodes);
    const entries = rawList.map((raw, idx) =>
      buildNormalizedEntry(raw, idx, autoGenerateCode, usedCodes)
    );
    return { parseError: "", entries };
  }, [jsonText, autoGenerateCode, existingCodes]);

  const validEntries = parsedAnalysis.entries.filter((e) => e.errors.length === 0);
  const invalidEntriesCount = parsedAnalysis.entries.length - validEntries.length;

  const handleLoadExample = () => {
    setJsonText(JSON.stringify(COMPLETE_JSON_TEMPLATE, null, 2));
    setResults([]);
  };

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(COMPLETE_JSON_TEMPLATE, null, 2));
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2200);
      onNotify?.({
        type: "success",
        title: "Plantilla copiada",
        message: "Ya podés pegarla, completarla con tus propiedades e importarla.",
      });
    } catch {
      onNotify?.({
        type: "error",
        title: "No se pudo copiar",
        message: "Tu navegador bloqueó el acceso al portapapeles.",
      });
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([JSON.stringify(COMPLETE_JSON_TEMPLATE, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "plantilla_propiedades_cc_inmobiliaria.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleFormatJson = () => {
    if (!jsonText.trim()) return;
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
    } catch {
      onNotify?.({
        type: "error",
        title: "JSON inválido",
        message: "Corregí la sintaxis antes de formatear.",
      });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (!file) return;
    try {
      const text = await file.text();
      setJsonText(text);
      setResults([]);
    } catch {
      onNotify?.({
        type: "error",
        title: "No se pudo leer el archivo",
        message: "Asegurate de subir un archivo .json válido UTF-8.",
      });
    }
  };

  const resolveOrCreateOwners = async (ownerEntries, cachedClientsList) => {
    const resolved = [];
    for (const entry of ownerEntries) {
      if (entry.mode === "existing_id") {
        resolved.push({
          client_id: entry.client_id,
          role: entry.role,
          ownership_pct: entry.ownership_pct,
          is_primary: entry.is_primary,
          ...(entry.started_at ? { started_at: entry.started_at } : {}),
          ...(entry.ended_at ? { ended_at: entry.ended_at } : {}),
          notes: entry.notes,
        });
        continue;
      }

      const normDni = entry.dni_cuit.replace(/\D+/g, "");
      const normName = entry.full_name.toLowerCase();
      const normPhone = entry.phone.replace(/\D+/g, "");

      let match = cachedClientsList.find((c) => {
        const cDni = String(c.dni_cuit || "").replace(/\D+/g, "");
        if (normDni && cDni && cDni === normDni) return true;
        const cName = String(c.full_name || "").trim().toLowerCase();
        const cPhone = String(c.phone || "").replace(/\D+/g, "");
        return cName === normName && normPhone && cPhone === normPhone;
      });

      if (!match) {
        const createRes = await fetch("/api/admin/proxy/admin/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: entry.full_name,
            dni_cuit: entry.dni_cuit,
            phone: entry.phone,
            whatsapp: entry.whatsapp,
            email: entry.email,
            address: entry.address,
            client_type: entry.client_type,
            notes: entry.client_notes,
          }),
        });

        if (createRes.status === 401) {
          throw new Error("AUTH_EXPIRED");
        }

        const createPayload = await createRes.json().catch(() => null);
        if (!createRes.ok || !createPayload?.data?.id) {
          throw new Error(
            createPayload?.error || `No se pudo registrar al propietario ${entry.full_name}`
          );
        }

        match = createPayload.data;
        cachedClientsList.push(match);
      }

      resolved.push({
        client_id: match.id,
        role: entry.role,
        ownership_pct: entry.ownership_pct,
        is_primary: entry.is_primary,
        ...(entry.started_at ? { started_at: entry.started_at } : {}),
        ...(entry.ended_at ? { ended_at: entry.ended_at } : {}),
        notes: entry.notes,
      });
    }

    return resolved;
  };

  const handleImport = async () => {
    if (validEntries.length === 0 || importing) return;
    setImporting(true);
    setResults([]);

    let clientsCache = [];
    const hasContactOwners = validEntries.some((entry) =>
      entry.ownerEntries.some((o) => o.mode === "contact")
    );

    if (hasContactOwners) {
      try {
        const cRes = await fetch("/api/admin/proxy/admin/clients?limit=100", {
          cache: "no-store",
        });
        if (cRes.status === 401) {
          onAuthExpired?.();
          setImporting(false);
          return;
        }
        const cPayload = await cRes.json().catch(() => null);
        if (cRes.ok && Array.isArray(cPayload?.data)) {
          clientsCache = [...cPayload.data];
        }
      } catch {
        clientsCache = [];
      }
    }

    const outcome = [];
    let successCount = 0;

    for (let i = 0; i < validEntries.length; i += 1) {
      const entry = validEntries[i];
      setProgressText(`Importando ${i + 1} de ${validEntries.length} (${entry.code})...`);

      try {
        const ownersPayload =
          entry.ownerEntries.length > 0
            ? await resolveOrCreateOwners(entry.ownerEntries, clientsCache)
            : [];

        const body = {
          ...entry.payload,
          owners: ownersPayload,
        };

        const res = await fetch("/api/admin/proxy/admin/properties", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (res.status === 401) {
          onAuthExpired?.();
          setImporting(false);
          setProgressText("");
          return;
        }

        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.data) {
          throw new Error(data?.error || "El servidor rechazó la propiedad");
        }

        successCount += 1;
        outcome.push({
          ok: true,
          code: data.data.code,
          title: data.data.title,
          slug: data.data.slug,
          status: data.data.status,
        });
      } catch (err) {
        if (err.message === "AUTH_EXPIRED") {
          onAuthExpired?.();
          setImporting(false);
          setProgressText("");
          return;
        }
        outcome.push({
          ok: false,
          code: entry.code,
          title: entry.title,
          error: err.message || "Error inesperado al importar",
        });
      }
    }

    setResults(outcome);
    setImporting(false);
    setProgressText("");

    if (successCount > 0) {
      setExistingCodes((prev) => [
        ...prev,
        ...outcome.filter((o) => o.ok).map((o) => o.code.toUpperCase()),
      ]);
      onImported?.();
      onNotify?.({
        type: successCount === validEntries.length ? "success" : "info",
        title: "Importación JSON finalizada",
        message: `${successCount} de ${validEntries.length} propiedades creadas correctamente.`,
      });
    } else {
      onNotify?.({
        type: "error",
        title: "No se pudo importar ninguna propiedad",
        message: "Revisá el detalle de errores en pantalla.",
      });
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121312]/65 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="json-importer-title"
    >
      <div className="w-full max-w-6xl max-h-[92dvh] flex flex-col border border-[#D5D0C5] bg-[#F4F1EA] text-[#121312]">
        <div className="bg-[#ECE8DF] border-b border-[#D5D0C5] px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A80038] flex items-center gap-1.5">
              <PiCodeLight className="w-4 h-4 shrink-0" />
              <span>Carga masiva o individual</span>
            </p>
            <h2 id="json-importer-title" className="text-xl font-serif font-medium truncate">
              Importar propiedades mediante JSON
            </h2>
          </div>

          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            aria-label="Cerrar importador JSON"
            className="h-9 w-9 border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-50 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <PiXLight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <label className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer">
                <PiUploadSimpleLight className="w-4 h-4 text-[#A80038]" />
                <span>Subir archivo .json</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleLoadExample}
                className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PiFileTextLight className="w-4 h-4 text-[#A80038]" />
                <span>Cargar ejemplo completo</span>
              </button>

              <button
                type="button"
                onClick={handleCopyTemplate}
                className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedTemplate ? (
                  <PiCheckLight className="w-4 h-4 text-[#A80038]" />
                ) : (
                  <PiCopySimpleLight className="w-4 h-4" />
                )}
                <span>{copiedTemplate ? "Copiada" : "Copiar plantilla"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PiDownloadSimpleLight className="w-4 h-4" />
                <span>Descargar plantilla</span>
              </button>

              <button
                type="button"
                onClick={handleFormatJson}
                className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PiMagicWandLight className="w-4 h-4" />
                <span>Formatear</span>
              </button>

              {jsonText && (
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => {
                    setJsonText("");
                    setResults([]);
                  }}
                  className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs font-medium text-[#5A5852] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PiTrashLight className="w-4 h-4" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A5852]">
                <span>
                  Acepta un objeto individual, un array `[...]` o `{`{ properties: [...] }`}` con precios, coordenadas, specs, amenities, croquis, imágenes por URL y propietario.
                </span>
              </div>

              <textarea
                rows={18}
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  setResults([]);
                }}
                spellCheck={false}
                placeholder='Pegá acá tu JSON o pulsá "Cargar ejemplo completo" para ver todos los campos disponibles...'
                className="w-full p-3.5 rounded-none border border-[#D5D0C5] bg-white font-mono text-xs leading-relaxed text-[#121312] focus:outline-none focus:border-[#A80038]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#121312] cursor-pointer">
              <input
                type="checkbox"
                checked={autoGenerateCode}
                onChange={(e) => setAutoGenerateCode(e.target.checked)}
                className="w-4 h-4 accent-[#A80038]"
              />
              <span>Autogenerar código (ej. IMP-01) si algún ítem del JSON no trae campo `code`</span>
            </label>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="border border-[#D5D0C5] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#D5D0C5] pb-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#121312]">
                  Validación previa del lote
                </h3>
                {parsedAnalysis.entries.length > 0 && (
                  <span className="text-xs text-[#5A5852] tabular-nums">
                    {validEntries.length} listas · {invalidEntriesCount} con error
                  </span>
                )}
              </div>

              {parsedAnalysis.parseError ? (
                <div className="p-3 border border-[#A80038]/40 bg-[#FCE7EE] text-xs text-[#7F002A] flex items-start gap-2">
                  <PiWarningCircleLight className="w-4 h-4 shrink-0 mt-0.5 text-[#A80038]" />
                  <span>{parsedAnalysis.parseError}</span>
                </div>
              ) : parsedAnalysis.entries.length === 0 ? (
                <p className="text-xs text-[#5A5852]">
                  Pegá o subí un JSON para previsualizar cada inmueble antes de enviarlo al servidor. Si creás propietarios nuevos en `owner` / `owners`, se crean o reutilizan automáticamente.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {parsedAnalysis.entries.map((item) => {
                    const hasErr = item.errors.length > 0;
                    const priceSummary = [
                      item.forSale && item.salePrice != null
                        ? `Venta ${item.saleCurrency} ${item.salePrice.toLocaleString("es-AR")}`
                        : item.forSale
                        ? "Venta"
                        : null,
                      item.forRent && item.rentPrice != null
                        ? `Alquiler ${item.rentCurrency} ${item.rentPrice.toLocaleString("es-AR")}`
                        : item.forRent
                        ? "Alquiler"
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <div
                        key={`${item.index}-${item.code}`}
                        className={`p-3 border text-xs space-y-1.5 ${
                          hasErr
                            ? "border-[#A80038]/45 bg-[#FCE7EE]/60"
                            : "border-[#D5D0C5] bg-[#F4F1EA]/55"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#121312] truncate">
                            {item.code || `#${item.index + 1}`} · {item.title || "Sin título"}
                          </span>
                          <span className="px-1.5 py-0.5 bg-white border border-[#D5D0C5] text-[10px] uppercase tracking-wider shrink-0">
                            {item.status || "-"}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#5A5852] tabular-nums">
                          {[
                            item.propertyType || "tipo?",
                            priceSummary || "sin operación",
                            item.neighborhood || "",
                            `${item.imagesCount} foto(s)`,
                            item.hasFloorplan ? "Croquis" : "",
                            item.ownersCount > 0 ? `${item.ownersCount} titular(es)` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>

                        {item.warnings.map((w) => (
                          <p key={w} className="text-[11px] text-[#825F1E]">
                            Aviso: {w}
                          </p>
                        ))}
                        {item.errors.map((err) => (
                          <p key={err} className="text-[11px] font-medium text-[#7F002A]">
                            Error: {err}
                          </p>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {results.length > 0 && (
              <div className="border border-[#D5D0C5] bg-white p-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#121312]">
                  Resultado de la importación
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 text-xs">
                  {results.map((r, idx) => (
                    <div
                      key={`${r.code}-${idx}`}
                      className={`p-2.5 border flex items-start justify-between gap-2 ${
                        r.ok
                          ? "border-[#D5D0C5] bg-[#F4F1EA]/70"
                          : "border-[#A80038]/40 bg-[#FCE7EE]/70"
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {r.ok ? (
                          <PiCheckCircleLight className="w-4 h-4 text-[#A80038] shrink-0 mt-0.5" />
                        ) : (
                          <PiWarningCircleLight className="w-4 h-4 text-[#A80038] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-[#121312] truncate">
                            {r.code} · {r.title}
                          </p>
                          <p className="text-[11px] text-[#5A5852]">
                            {r.ok ? `Guardada (${r.status})` : r.error}
                          </p>
                        </div>
                      </div>
                      {r.ok && r.status === "publicada" && r.slug && (
                        <Link
                          href={`/${r.slug}`}
                          target="_blank"
                          className="text-[11px] font-medium text-[#A80038] hover:underline shrink-0"
                        >
                          Abrir
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-[#ECE8DF] border-t border-[#D5D0C5] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-[#5A5852]">
            {progressText ||
              "Podés importar en borrador o publicadas directamente hacia el catálogo."}
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={importing}
              onClick={onClose}
              className="h-10 px-4 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer disabled:opacity-50"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={importing || validEntries.length === 0 || Boolean(parsedAnalysis.parseError)}
              onClick={handleImport}
              className="h-10 px-5 bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-55 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {importing
                ? "Importando..."
                : validEntries.length > 0
                ? `Importar ${validEntries.length} ${validEntries.length === 1 ? "propiedad" : "propiedades"}`
                : "Importar propiedades"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
