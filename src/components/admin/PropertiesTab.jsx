"use client";

import { createAdminSearch } from "@/lib/adminSearch";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  PiArrowLeftLight,
  PiArrowRightLight,
  PiArrowSquareOutLight,
  PiArrowsClockwiseLight,
  PiArrowsLeftRightLight,
  PiBuildingsLight,
  PiCameraLight,
  PiCaretLeftLight,
  PiCaretRightLight,
  PiCheckLight,
  PiFileTextLight,
  PiLinkLight,
  PiMagnifyingGlassLight,
  PiMapPinLight,
  PiPencilSimpleLight,
  PiPlugLight,
  PiPlusLight,
  PiRulerLight,
  PiStarFill,
  PiStarLight,
  PiTrashLight,
  PiUploadSimpleLight,
  PiUserMinusLight,
  PiUserPlusLight,
  PiUsersLight,
  PiWarningLight,
  PiXLight,
} from "react-icons/pi";
import AdminConfirmModal from "@/components/admin/AdminConfirmModal";
import AdminLocationPicker from "@/components/admin/AdminLocationPicker";
import PropertyCicSyncModal from "@/components/admin/PropertyCicSyncModal";
import FloorplanBuilder, {
  createEmptyFloorplan,
  sanitizeFloorplan,
} from "@/components/admin/FloorplanBuilder";

const PROPERTY_TYPES = [
  { value: "departamento", label: "Departamento" },
  { value: "casa", label: "Casa" },
  { value: "lote", label: "Lote" },
  { value: "quinta", label: "Quinta" },
  { value: "terreno", label: "Terreno" },
  { value: "local_comercial", label: "Local comercial" },
];

const PROPERTY_STATUSES = [
  { value: "borrador", label: "Borrador" },
  { value: "publicada", label: "Publicada" },
  { value: "reservada", label: "Reservada" },
  { value: "vendida", label: "Vendida" },
  { value: "alquilada", label: "Alquilada" },
  { value: "pausada", label: "Pausada" },
];

const STATUS_META = {
  publicada: {
    label: "Publicada",
    badgeClass: "bg-[#FCE7EE] border-[#A80038]/40 text-[#7F002A]",
  },
  borrador: {
    label: "Borrador",
    badgeClass: "bg-[#ECE8DF] border-[#D5D0C5] text-[#5A5852]",
  },
  reservada: {
    label: "Reservada",
    badgeClass: "bg-[#F4F1EA] border-[#A37C32]/50 text-[#825F1E]",
  },
  vendida: {
    label: "Vendida",
    badgeClass: "bg-[#121312] border-[#121312] text-white",
  },
  alquilada: {
    label: "Alquilada",
    badgeClass: "bg-[#121312] border-[#121312] text-white",
  },
  pausada: {
    label: "Pausada",
    badgeClass: "bg-white border-[#D5D0C5] text-[#5A5852]",
  },
};

const CLIENT_ROLES = [
  { value: "propietario", label: "Propietario" },
  { value: "copropietario", label: "Copropietario" },
  { value: "apoderado", label: "Apoderado" },
  { value: "inquilino", label: "Inquilino" },
];

const WIZARD_STEPS = [
  {
    id: 1,
    shortLabel: "Identidad",
    title: "Identidad y operación",
    description: "Definí código, título, tipología, estado y valores de venta o alquiler.",
    icon: PiBuildingsLight,
  },
  {
    id: 2,
    shortLabel: "Ubicación",
    title: "Ubicación y mapa",
    description: "Buscá la dirección o mové el pin en el mapa para fijar las coordenadas.",
    icon: PiMapPinLight,
  },
  {
    id: 3,
    shortLabel: "Ficha técnica",
    title: "Medidas y descripción",
    description: "Ambientes, superficies, documentación, resumen comercial y equipamiento.",
    icon: PiFileTextLight,
  },
  {
    id: 4,
    shortLabel: "Croquis",
    title: "Croquis interactivo",
    description: "Plano arquitectónico opcional de ambientes para la ficha pública.",
    icon: PiRulerLight,
  },
  {
    id: 5,
    shortLabel: "Propietarios",
    title: "Propietarios y partes",
    description: "Asociá titulares registrados o creá un nuevo contacto en el momento.",
    icon: PiUsersLight,
  },
  {
    id: 6,
    shortLabel: "Galería",
    title: "Galería fotográfica",
    description: "Subí imágenes, elegí la portada y definí el orden de visualización.",
    icon: PiCameraLight,
  },
];

function emptyQuickOwner() {
  return {
    full_name: "",
    phone: "",
    dni_cuit: "",
    whatsapp: "",
    email: "",
    role: "propietario",
    ownership_pct: "100",
  };
}

function emptyFormState() {
  return {
    id: null,
    code: "",
    slug: "",
    title: "",
    property_type: "departamento",
    status: "publicada",
    featured: false,
    for_sale: true,
    sale_price: "",
    sale_currency: "USD",
    for_rent: false,
    rent_price: "",
    rent_currency: "ARS",
    expenses_amount: "",
    address: "",
    neighborhood: "",
    zone_group: "",
    city: "Corrientes Capital",
    street_label: "",
    lat: "",
    lng: "",
    rooms: "",
    bedrooms: "",
    bathrooms: "",
    garages: "0",
    has_outdoor: false,
    covered_m2: "",
    total_m2: "",
    age_years: "",
    condition_label: "",
    legal_status: "",
    summary: "",
    specs: [],
    amenitiesText: "",
    nearbyText: "",
    internal_notes: "",
    hasFloorplan: false,
    floorplan: createEmptyFloorplan(),
  };
}

function mapDetailToForm(prop) {
  const hasFp = Boolean(
    prop.floorplan && Array.isArray(prop.floorplan.rooms) && prop.floorplan.rooms.length > 0
  );

  return {
    id: prop.id,
    code: prop.code || "",
    slug: prop.slug || "",
    title: prop.title || "",
    property_type: prop.property_type || "departamento",
    status: prop.status || "borrador",
    featured: Boolean(prop.featured),
    for_sale: Boolean(prop.for_sale),
    sale_price: prop.sale_price != null ? String(prop.sale_price) : "",
    sale_currency: prop.sale_currency || "USD",
    for_rent: Boolean(prop.for_rent),
    rent_price: prop.rent_price != null ? String(prop.rent_price) : "",
    rent_currency: prop.rent_currency || "ARS",
    expenses_amount: prop.expenses_amount != null ? String(prop.expenses_amount) : "",
    address: prop.address || "",
    neighborhood: prop.neighborhood || "",
    zone_group: prop.zone_group || "",
    city: prop.city || "Corrientes Capital",
    street_label: prop.street_label || "",
    lat: prop.lat != null ? String(prop.lat) : "",
    lng: prop.lng != null ? String(prop.lng) : "",
    rooms: prop.rooms != null ? String(prop.rooms) : "",
    bedrooms: prop.bedrooms != null ? String(prop.bedrooms) : "",
    bathrooms: prop.bathrooms != null ? String(prop.bathrooms) : "",
    garages: prop.garages != null ? String(prop.garages) : "0",
    has_outdoor: Boolean(prop.has_outdoor),
    covered_m2: prop.covered_m2 != null ? String(prop.covered_m2) : "",
    total_m2: prop.total_m2 != null ? String(prop.total_m2) : "",
    age_years: prop.age_years != null ? String(prop.age_years) : "",
    condition_label: prop.condition_label || "",
    legal_status: prop.legal_status || "",
    summary: prop.summary || "",
    specs: Array.isArray(prop.specs) ? prop.specs : [],
    amenitiesText: Array.isArray(prop.amenities) ? prop.amenities.join("\n") : "",
    nearbyText: Array.isArray(prop.nearby_highlights) ? prop.nearby_highlights.join("\n") : "",
    internal_notes: prop.internal_notes || "",
    hasFloorplan: hasFp,
    floorplan: hasFp ? prop.floorplan : createEmptyFloorplan(),
  };
}

function toOptFloat(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

function toOptInt(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = parseInt(val, 10);
  return Number.isNaN(num) ? null : num;
}

function formatMoney(amount, currency) {
  if (amount == null || Number(amount) <= 0) return null;
  const formatted = Math.round(Number(amount))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return currency === "USD" ? `USD ${formatted}` : `$ ${formatted}`;
}

function getPropertyWarnings(prop) {
  const missingPhotos = !Array.isArray(prop.images) || prop.images.length === 0;
  const missingOwner = !prop.primary_owner;
  const missingCoords = prop.lat == null || prop.lng == null;
  return { missingPhotos, missingOwner, missingCoords };
}

function previewSlugText(slugRaw, titleRaw, codeRaw) {
  const source = (slugRaw || titleRaw || codeRaw || "").trim().toLowerCase();
  if (!source) return "auto-desde-titulo";
  return source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

async function fetchPropertiesBundle() {
  const [propsRes, clientsRes] = await Promise.all([
    fetch("/api/admin/proxy/admin/properties?limit=100", { cache: "no-store" }),
    fetch("/api/admin/proxy/admin/clients?limit=100", { cache: "no-store" }),
  ]);

  if (propsRes.status === 401 || clientsRes.status === 401) {
    return { authExpired: true, nextItems: [], nextClients: null };
  }

  const propsData = await propsRes.json().catch(() => null);
  const clientsData = await clientsRes.json().catch(() => null);

  if (!propsRes.ok) {
    throw new Error(propsData?.error || "No se pudieron cargar los inmuebles");
  }

  return {
    authExpired: false,
    nextItems: Array.isArray(propsData?.data) ? propsData.data : [],
    nextClients: clientsRes.ok && Array.isArray(clientsData?.data) ? clientsData.data : null,
  };
}

export default function PropertiesTab({
  isActive = true,
  onAuthExpired,
  onNotify,
  onClientsChanged,
  onEditingChange,
  onRequestExit,
  onCountsChange,
  refreshKey = 0,
}) {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [operationFilter, setOperationFilter] = useState("todas");
  const [typeFilter, setTypeFilter] = useState("todas");
  const [sortBy, setSortBy] = useState("recientes");
  const [quickScope, setQuickScope] = useState("all");

  const [editingStatusId, setEditingStatusId] = useState(null);
  const [draftStatus, setDraftStatus] = useState("");
  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [openingId, setOpeningId] = useState(null);
  const [cicModalProp, setCicModalProp] = useState(null);

  const [mode, setMode] = useState("list");
  const [wizardStep, setWizardStep] = useState(1);
  const [form, setForm] = useState(emptyFormState);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState(() =>
    JSON.stringify(emptyFormState())
  );
  const [saving, setSaving] = useState(false);

  const [images, setImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [imageFiles, setImageFiles] = useState([]);
  const [imageIsCover, setImageIsCover] = useState(false);
  const [dragOverUpload, setDragOverUpload] = useState(false);
  const fileInputRef = useRef(null);
  const specsContainerRef = useRef(null);
  const previewUrlsRef = useRef(new Set());
  const imageReorderQueueRef = useRef(Promise.resolve());
  const imageReorderSeqRef = useRef(0);

  const [linkedClients, setLinkedClients] = useState([]);
  const [pendingOwners, setPendingOwners] = useState([]);
  const [linkClientId, setLinkClientId] = useState("");
  const [linkRole, setLinkRole] = useState("propietario");
  const [linkPct, setLinkPct] = useState("100");
  const [linkingClient, setLinkingClient] = useState(false);
  const [detachingKey, setDetachingKey] = useState(null);

  const [showQuickOwner, setShowQuickOwner] = useState(false);
  const [quickOwner, setQuickOwner] = useState(emptyQuickOwner);
  const [creatingOwner, setCreatingOwner] = useState(false);

  const applyPropertiesBundle = useCallback(
    ({ nextItems, nextClients }, showToast = false) => {
      setLoadError("");
      setItems(nextItems);
      if (nextClients) {
        setClients(nextClients);
      }
      onCountsChange?.({
        inmuebles: nextItems.length,
        ...(nextClients ? { propietarios: nextClients.length } : {}),
      });
      if (showToast) {
        onNotify?.({
          type: "info",
          title: "Listado actualizado",
          message: "Se sincronizaron los inmuebles desde el servidor.",
        });
      }
    },
    [onCountsChange, onNotify]
  );

  const loadData = useCallback(
    async ({ showToast = false } = {}) => {
      try {
        const res = await fetchPropertiesBundle();
        if (res.authExpired) {
          onAuthExpired?.();
          return;
        }
        applyPropertiesBundle(res, showToast);
      } catch (err) {
        const msg = err.message || "Error cargando inmuebles";
        setLoadError(msg);
        onNotify?.({
          type: "error",
          title: "Error de carga",
          message: msg,
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onAuthExpired, onNotify, applyPropertiesBundle]
  );

  useEffect(() => {
    let active = true;
    const syncPortfolio = async () => {
      try {
        const res = await fetchPropertiesBundle();
        if (!active) return;
        if (res.authExpired) {
          onAuthExpired?.();
          return;
        }
        applyPropertiesBundle(res, false);
      } catch (err) {
        if (!active) return;
        const msg = err.message || "Error cargando inmuebles";
        setLoadError(msg);
        onNotify?.({
          type: "error",
          title: "Error de carga",
          message: msg,
        });
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    syncPortfolio();
    return () => {
      active = false;
    };
  }, [refreshKey, onAuthExpired, onNotify, applyPropertiesBundle]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    setLoadError("");
    loadData({ showToast: true });
  };

  const handleRetryLoad = () => {
    setLoading(true);
    setLoadError("");
    loadData();
  };

  const isDirty = useMemo(() => {
    if (mode !== "form") return false;
    return JSON.stringify(form) !== initialFormSnapshot;
  }, [mode, form, initialFormSnapshot]);

  useEffect(() => {
    if (!isActive) return;
    if (mode === "form") {
      onEditingChange?.({
        badge: form.id ? "Editando" : "Alta",
        title: form.id
          ? `${form.code || "Inmueble"}${form.title ? ` · ${form.title}` : ""}`
          : form.title?.trim() || "Nuevo inmueble",
        backLabel: "Volver a Inmuebles",
        isDirty,
        onExit: () => setMode("list"),
      });
    } else {
      onEditingChange?.(null);
    }
  }, [isActive, mode, form.id, form.code, form.title, isDirty, onEditingChange]);

  useEffect(() => {
    return () => onEditingChange?.(null);
  }, [onEditingChange]);

  const stats = useMemo(() => {
    const published = items.filter((i) => i.status === "publicada").length;
    const featured = items.filter((i) => Boolean(i.featured)).length;
    const attention = items.filter((i) => {
      const w = getPropertyWarnings(i);
      return w.missingPhotos || w.missingOwner || w.missingCoords;
    }).length;
    return { total: items.length, published, featured, attention };
  }, [items]);

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "todas" ||
    operationFilter !== "todas" ||
    typeFilter !== "todas" ||
    quickScope !== "all" ||
    sortBy !== "recientes";

  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("todas");
    setOperationFilter("todas");
    setTypeFilter("todas");
    setQuickScope("all");
    setSortBy("recientes");
  };

  const filteredItems = useMemo(() => {
    const matches = createAdminSearch(search);
    const list = items.filter((item) => {
      const matchStatus = statusFilter === "todas" || item.status === statusFilter;
      const matchType = typeFilter === "todas" || item.property_type === typeFilter;
      const matchOp =
        operationFilter === "todas" ||
        (operationFilter === "venta" && item.for_sale && !item.for_rent) ||
        (operationFilter === "alquiler" && item.for_rent && !item.for_sale) ||
        (operationFilter === "ambos" && item.for_sale && item.for_rent);
      const w = getPropertyWarnings(item);
      const matchScope =
        quickScope === "all" ||
        (quickScope === "featured" && item.featured) ||
        (quickScope === "attention" && (w.missingPhotos || w.missingOwner || w.missingCoords));
      const matchSearch = matches(item.code, item.title, item.neighborhood, item.address, item.primary_owner?.full_name);
      return matchStatus && matchType && matchOp && matchScope && matchSearch;
    });

    if (sortBy === "codigo") {
      return [...list].sort((a, b) => (a.code || "").localeCompare(b.code || ""));
    }
    if (sortBy === "precio_desc") {
      return [...list].sort((a, b) => {
        const pa = Number(a.sale_price || a.rent_price || 0);
        const pb = Number(b.sale_price || b.rent_price || 0);
        return pb - pa;
      });
    }
    if (sortBy === "precio_asc") {
      return [...list].sort((a, b) => {
        const pa = Number(a.sale_price || a.rent_price || 0);
        const pb = Number(b.sale_price || b.rent_price || 0);
        return pa - pb;
      });
    }
    return list;
  }, [items, search, statusFilter, typeFilter, operationFilter, quickScope, sortBy]);

  const resetOwnerWidgets = () => {
    setLinkClientId("");
    setLinkRole("propietario");
    setLinkPct("100");
    setShowQuickOwner(false);
    setQuickOwner(emptyQuickOwner());
  };

  const resetUploadQueue = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current.clear();
    setImageFiles([]);
    setImageIsCover(false);
    setUploadProgress("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const syncPropertyImagesInList = useCallback((propertyId, nextImages) => {
    if (!propertyId) return;
    setItems((prev) =>
      prev.map((it) => (it.id === propertyId ? { ...it, images: nextImages } : it))
    );
  }, []);

  const handleOpenCreate = () => {
    const initial = emptyFormState();
    setInitialFormSnapshot(JSON.stringify(initial));
    setForm(initial);
    setImages([]);
    setLinkedClients([]);
    setPendingOwners([]);
    resetOwnerWidgets();
    resetUploadQueue();
    setWizardStep(1);
    setMode("form");
  };

  const handleOpenEdit = async (id) => {
    setOpeningId(id);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${id}`, { cache: "no-store" });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo abrir la ficha");
      }
      const mapped = mapDetailToForm(payload.data);
      setInitialFormSnapshot(JSON.stringify(mapped));
      setForm(mapped);
      setImages(Array.isArray(payload.data.images) ? payload.data.images : []);
      setLinkedClients(Array.isArray(payload.data.clients) ? payload.data.clients : []);
      setPendingOwners([]);
      resetOwnerWidgets();
      resetUploadQueue();
      setWizardStep(1);
      setMode("form");
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo abrir el inmueble",
        message: err.message || "Error consultando la ficha.",
      });
    } finally {
      setOpeningId(null);
    }
  };

  const scrollWizardTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const focusFieldById = (id) => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el && typeof el.focus === "function") {
        el.focus();
      }
    });
  };

  const validateRequiredIdentity = () => {
    if (!form.code.trim()) {
      onNotify?.({
        type: "error",
        title: "Código obligatorio",
        message: "Ingresá el código interno del inmueble (ej. CC-08) antes de continuar.",
      });
      setWizardStep(1);
      focusFieldById("prop-code");
      return false;
    }
    if (!form.title.trim()) {
      onNotify?.({
        type: "error",
        title: "Título obligatorio",
        message: "Ingresá el título comercial del inmueble antes de continuar.",
      });
      setWizardStep(1);
      focusFieldById("prop-title");
      return false;
    }
    if (!form.for_sale && !form.for_rent) {
      onNotify?.({
        type: "error",
        title: "Operación requerida",
        message: "Seleccioná al menos una operación activa (Venta o Alquiler).",
      });
      setWizardStep(1);
      focusFieldById("prop-for-sale");
      return false;
    }
    return true;
  };

  const persistProperty = async ({ nextStep = null, returnToList = false } = {}) => {
    if (!validateRequiredIdentity()) {
      setWizardStep(1);
      scrollWizardTop();
      return null;
    }

    setSaving(true);

    const amenities = form.amenitiesText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    const nearby_highlights = form.nearbyText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const isEdit = Boolean(form.id);
    const cleanFloorplan = form.hasFloorplan ? sanitizeFloorplan(form.floorplan) : null;

    const payload = {
      code: form.code.trim(),
      slug: form.slug.trim(),
      title: form.title.trim(),
      property_type: form.property_type,
      status: form.status,
      featured: Boolean(form.featured),
      for_sale: Boolean(form.for_sale),
      sale_price: form.for_sale ? toOptFloat(form.sale_price) : null,
      sale_currency: form.sale_currency || "USD",
      for_rent: Boolean(form.for_rent),
      rent_price: form.for_rent ? toOptFloat(form.rent_price) : null,
      rent_currency: form.rent_currency || "ARS",
      expenses_amount: toOptFloat(form.expenses_amount),
      address: form.address.trim(),
      neighborhood: form.neighborhood.trim(),
      zone_group: form.zone_group.trim(),
      city: form.city.trim() || "Corrientes Capital",
      street_label: form.street_label.trim(),
      lat: toOptFloat(form.lat),
      lng: toOptFloat(form.lng),
      rooms: toOptInt(form.rooms),
      bedrooms: toOptInt(form.bedrooms),
      bathrooms: toOptInt(form.bathrooms),
      garages: toOptInt(form.garages) || 0,
      has_outdoor: Boolean(form.has_outdoor),
      covered_m2: toOptFloat(form.covered_m2),
      total_m2: toOptFloat(form.total_m2),
      age_years: toOptInt(form.age_years),
      condition_label: form.condition_label.trim(),
      legal_status: form.legal_status.trim(),
      summary: form.summary.trim(),
      specs: Array.isArray(form.specs)
        ? form.specs
            .map((s) => ({
              label: (s?.label || "").trim(),
              value: (s?.value || "").trim(),
            }))
            .filter((s) => s.label && s.value)
        : [],
      amenities,
      nearby_highlights,
      floorplan: cleanFloorplan,
      internal_notes: form.internal_notes.trim(),
      ...(!isEdit && pendingOwners.length > 0
        ? {
            owners: pendingOwners.map((o, idx) => ({
              client_id: Number(o.client_id),
              role: o.role,
              ownership_pct: o.ownership_pct,
              is_primary: idx === 0,
            })),
          }
        : {}),
    };

    try {
      const url = isEdit
        ? `/api/admin/proxy/admin/properties/${form.id}`
        : "/api/admin/proxy/admin/properties";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        onAuthExpired?.();
        return null;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.data) {
        throw new Error(data?.error || "Error guardando inmueble");
      }

      const savedItem = data.data;
      const savedForm = mapDetailToForm(savedItem);
      setInitialFormSnapshot(JSON.stringify(savedForm));
      setForm(savedForm);
      setImages(Array.isArray(savedItem.images) ? savedItem.images : []);
      setLinkedClients(Array.isArray(savedItem.clients) ? savedItem.clients : []);
      setPendingOwners([]);

      setItems((prev) => {
        const exists = prev.some((it) => it.id === savedItem.id);
        const nextList = exists
          ? prev.map((it) => (it.id === savedItem.id ? savedItem : it))
          : [savedItem, ...prev];
        onCountsChange?.({ inmuebles: nextList.length });
        return nextList;
      });

      onNotify?.({
        type: "success",
        title: isEdit ? "Inmueble actualizado" : "Inmueble creado",
        message: isEdit
          ? `${savedItem.code} guardado correctamente.`
          : nextStep === 6
          ? `${savedItem.code} creado. Ya podés subir fotografías a la galería.`
          : `${savedItem.code} guardado en la cartera.`,
      });

      loadData();

      if (returnToList) {
        setMode("list");
      } else if (nextStep) {
        setWizardStep(nextStep);
        scrollWizardTop();
      }

      return savedItem;
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo guardar",
        message: err.message || "Revisá los campos obligatorios e intentá nuevamente.",
      });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGoToStep = async (targetStep) => {
    if (targetStep === wizardStep || saving) return;
    if (targetStep > wizardStep && wizardStep === 1 && !validateRequiredIdentity()) {
      return;
    }
    if (!form.id && targetStep === 6) {
      await persistProperty({ nextStep: 6 });
      return;
    }
    setWizardStep(targetStep);
    scrollWizardTop();
  };

  const saveFromShortcut = useEffectEvent(() => {
    if (saving || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
    void persistProperty();
  });

  useEffect(() => {
    if (!isActive || mode !== "form") return;
    function handleSaveShortcut(event) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (!event.repeat && !event.isComposing) saveFromShortcut();
    }
    const options = { capture: true };
    window.addEventListener("keydown", handleSaveShortcut, options);
    return () => window.removeEventListener("keydown", handleSaveShortcut, options);
  }, [isActive, mode]);

  const handleWizardKeyDown = (e) => {
    if (
      e.key !== "Enter" ||
      e.shiftKey ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.nativeEvent?.isComposing
    ) {
      return;
    }

    const target = e.target;
    if (!target || typeof target.closest !== "function") return;
    if (
      target.tagName === "TEXTAREA" ||
      target.tagName === "BUTTON" ||
      target.tagName === "A" ||
      target.type === "file" ||
      target.closest("[data-no-wizard-enter='true']")
    ) {
      return;
    }
    if (target.tagName !== "INPUT" && target.tagName !== "SELECT") {
      return;
    }

    e.preventDefault();
    if (saving) return;

    if (form.id) {
      persistProperty();
    } else if (wizardStep < 5) {
      handleGoToStep(wizardStep + 1);
    } else if (wizardStep === 5) {
      persistProperty({ nextStep: 6 });
    }
  };

  const handleOpenStatusEdit = (prop) => {
    setPendingConfirm(null);
    setEditingStatusId(prop.id);
    setDraftStatus(prop.status);
  };

  const handleCancelStatusEdit = () => {
    setEditingStatusId(null);
    setDraftStatus("");
  };

  const handleConfirmStatus = async (prop) => {
    const nextStatus = draftStatus;
    if (!nextStatus || nextStatus === prop.status) {
      handleCancelStatusEdit();
      return;
    }

    const previousItems = items;
    setItems((prev) =>
      prev.map((item) => (item.id === prop.id ? { ...item, status: nextStatus } : item))
    );
    handleCancelStatusEdit();

    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${prop.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.status === 401) {
        setItems(previousItems);
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo cambiar el estado");
      }
      const nextLabel = STATUS_META[nextStatus]?.label || nextStatus;
      onNotify?.({
        type: "success",
        title: "Estado actualizado",
        message: `${prop.code} pasó a ${nextLabel}.`,
      });
    } catch (err) {
      setItems(previousItems);
      onNotify?.({
        type: "error",
        title: "Error cambiando estado",
        message: err.message || "Se restauró el estado anterior.",
      });
    }
  };

  const handleDeleteProperty = async (prop) => {
    const previousItems = items;
    const optimisticList = items.filter((p) => p.id !== prop.id);
    setItems(optimisticList);
    onCountsChange?.({ inmuebles: optimisticList.length });
    setPendingConfirm(null);

    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${prop.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setItems(previousItems);
        onCountsChange?.({ inmuebles: previousItems.length });
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar el inmueble");
      }
      onNotify?.({
        type: "success",
        title: "Inmueble eliminado",
        message: `${prop.code} · ${prop.title} fue eliminado.`,
      });
    } catch (err) {
      setItems(previousItems);
      onCountsChange?.({ inmuebles: previousItems.length });
      onNotify?.({
        type: "error",
        title: "Error eliminando inmueble",
        message: err.message || "No se pudo completar la baja.",
      });
    }
  };

  const handleFilesPicked = (fileList) => {
    if (uploadingImage) return;
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    const selected = Array.from(fileList || [])
      .filter((f) => {
        if (!allowed.has(f.type)) {
          onNotify?.({
            type: "error",
            title: "Formato no admitido",
            message: `${f.name}: usá archivos JPEG, PNG o WEBP.`,
          });
          return false;
        }
        if (f.size > 5 * 1024 * 1024) {
          onNotify?.({
            type: "error",
            title: "Archivo muy pesado",
            message: `${f.name} supera el límite de 5 MB.`,
          });
          return false;
        }
        return true;
      })
      .map((file) => {
        const previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.add(previewUrl);
        return { file, previewUrl, alt: "" };
      });
    if (selected.length > 0) {
      setImageFiles((prev) => [...prev, ...selected]);
    }
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    if (!form.id) return;
    if (imageFiles.length === 0) {
      onNotify?.({
        type: "info",
        title: "Elegí una fotografía",
        message: "Seleccioná o arrastrá al menos una imagen antes de subir.",
      });
      return;
    }
    setUploadingImage(true);

    let uploadedCount = 0;
    let currentSortOrder = images.length;
    let nextImagesSnapshot = [...images];

    try {
      for (let i = 0; i < imageFiles.length; i += 1) {
        const { file } = imageFiles[i];
        setUploadProgress(`Subiendo ${i + 1} de ${imageFiles.length}...`);

        const markCover = imageIsCover && i === 0;
        const fd = new FormData();
        fd.append("file", file);
        fd.append(
          "alt_text",
          imageFiles[i].alt.trim()
        );
        fd.append("is_cover", markCover ? "true" : "false");
        fd.append("sort_order", String(currentSortOrder));
        currentSortOrder += 1;

        const res = await fetch(`/api/admin/proxy/admin/properties/${form.id}/images`, {
          method: "POST",
          body: fd,
        });
        if (res.status === 401) {
          onAuthExpired?.();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.data) {
          throw new Error(data?.error || `No se pudo subir ${file.name}`);
        }

        uploadedCount += 1;
        nextImagesSnapshot = data.data.is_cover
          ? [data.data, ...nextImagesSnapshot.map((img) => ({ ...img, is_cover: false }))]
          : [...nextImagesSnapshot, data.data];
        setImages(nextImagesSnapshot);
        syncPropertyImagesInList(form.id, nextImagesSnapshot);
      }

      resetUploadQueue();
      onNotify?.({
        type: "success",
        title: uploadedCount === 1 ? "Fotografía subida" : `${uploadedCount} fotografías subidas`,
        message: "Las imágenes ya están disponibles en la galería.",
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error subiendo fotografía",
        message: err.message || "Verificá formato y peso máximo (5 MB).",
      });
      if (uploadedCount > 0) {
        for (const { previewUrl } of imageFiles.slice(0, uploadedCount)) {
          URL.revokeObjectURL(previewUrl);
          previewUrlsRef.current.delete(previewUrl);
        }
        setImageFiles(files => files.slice(uploadedCount));
        setImageIsCover(false);
      }
    } finally {
      setUploadingImage(false);
      setUploadProgress("");
    }
  };

  const saveImageAlt = async (event, imageId) => {
    event.preventDefault();
    const editor = event.currentTarget;
    const alt = editor.elements.alt_text.value.trim();
    const button = editor.querySelector("button");
    button.disabled = true;
    try {
      const response = await fetch(`/api/admin/proxy/admin/properties/${form.id}/images/${imageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt_text: alt }),
      });
      if (response.status === 401) return onAuthExpired?.();
      if (!response.ok) throw new Error("Revisá la descripción e intentá nuevamente.");
      const update = photo => photo.id === imageId ? { ...photo, alt_text: alt } : photo;
      setImages(current => current.map(update));
      setItems(current => current.map(item => item.id === form.id
        ? { ...item, images: item.images?.map(update) } : item));
      onNotify?.({ type: "success", title: "Texto alternativo guardado" });
    } catch (error) {
      onNotify?.({ type: "error", title: "Error al guardar el texto", message: error.message });
    } finally {
      button.disabled = false;
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!form.id) return;
    const propertyId = form.id;
    const previousImages = images;
    const previousItems = items;
    const optimisticImages = images.filter((img) => img.id !== imageId);

    setImages(optimisticImages);
    syncPropertyImagesInList(propertyId, optimisticImages);

    try {
      const res = await fetch(
        `/api/admin/proxy/admin/properties/${propertyId}/images/${imageId}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        setImages(previousImages);
        setItems(previousItems);
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar la fotografía");
      }
      onNotify?.({
        type: "success",
        title: "Fotografía eliminada",
        message: "Se quitó la imagen de la galería.",
      });
    } catch (err) {
      setImages(previousImages);
      setItems(previousItems);
      onNotify?.({
        type: "error",
        title: "Error eliminando fotografía",
        message: err.message || "Se restauró la imagen en la galería.",
      });
    }
  };

  const persistImageOrderQueued = (propertyId, reorderedIds, coverId, prevImages, prevItems, okMsg) => {
    const seq = imageReorderSeqRef.current + 1;
    imageReorderSeqRef.current = seq;

    imageReorderQueueRef.current = imageReorderQueueRef.current.then(async () => {
      try {
        const res = await fetch(`/api/admin/proxy/admin/properties/${propertyId}/images/reorder`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_ids: reorderedIds,
            cover_image_id: coverId,
          }),
        });
        if (res.status === 401) {
          setImages(prevImages);
          setItems(prevItems);
          onAuthExpired?.();
          return;
        }
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "No se pudo actualizar el orden");
        }
        if (seq === imageReorderSeqRef.current && Array.isArray(data?.data)) {
          setImages(data.data);
          syncPropertyImagesInList(propertyId, data.data);
        }
        if (okMsg) {
          onNotify?.(okMsg);
        }
      } catch (err) {
        if (seq === imageReorderSeqRef.current) {
          setImages(prevImages);
          setItems(prevItems);
        }
        onNotify?.({
          type: "error",
          title: "Error guardando galería",
          message: err.message || "Se restauró el orden anterior.",
        });
      }
    });
  };

  const handleSetCoverImage = (imageId) => {
    if (!form.id) return;
    const target = images.find((img) => img.id === imageId);
    if (!target || target.is_cover) return;

    const previousImages = images;
    const previousItems = items;
    const rest = images
      .filter((img) => img.id !== imageId)
      .map((img) => ({ ...img, is_cover: false }));
    const optimisticImages = [{ ...target, is_cover: true }, ...rest].map((img, idx) => ({
      ...img,
      sort_order: idx,
    }));

    setImages(optimisticImages);
    syncPropertyImagesInList(form.id, optimisticImages);

    persistImageOrderQueued(
      form.id,
      optimisticImages.map((img) => img.id),
      imageId,
      previousImages,
      previousItems,
      {
        type: "success",
        title: "Portada actualizada",
        message: "La imagen seleccionada ahora es la portada del inmueble.",
      }
    );
  };

  const handleMoveImage = (index, delta) => {
    const targetIndex = index + delta;
    if (!form.id || targetIndex < 0 || targetIndex >= images.length) {
      return;
    }
    if (images[0]?.is_cover && (index === 0 || targetIndex === 0)) {
      return;
    }

    const previousImages = images;
    const previousItems = items;
    const nextOrder = [...images];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    const optimisticImages = nextOrder.map((img, idx) => ({
      ...img,
      sort_order: idx,
    }));
    const currentCoverId = optimisticImages.find((img) => img.is_cover)?.id ?? null;

    setImages(optimisticImages);
    syncPropertyImagesInList(form.id, optimisticImages);

    persistImageOrderQueued(
      form.id,
      optimisticImages.map((img) => img.id),
      currentCoverId,
      previousImages,
      previousItems,
      null
    );
  };

  const handleAddPendingOwner = () => {
    if (!linkClientId) return;
    const selected = clients.find((c) => String(c.id) === String(linkClientId));
    if (!selected) return;

    const exists = pendingOwners.some(
      (o) => Number(o.client_id) === Number(selected.id) && o.role === linkRole
    );
    if (exists) {
      onNotify?.({
        type: "info",
        title: "Ya agregado",
        message: `${selected.full_name} ya esta en la lista con ese rol.`,
      });
      return;
    }

    setPendingOwners((prev) => [
      ...prev,
      {
        client_id: selected.id,
        full_name: selected.full_name,
        phone: selected.phone,
        role: linkRole,
        ownership_pct: toOptFloat(linkPct),
      },
    ]);
    setLinkClientId("");
  };

  const handleRemovePendingOwner = (clientId, role) => {
    setPendingOwners((prev) =>
      prev.filter((o) => !(Number(o.client_id) === Number(clientId) && o.role === role))
    );
  };

  const handleAttachClient = async (e) => {
    e.preventDefault();
    if (!form.id || !linkClientId) return;
    setLinkingClient(true);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${form.id}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: Number(linkClientId),
          role: linkRole,
          ownership_pct: toOptFloat(linkPct),
          is_primary: linkedClients.length === 0,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo vincular el propietario");
      }
      setLinkedClients(Array.isArray(data?.data) ? data.data : []);
      setLinkClientId("");
      onNotify?.({
        type: "success",
        title: "Vínculo guardado",
        message: "Se asoció la persona al inmueble.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error vinculando propietario",
        message: err.message || "Intentá nuevamente.",
      });
    } finally {
      setLinkingClient(false);
    }
  };

  const handleDetachClient = async (clientId, role) => {
    if (!form.id) return;
    const key = `${clientId}-${role}`;
    const previousLinked = linkedClients;
    setLinkedClients((prev) =>
      prev.filter((c) => !(c.client_id === clientId && c.role === role))
    );
    setDetachingKey(key);
    try {
      const qs = role ? `?role=${encodeURIComponent(role)}` : "";
      const res = await fetch(
        `/api/admin/proxy/admin/properties/${form.id}/clients/${clientId}${qs}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        setLinkedClients(previousLinked);
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo desvincular");
      }
      onNotify?.({
        type: "success",
        title: "Vínculo removido",
        message: "La persona fue desvinculada de este inmueble.",
      });
      loadData();
    } catch (err) {
      setLinkedClients(previousLinked);
      onNotify?.({
        type: "error",
        title: "Error desvinculando",
        message: err.message || "Intentá nuevamente.",
      });
    } finally {
      setDetachingKey(null);
    }
  };

  const handleQuickCreateOwner = async () => {
    const fullName = quickOwner.full_name.trim();
    const phone = quickOwner.phone.trim();

    if (!fullName || !phone) {
      onNotify?.({
        type: "error",
        title: "Datos incompletos",
        message: "Completá al menos el nombre completo y el teléfono del propietario.",
      });
      return;
    }

    setCreatingOwner(true);
    try {
      const createRes = await fetch("/api/admin/proxy/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          dni_cuit: quickOwner.dni_cuit.trim(),
          phone,
          whatsapp: quickOwner.whatsapp.trim(),
          email: quickOwner.email.trim(),
          address: "",
          client_type: quickOwner.role === "inquilino" ? "inquilino" : "propietario",
          notes: "",
        }),
      });

      if (createRes.status === 401) {
        onAuthExpired?.();
        return;
      }

      const createdPayload = await createRes.json().catch(() => null);
      if (!createRes.ok || !createdPayload?.data) {
        throw new Error(createdPayload?.error || "No se pudo registrar el propietario");
      }

      const createdClient = createdPayload.data;
      setClients((prev) => [createdClient, ...prev]);
      onClientsChanged?.();

      if (form.id) {
        const linkRes = await fetch(`/api/admin/proxy/admin/properties/${form.id}/clients`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client_id: createdClient.id,
            role: quickOwner.role,
            ownership_pct: toOptFloat(quickOwner.ownership_pct),
            is_primary: linkedClients.length === 0,
          }),
        });

        if (linkRes.status === 401) {
          onAuthExpired?.();
          return;
        }

        const linkData = await linkRes.json().catch(() => null);
        if (!linkRes.ok) {
          throw new Error(
            linkData?.error || "El propietario se creó, pero falló la vinculación al inmueble"
          );
        }

        setLinkedClients(Array.isArray(linkData?.data) ? linkData.data : []);
        onNotify?.({
          type: "success",
          title: "Propietario creado y vinculado",
          message: `${createdClient.full_name} ya figura asociado a esta ficha.`,
        });
        loadData({ silent: true });
      } else {
        setPendingOwners((prev) => [
          ...prev,
          {
            client_id: createdClient.id,
            full_name: createdClient.full_name,
            phone: createdClient.phone,
            role: quickOwner.role,
            ownership_pct: toOptFloat(quickOwner.ownership_pct),
          },
        ]);
        onNotify?.({
          type: "success",
          title: "Propietario creado",
          message: `${createdClient.full_name} se asociará automáticamente al guardar el inmueble.`,
        });
      }

      setQuickOwner(emptyQuickOwner());
      setShowQuickOwner(false);
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo crear el propietario",
        message: err.message || "Verificá los datos e intentá nuevamente.",
      });
    } finally {
      setCreatingOwner(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  const renderQuickOwnerPanel = () => (
    <form
      data-no-wizard-enter="true"
      onSubmit={(e) => {
        e.preventDefault();
        handleQuickCreateOwner();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setShowQuickOwner(false);
        }
      }}
      className="p-4 border border-[#A80038]/35 bg-[#FCE7EE]/35 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D5D0C5]">
        <span className="text-xs font-semibold text-[#121312] inline-flex items-center gap-1.5">
          <PiUserPlusLight className="w-4 h-4 text-[#A80038]" />
          <span>Nuevo propietario / contacto asociado</span>
        </span>
        <button
          type="button"
          onClick={() => setShowQuickOwner(false)}
          className="text-xs text-[#5A5852] hover:text-[#121312] inline-flex items-center gap-1 cursor-pointer"
        >
          <PiXLight className="w-3.5 h-3.5" />
          <span>Cerrar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label htmlFor="qo-name" className={labelClass}>
            Nombre y apellido *
          </label>
          <input
            id="qo-name"
            type="text"
            autoFocus
            value={quickOwner.full_name}
            onChange={(e) => setQuickOwner({ ...quickOwner, full_name: e.target.value })}
            placeholder="María González"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-phone" className={labelClass}>
            Teléfono *
          </label>
          <input
            id="qo-phone"
            type="text"
            value={quickOwner.phone}
            onChange={(e) => setQuickOwner({ ...quickOwner, phone: e.target.value })}
            placeholder="3794 55-1234"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-dni" className={labelClass}>
            DNI / CUIT
          </label>
          <input
            id="qo-dni"
            type="text"
            value={quickOwner.dni_cuit}
            onChange={(e) => setQuickOwner({ ...quickOwner, dni_cuit: e.target.value })}
            placeholder="27-30123456-8"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-wa" className={labelClass}>
            WhatsApp
          </label>
          <input
            id="qo-wa"
            type="text"
            value={quickOwner.whatsapp}
            onChange={(e) => setQuickOwner({ ...quickOwner, whatsapp: e.target.value })}
            placeholder="5493794551234"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-email" className={labelClass}>
            Email
          </label>
          <input
            id="qo-email"
            type="email"
            value={quickOwner.email}
            onChange={(e) => setQuickOwner({ ...quickOwner, email: e.target.value })}
            placeholder="maria@ejemplo.com"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-role" className={labelClass}>
            Rol en el inmueble
          </label>
          <select
            id="qo-role"
            value={quickOwner.role}
            onChange={(e) => setQuickOwner({ ...quickOwner, role: e.target.value })}
            className={inputClass}
          >
            {CLIENT_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="qo-pct" className={labelClass}>
            Porcentaje (%)
          </label>
          <input
            id="qo-pct"
            type="number"
            min="1"
            max="100"
            step="any"
            value={quickOwner.ownership_pct}
            onChange={(e) => setQuickOwner({ ...quickOwner, ownership_pct: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={() => setShowQuickOwner(false)}
          className="h-9 px-3 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={creatingOwner}
          className="h-9 px-4 bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
        >
          <PiCheckLight className="w-4 h-4" />
          <span>
            {creatingOwner
              ? "Guardando..."
              : form.id
              ? "Crear y vincular"
              : "Crear y asociar"}
          </span>
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      {mode === "list" ? (
        <>
          {!loading && items.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#D5D0C5] border border-[#D5D0C5]">
              <button
                type="button"
                onClick={clearAllFilters}
                className={`p-4 text-left transition-colors cursor-pointer ${
                  !hasActiveFilters ? "bg-white" : "bg-[#F4F1EA]/70 hover:bg-white"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5A5852]">
                  Total en cartera
                </span>
                <span className="mt-1 block text-2xl font-sans font-medium text-[#121312] tabular-nums">
                  {stats.total}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickScope("all");
                  setStatusFilter((prev) => (prev === "publicada" ? "todas" : "publicada"));
                }}
                className={`p-4 text-left transition-colors cursor-pointer ${
                  statusFilter === "publicada" && quickScope === "all"
                    ? "bg-[#FCE7EE]/60 border-b-2 border-b-[#A80038]"
                    : "bg-white hover:bg-[#F4F1EA]/70"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5A5852]">
                  Publicadas
                </span>
                <span className="mt-1 block text-2xl font-sans font-medium text-[#A80038] tabular-nums">
                  {stats.published}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("todas");
                  setQuickScope((prev) => (prev === "featured" ? "all" : "featured"));
                }}
                className={`p-4 text-left transition-colors cursor-pointer ${
                  quickScope === "featured"
                    ? "bg-[#FBF3DB]/70 border-b-2 border-b-[#A37C32]"
                    : "bg-white hover:bg-[#F4F1EA]/70"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5A5852]">
                  Destacadas
                </span>
                <span className="mt-1 block text-2xl font-sans font-medium text-[#825F1E] tabular-nums">
                  {stats.featured}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("todas");
                  setQuickScope((prev) => (prev === "attention" ? "all" : "attention"));
                }}
                className={`p-4 text-left transition-colors cursor-pointer ${
                  quickScope === "attention"
                    ? "bg-[#FCE7EE]/60 border-b-2 border-b-[#A80038]"
                    : "bg-white hover:bg-[#F4F1EA]/70"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5A5852]">
                  Fichas incompletas
                </span>
                <span className="mt-1 flex items-center gap-2 text-2xl font-sans font-medium text-[#121312] tabular-nums">
                  <span>{stats.attention}</span>
                  {stats.attention > 0 && (
                    <span className="text-[10px] font-sans font-semibold uppercase tracking-wider text-[#A80038]">
                      Revisar
                    </span>
                  )}
                </span>
              </button>
            </div>
          )}

          <div className="flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 pb-5 border-b border-[#D5D0C5]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 flex-1">
              <div className="relative lg:col-span-4">
                <PiMagnifyingGlassLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && search) {
                      e.preventDefault();
                      setSearch("");
                    }
                  }}
                  aria-label="Buscar código, título, calle o propietario"
                  placeholder="Buscar código, título, calle o propietario"
                  className="w-full h-10 pl-9 pr-9 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#5A5852] hover:text-[#121312] cursor-pointer"
                  >
                    <PiXLight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
                className="lg:col-span-2 h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="todas">Todos los estados</option>
                {PROPERTY_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>

              <select
                value={operationFilter}
                onChange={(e) => setOperationFilter(e.target.value)}
                aria-label="Filtrar por operación"
                className="lg:col-span-2 h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="todas">Todas las op.</option>
                <option value="venta">Solo Venta</option>
                <option value="alquiler">Solo Alquiler</option>
                <option value="ambos">Venta y Alquiler</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filtrar por tipología"
                className="lg:col-span-2 h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="todas">Todas las tip.</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Ordenar inmuebles"
                className="lg:col-span-2 h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="recientes">Más recientes</option>
                <option value="codigo">Código A-Z</option>
                <option value="precio_desc">Mayor valor</option>
                <option value="precio_asc">Menor valor</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="h-10 px-3 rounded-none border border-[#D5D0C5] bg-[#ECE8DF] hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer"
                >
                  Limpiar
                </button>
              )}

              <button
                type="button"
                disabled={refreshing}
                onClick={handleManualRefresh}
                className="h-10 px-3.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] active:scale-[0.98] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-all"
                title="Actualizar cartera"
              >
                <PiArrowsClockwiseLight
                  className={`w-4 h-4 ${refreshing ? "animate-spin text-[#A80038]" : ""}`}
                />
                <span>{refreshing ? "Actualizando..." : "Actualizar"}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] active:scale-[0.98] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <PiPlusLight className="w-4 h-4" />
                <span>Nuevo inmueble</span>
              </button>
            </div>
          </div>

          <p role="status" className="text-sm text-[#5A5852] tabular-nums">
            {loading ? "Cargando inmuebles..." : `${filteredItems.length} de ${items.length} inmuebles`}
          </p>
          {loading ? (
            <div role="status" aria-label="Cargando propiedades" className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="p-4 flex items-center gap-4 animate-pulse">
                  <div className="w-24 h-16 bg-[#ECE8DF] shrink-0" />
                  <div className="flex-1 min-w-0 space-y-2 [&>div]:max-w-full">
                    <div className="h-3 w-40 bg-[#ECE8DF]" />
                    <div className="h-4 w-72 bg-[#ECE8DF]" />
                    <div className="h-3 w-52 bg-[#ECE8DF]" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError && items.length === 0 ? (
            <div className="p-8 border border-[#A80038]/40 bg-[#FCE7EE]/50 text-center space-y-3">
              <p className="text-sm font-medium text-[#7F002A]">{loadError}</p>
              <button
                type="button"
                onClick={handleRetryLoad}
                className="h-9 px-4 bg-[#A80038] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-10 border border-[#D5D0C5] bg-white text-center space-y-3">
              <PiBuildingsLight className="w-8 h-8 mx-auto text-[#5A5852]" />
              <div className="space-y-1">
                <p className="text-base font-sans font-medium text-[#121312]">
                  {items.length === 0
                    ? "Todavía no cargaste inmuebles"
                    : "No hay inmuebles que coincidan con el filtro"}
                </p>
                <p className="text-xs text-[#5A5852]">
                  {items.length === 0
                    ? "Creá la primera ficha paso a paso para publicarla en el catálogo."
                    : "Probá limpiando los filtros activos o ajustando tu búsqueda."}
                </p>
              </div>
              <div className="pt-1 flex justify-center gap-2">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="h-9 px-4 border border-[#121312] bg-white hover:bg-[#121312] hover:text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    Limpiar filtros
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="h-9 px-4 bg-[#A80038] hover:bg-[#7F002A] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PiPlusLight className="w-4 h-4" />
                    <span>Crear inmueble</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {filteredItems.map((prop) => {
                const coverUrl =
                  prop.images?.find((img) => img.is_cover)?.url || prop.images?.[0]?.url || "";
                const saleTxt = prop.for_sale
                  ? formatMoney(prop.sale_price, prop.sale_currency || "USD") || "Venta"
                  : null;
                const rentTxt = prop.for_rent
                  ? `${formatMoney(prop.rent_price, prop.rent_currency || "ARS") || "Alquiler"}/mes`
                  : null;
                const priceDisplay = [saleTxt, rentTxt].filter(Boolean).join(" · ") || "Consultar";
                const statusInfo = STATUS_META[prop.status] || {
                  label: prop.status,
                  badgeClass: "bg-[#ECE8DF] border-[#D5D0C5] text-[#121312]",
                };
                const warnings = getPropertyWarnings(prop);
                const isEditingStatus = editingStatusId === prop.id;
                const isOpening = openingId === prop.id;

                return (
                  <div
                    key={prop.id}
                    style={{ contentVisibility: "auto", containIntrinsicSize: "96px" }}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F4F1EA]/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 h-16 bg-[#ECE8DF] border border-[#D5D0C5] shrink-0 overflow-hidden flex items-center justify-center">
                        {coverUrl ? (
                          <Image
                            unoptimized
                            width={96}
                            height={64}
                            src={coverUrl}
                            alt={prop.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <PiBuildingsLight className="w-5 h-5 text-[#5A5852]" />
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5852] tabular-nums">
                          <span className="font-semibold text-[#121312]">{prop.code}</span>
                          <span
                            className={`px-2 py-0.5 border text-[11px] font-semibold uppercase tracking-wider ${statusInfo.badgeClass}`}
                          >
                            {statusInfo.label}
                          </span>
                          <span>{PROPERTY_TYPES.find((type) => type.value === prop.property_type)?.label || prop.property_type}</span>
                          {prop.featured && (
                            <span className="inline-flex items-center gap-1 text-[#A37C32] font-medium">
                              <PiStarFill className="w-3 h-3" />
                              Destacada
                            </span>
                          )}
                          {prop.primary_owner && (
                            <>
                              <span>·</span>
                              <span>Prop: {prop.primary_owner.full_name}</span>
                            </>
                          )}
                        </div>

                        <h3 className="text-xl font-sans font-medium text-[#121312] line-clamp-2 break-words">
                          {prop.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A5852] tabular-nums">
                          <span>
                            {prop.neighborhood || prop.address || "Sin ubicación"} ·{" "}
                            <strong className="text-[#121312]">{priceDisplay}</strong>
                          </span>
                          {warnings.missingPhotos && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#FBF3DB] border border-[#A37C32]/35 text-[10px] font-medium text-[#825F1E]">
                              <PiWarningLight className="w-3 h-3" />
                              Sin fotos
                            </span>
                          )}
                          {warnings.missingOwner && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#ECE8DF] border border-[#D5D0C5] text-[10px] font-medium text-[#5A5852]">
                              Sin propietario
                            </span>
                          )}
                          {warnings.missingCoords && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#ECE8DF] border border-[#D5D0C5] text-[10px] font-medium text-[#5A5852]">
                              Sin pin en mapa
                            </span>
                          )}
                          {Array.isArray(prop.cic_sync) && prop.cic_sync.map((row) => (
                            <span
                              key={row.operation}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[10px] font-medium ${
                                row.sync_status === "error" || row.sync_status === "conflict"
                                  ? "bg-[#FCE7EE] border-[#A80038]/40 text-[#7F002A]"
                                  : row.cic_status === "publicada"
                                    ? "bg-[#121312] border-[#121312] text-white"
                                    : "bg-[#ECE8DF] border-[#D5D0C5] text-[#5A5852]"
                              }`}
                            >
                              CIC {row.operation === "venta" ? "Venta" : "Alquiler"}: {
                                row.sync_status === "conflict"
                                  ? "Conflicto"
                                  : row.sync_status === "error"
                                    ? "Error"
                                    : row.cic_status || "Sin enviar"
                              }
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
                      <button
                        type="button"
                        onClick={() => setCicModalProp(prop)}
                        title="Gestionar publicación manual en Portal CIC"
                        className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs font-medium text-[#5A5852] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <PiPlugLight className="w-3.5 h-3.5" />
                        <span>CIC</span>
                      </button>

                      {prop.status === "publicada" && prop.slug && (
                        <Link
                          href={`/${prop.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir ficha pública en nueva pestaña"
                          className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#5A5852] hover:text-[#121312] inline-flex items-center gap-1 transition-colors"
                        >
                          <PiArrowSquareOutLight className="w-3.5 h-3.5" />
                          <span>Ver ficha</span>
                        </Link>
                      )}

                      {isEditingStatus ? (
                        <div className="flex flex-wrap items-center gap-1.5 bg-[#F4F1EA] border border-[#D5D0C5] p-1 w-full sm:w-auto">
                          <select
                            autoFocus
                            value={draftStatus}
                            onChange={(e) => setDraftStatus(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleConfirmStatus(prop);
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                handleCancelStatusEdit();
                              }
                            }}
                            aria-label={`Nuevo estado para ${prop.title}`}
                            className="h-8 px-2.5 flex-1 sm:flex-initial rounded-none border border-[#D5D0C5] bg-white text-xs font-medium text-[#121312] focus:outline-none focus:border-[#A80038]"
                          >
                            {PROPERTY_STATUSES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={draftStatus === prop.status}
                            onClick={() => handleConfirmStatus(prop)}
                            className="h-8 px-3 bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-45 text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PiCheckLight className="w-3.5 h-3.5" />
                            <span>Aplicar</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelStatusEdit}
                            aria-label="Cancelar cambio de estado"
                            className="h-8 w-8 border border-[#D5D0C5] bg-white hover:border-[#121312] text-[#5A5852] inline-flex items-center justify-center cursor-pointer"
                          >
                            <PiXLight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenStatusEdit(prop)}
                          className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PiArrowsLeftRightLight className="w-3.5 h-3.5 text-[#5A5852]" />
                          <span>Cambiar estado</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isOpening}
                        onClick={() => handleOpenEdit(prop.id)}
                        className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-60 text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PiPencilSimpleLight className="w-3.5 h-3.5" />
                        <span>{isOpening ? "Abriendo..." : "Editar"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingStatusId(null);
                          setPendingConfirm({ type: "delete-property", prop });
                        }}
                        className="h-9 w-9 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs text-[#5A5852] inline-flex items-center justify-center cursor-pointer transition-colors"
                        aria-label={`Eliminar ${prop.title}`}
                        title="Eliminar inmueble"
                      >
                        <PiTrashLight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6" onKeyDown={handleWizardKeyDown}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038] tabular-nums">
                  {form.id ? `Editando ${form.code || "inmueble"}` : "Alta paso a paso"} · Paso{" "}
                  {wizardStep} de {WIZARD_STEPS.length}
                </p>
                <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight text-[#121312]">
                  {WIZARD_STEPS[wizardStep - 1]?.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#5A5852]">
                  {WIZARD_STEPS[wizardStep - 1]?.description}
                </p>
              </div>

              {form.id && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistProperty({ returnToList: true })}
                  className="h-9 px-4 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                >
                  <PiCheckLight className="w-4 h-4" />
                  <span>{saving ? "Guardando..." : "Guardar y finalizar"}</span>
                </button>
              )}
            </div>

            <div aria-hidden="true" className="h-1 bg-[#D5D0C5]">
              <div className="h-full origin-left bg-[#A80038] motion-safe:transition-transform motion-safe:duration-300"
                style={{ transform: `scaleX(${wizardStep / WIZARD_STEPS.length})` }} />
            </div>
            <ol
              aria-label="Pasos del asistente de inmueble"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[#D5D0C5] border border-[#D5D0C5]"
            >
              {WIZARD_STEPS.map((step) => {
                const Icon = step.icon;
                const isActive = step.id === wizardStep;
                const isDone = form.id ? step.id !== wizardStep : step.id < wizardStep;
                return (
                  <li key={step.id} className="bg-white">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleGoToStep(step.id)}
                      aria-current={isActive ? "step" : undefined}
                      className={`w-full h-full px-3 py-3 text-left flex flex-col justify-between gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                        isActive
                          ? "bg-[#121312] text-white border-b-2 border-[#A80038]"
                          : isDone
                          ? "bg-[#F4F1EA] hover:bg-[#ECE8DF] text-[#121312]"
                          : "bg-white hover:bg-[#F4F1EA] text-[#5A5852]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider tabular-nums">
                        <span className={isActive ? "text-[#DFC182]" : "text-[#5A5852]"}>
                          0{step.id}
                        </span>
                        {isDone && !isActive ? (
                          <PiCheckLight className="w-3.5 h-3.5 text-[#A80038]" />
                        ) : (
                          <Icon
                            className={`w-3.5 h-3.5 ${
                              isActive ? "text-[#DFC182]" : "text-[#5A5852]"
                            }`}
                          />
                        )}
                      </div>
                      <span className="text-xs font-medium truncate">{step.shortLabel}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {wizardStep === 1 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="prop-code" className={labelClass}>
                    Código *
                  </label>
                  <input
                    id="prop-code"
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="CC-08"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="prop-title" className={labelClass}>
                    Título *
                  </label>
                  <input
                    id="prop-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Depto 2 Dormitorios · B° Libertad"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="prop-slug" className={labelClass}>
                    Slug URL (opcional)
                  </label>
                  <input
                    id="prop-slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="auto desde título"
                    className={inputClass}
                  />
                  <span className="mt-1 block text-[10px] text-[#5A5852] truncate">
                    URL: /{previewSlugText(form.slug, form.title, form.code)}
                  </span>
                </div>

                <div>
                  <label htmlFor="prop-type" className={labelClass}>
                    Tipología *
                  </label>
                  <select
                    id="prop-type"
                    value={form.property_type}
                    onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                    className={inputClass}
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prop-status" className={labelClass}>
                    Estado *
                  </label>
                  <select
                    id="prop-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className={inputClass}
                  >
                    {PROPERTY_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#121312] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="w-4 h-4 accent-[#A80038]"
                    />
                    <span>Destacar en portada</span>
                  </label>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#121312] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.has_outdoor}
                      onChange={(e) => setForm({ ...form, has_outdoor: e.target.checked })}
                      className="w-4 h-4 accent-[#A80038]"
                    />
                    <span>Tiene balcón o patio</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D5D0C5] grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 border border-[#D5D0C5] bg-[#F4F1EA]/60 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#121312] cursor-pointer">
                    <input
                      id="prop-for-sale"
                      type="checkbox"
                      checked={form.for_sale}
                      onChange={(e) => setForm({ ...form, for_sale: e.target.checked })}
                      className="w-4 h-4 accent-[#A80038]"
                    />
                    <span>Disponible para Venta</span>
                  </label>

                  {form.for_sale && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label htmlFor="prop-sale-price" className={labelClass}>
                          Precio venta
                        </label>
                        <input
                          id="prop-sale-price"
                          type="number"
                          min="0"
                          step="any"
                          value={form.sale_price}
                          onChange={(e) => setForm({ ...form, sale_price: e.target.value })}
                          placeholder="119000"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-sale-curr" className={labelClass}>
                          Moneda
                        </label>
                        <select
                          id="prop-sale-curr"
                          value={form.sale_currency}
                          onChange={(e) => setForm({ ...form, sale_currency: e.target.value })}
                          className={inputClass}
                        >
                          <option value="USD">USD</option>
                          <option value="ARS">ARS</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 border border-[#D5D0C5] bg-[#F4F1EA]/60 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#121312] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.for_rent}
                      onChange={(e) => setForm({ ...form, for_rent: e.target.checked })}
                      className="w-4 h-4 accent-[#A80038]"
                    />
                    <span>Disponible para Alquiler</span>
                  </label>

                  {form.for_rent && (
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label htmlFor="prop-rent-price" className={labelClass}>
                          Alquiler
                        </label>
                        <input
                          id="prop-rent-price"
                          type="number"
                          min="0"
                          step="any"
                          value={form.rent_price}
                          onChange={(e) => setForm({ ...form, rent_price: e.target.value })}
                          placeholder="650000"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="prop-rent-curr" className={labelClass}>
                          Moneda
                        </label>
                        <select
                          id="prop-rent-curr"
                          value={form.rent_currency}
                          onChange={(e) => setForm({ ...form, rent_currency: e.target.value })}
                          className={inputClass}
                        >
                          <option value="ARS">ARS</option>
                          <option value="USD">USD</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="prop-expenses" className={labelClass}>
                          Expensas
                        </label>
                        <input
                          id="prop-expenses"
                          type="number"
                          min="0"
                          step="any"
                          value={form.expenses_amount}
                          onChange={(e) => setForm({ ...form, expenses_amount: e.target.value })}
                          placeholder="45000"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {!form.for_sale && !form.for_rent && (
                <div className="p-3 border border-[#A80038]/40 bg-[#FCE7EE] text-xs font-medium text-[#7F002A] flex items-center gap-2">
                  <PiWarningLight className="w-4 h-4 shrink-0 text-[#A80038]" />
                  <span>Activá al menos una operación (Venta o Alquiler) para poder guardar la ficha.</span>
                </div>
              )}
            </div>
          )}

          {wizardStep === 2 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AdminLocationPicker
                  lat={form.lat}
                  lng={form.lng}
                  onNotify={onNotify}
                  onCoordsChange={(nextLat, nextLng) =>
                    setForm((prev) => ({
                      ...prev,
                      lat: String(nextLat),
                      lng: String(nextLng),
                    }))
                  }
                  onLocationResolved={(loc) =>
                    setForm((prev) => ({
                      ...prev,
                      address: loc.address || prev.address,
                      street_label: loc.street_label || prev.street_label,
                      neighborhood: loc.neighborhood || prev.neighborhood,
                      zone_group: prev.zone_group || loc.neighborhood || prev.zone_group,
                      city: loc.city || prev.city,
                      lat: loc.lat != null ? String(loc.lat) : prev.lat,
                      lng: loc.lng != null ? String(loc.lng) : prev.lng,
                    }))
                  }
                />

                <div className="sm:col-span-2">
                  <label htmlFor="prop-address" className={labelClass}>
                    Dirección completa
                  </label>
                  <input
                    id="prop-address"
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Belgrano 2000, Piso 2, B° Libertad, Corrientes"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="prop-neighborhood" className={labelClass}>
                    Barrio
                  </label>
                  <input
                    id="prop-neighborhood"
                    type="text"
                    list="cc-neighborhoods-list"
                    value={form.neighborhood}
                    onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                    placeholder="B° Libertad"
                    className={inputClass}
                  />
                  <datalist id="cc-neighborhoods-list">
                    <option value="B° Libertad" />
                    <option value="B° La Cruz" />
                    <option value="B° San Martín" />
                    <option value="B° Centro" />
                    <option value="B° Cambá Cuá" />
                    <option value="Av. 3 de Abril" />
                  </datalist>
                </div>

                <div>
                  <label htmlFor="prop-zone" className={labelClass}>
                    Grupo de zona
                  </label>
                  <input
                    id="prop-zone"
                    type="text"
                    list="cc-zones-list"
                    value={form.zone_group}
                    onChange={(e) => setForm({ ...form, zone_group: e.target.value })}
                    placeholder="B° Libertad / La Cruz"
                    className={inputClass}
                  />
                  <datalist id="cc-zones-list">
                    <option value="B° Libertad / La Cruz" />
                    <option value="B° San Martín / 3 de Abril" />
                  </datalist>
                </div>

                <div>
                  <label htmlFor="prop-city" className={labelClass}>
                    Ciudad
                  </label>
                  <input
                    id="prop-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="prop-street-label" className={labelClass}>
                    Etiqueta en mapa
                  </label>
                  <input
                    id="prop-street-label"
                    type="text"
                    value={form.street_label}
                    onChange={(e) => setForm({ ...form, street_label: e.target.value })}
                    placeholder="Belgrano 2000 y Uruguay"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="prop-lat" className={labelClass}>
                    Latitud
                  </label>
                  <input
                    id="prop-lat"
                    type="number"
                    step="any"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
                    placeholder="-27.47322"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="prop-lng" className={labelClass}>
                    Longitud
                  </label>
                  <input
                    id="prop-lng"
                    type="number"
                    step="any"
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                    placeholder="-58.82580"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <div>
                  <label htmlFor="prop-rooms" className={labelClass}>
                    Ambientes
                  </label>
                  <input
                    id="prop-rooms"
                    type="number"
                    min="0"
                    value={form.rooms}
                    onChange={(e) => setForm({ ...form, rooms: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-bedrooms" className={labelClass}>
                    Dormitorios
                  </label>
                  <input
                    id="prop-bedrooms"
                    type="number"
                    min="0"
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-bathrooms" className={labelClass}>
                    Baños
                  </label>
                  <input
                    id="prop-bathrooms"
                    type="number"
                    min="0"
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-garages" className={labelClass}>
                    Cocheras
                  </label>
                  <input
                    id="prop-garages"
                    type="number"
                    min="0"
                    value={form.garages}
                    onChange={(e) => setForm({ ...form, garages: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-cov" className={labelClass}>
                    m² cub.
                  </label>
                  <input
                    id="prop-cov"
                    type="number"
                    min="0"
                    step="any"
                    value={form.covered_m2}
                    onChange={(e) => setForm({ ...form, covered_m2: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-tot" className={labelClass}>
                    m² tot.
                  </label>
                  <input
                    id="prop-tot"
                    type="number"
                    min="0"
                    step="any"
                    value={form.total_m2}
                    onChange={(e) => setForm({ ...form, total_m2: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-age" className={labelClass}>
                    Antigüedad
                  </label>
                  <input
                    id="prop-age"
                    type="number"
                    min="0"
                    value={form.age_years}
                    onChange={(e) => setForm({ ...form, age_years: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="prop-cond" className={labelClass}>
                    Estado gral.
                  </label>
                  <input
                    id="prop-cond"
                    type="text"
                    value={form.condition_label}
                    onChange={(e) => setForm({ ...form, condition_label: e.target.value })}
                    placeholder="Muy Bueno"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#D5D0C5] grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="prop-legal" className={labelClass}>
                    Situación documental
                  </label>
                  <input
                    id="prop-legal"
                    type="text"
                    value={form.legal_status}
                    onChange={(e) => setForm({ ...form, legal_status: e.target.value })}
                    placeholder="Documentación lista para escriturar"
                    className={inputClass}
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="prop-summary" className={labelClass}>
                    Resumen comercial (público)
                  </label>
                  <textarea
                    id="prop-summary"
                    rows={5}
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                    className="w-full p-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-amenities" className={labelClass}>
                    Equipamiento y terminaciones (una por línea o coma)
                  </label>
                  <textarea
                    id="prop-amenities"
                    rows={3}
                    value={form.amenitiesText}
                    onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                    className="w-full p-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                </div>

                <div>
                  <label htmlFor="prop-nearby" className={labelClass}>
                    Entorno y conectividad (una referencia por línea)
                  </label>
                  <textarea
                    id="prop-nearby"
                    rows={3}
                    value={form.nearbyText}
                    onChange={(e) => setForm({ ...form, nearbyText: e.target.value })}
                    placeholder="A 2 cuadras de Av. 3 de Abril&#10;Acceso inmediato a transporte y comercios"
                    className="w-full p-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="prop-internal" className={labelClass}>
                    Notas internas (solo staff, nunca público)
                  </label>
                  <textarea
                    id="prop-internal"
                    rows={3}
                    value={form.internal_notes}
                    onChange={(e) => setForm({ ...form, internal_notes: e.target.value })}
                    placeholder="Llaves en oficina, comisión acordada, horarios de visita..."
                    className="w-full p-3 rounded-none border border-[#D5D0C5] bg-[#F4F1EA] text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#D5D0C5] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#121312]">
                      Especificaciones técnicas de ficha pública (opcional)
                    </h3>
                    <p className="text-[11px] text-[#5A5852]">
                      Si queda vacío, la ficha pública las genera automáticamente. Útil para detallar orientación, pisos o superficie exacta.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        specs: [...(Array.isArray(prev.specs) ? prev.specs : []), { label: "", value: "" }],
                      }))
                    }
                    className="h-8 px-3 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PiPlusLight className="w-3.5 h-3.5" />
                    <span>Agregar fila</span>
                  </button>
                </div>

                {Array.isArray(form.specs) && form.specs.length > 0 && (
                  <div ref={specsContainerRef} data-no-wizard-enter="true" className="space-y-2">
                    {form.specs.map((spec, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          data-spec-label="true"
                          value={spec.label || ""}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              specs: prev.specs.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              ),
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const row = e.currentTarget.parentElement;
                              row?.querySelector("[data-spec-value='true']")?.focus();
                            }
                          }}
                          placeholder="Etiqueta (ej: Orientación)"
                          className={`sm:col-span-5 ${inputClass}`}
                        />
                        <input
                          type="text"
                          data-spec-value="true"
                          value={spec.value || ""}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              specs: prev.specs.map((item, i) =>
                                i === idx ? { ...item, value: e.target.value } : item
                              ),
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const hasNext = idx < form.specs.length - 1;
                              if (hasNext) {
                                const labels =
                                  specsContainerRef.current?.querySelectorAll("[data-spec-label='true']");
                                labels?.[idx + 1]?.focus();
                              } else if ((spec.label || "").trim() || (spec.value || "").trim()) {
                                setForm((prev) => ({
                                  ...prev,
                                  specs: [...prev.specs, { label: "", value: "" }],
                                }));
                                window.requestAnimationFrame(() => {
                                  const labels =
                                    specsContainerRef.current?.querySelectorAll("[data-spec-label='true']");
                                  labels?.[idx + 1]?.focus();
                                });
                              } else if (form.id) {
                                persistProperty();
                              } else {
                                handleGoToStep(4);
                              }
                            }
                          }}
                          placeholder="Valor (ej: Norte, 68 m²)"
                          className={`sm:col-span-6 ${inputClass}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              specs: prev.specs.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Quitar especificación"
                          className="sm:col-span-1 h-10 border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-[#5A5852] inline-flex items-center justify-center cursor-pointer"
                        >
                          <PiTrashLight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7">
              <FloorplanBuilder
                enabled={form.hasFloorplan}
                onToggleEnabled={(checked) =>
                  setForm((prev) => ({ ...prev, hasFloorplan: checked }))
                }
                value={form.floorplan}
                onChange={(nextFp) => setForm((prev) => ({ ...prev, floorplan: nextFp }))}
                images={images}
              />
            </div>
          )}

          {wizardStep === 5 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5">
              {!form.id ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-sans font-medium text-[#121312]">
                        Propietarios asociados (opcional)
                      </h3>
                      <p className="text-xs text-[#5A5852]">
                        Podés asociar un propietario existente o crear uno nuevo antes de guardar el inmueble.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickOwner((v) => !v)}
                      className="h-9 px-3.5 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#A80038] hover:text-[#A80038] text-xs font-semibold text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PiUserPlusLight className="w-4 h-4 text-[#A80038]" />
                      <span>Crear propietario nuevo</span>
                    </button>
                  </div>

                  {showQuickOwner && renderQuickOwnerPanel()}

                  <form
                    data-no-wizard-enter="true"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddPendingOwner();
                    }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 border border-[#D5D0C5] bg-[#F4F1EA]/60"
                  >
                    <div className="md:col-span-5">
                      <label htmlFor="pending-client" className={labelClass}>
                        Propietario / contacto existente
                      </label>
                      <select
                        id="pending-client"
                        value={linkClientId}
                        onChange={(e) => setLinkClientId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Elegir persona registrada...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} {c.dni_cuit ? `(${c.dni_cuit})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-3">
                      <label htmlFor="pending-role" className={labelClass}>
                        Rol
                      </label>
                      <select
                        id="pending-role"
                        value={linkRole}
                        onChange={(e) => setLinkRole(e.target.value)}
                        className={inputClass}
                      >
                        {CLIENT_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label htmlFor="pending-pct" className={labelClass}>
                        %
                      </label>
                      <input
                        id="pending-pct"
                        type="number"
                        min="1"
                        max="100"
                        step="any"
                        value={linkPct}
                        onChange={(e) => setLinkPct(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="submit"
                        disabled={!linkClientId}
                        className="w-full h-10 px-3 bg-[#121312] hover:bg-[#A80038] disabled:opacity-45 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <PiPlusLight className="w-4 h-4" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </form>

                  {pendingOwners.length > 0 && (
                    <div className="divide-y divide-[#D5D0C5] border border-[#D5D0C5]">
                      {pendingOwners.map((po) => (
                        <div
                          key={`${po.client_id}-${po.role}`}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#121312] truncate">{po.full_name}</p>
                            <p className="text-[#5A5852] capitalize tabular-nums">
                              {po.role}
                              {po.ownership_pct ? ` · ${po.ownership_pct}%` : ""}
                              {po.phone ? ` · ${po.phone}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePendingOwner(po.client_id, po.role)}
                            className="h-8 px-2.5 border border-[#D5D0C5] hover:border-[#A80038] hover:text-[#A80038] text-[#5A5852] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PiUserMinusLight className="w-3.5 h-3.5" />
                            <span>Quitar</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-sans font-medium text-[#121312]">
                      Propietarios y partes vinculadas ({linkedClients.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowQuickOwner((v) => !v)}
                      className="h-9 px-3 border border-[#D5D0C5] bg-[#F4F1EA] hover:border-[#A80038] hover:text-[#A80038] text-xs font-semibold text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PiUserPlusLight className="w-4 h-4 text-[#A80038]" />
                      <span>Crear propietario</span>
                    </button>
                  </div>

                  {showQuickOwner && renderQuickOwnerPanel()}

                  <form
                    data-no-wizard-enter="true"
                    onSubmit={handleAttachClient}
                    className="space-y-3 p-4 border border-[#D5D0C5] bg-[#F4F1EA]"
                  >
                    <div>
                      <label htmlFor="link-client" className={labelClass}>
                        Seleccionar cliente / propietario existente
                      </label>
                      <select
                        id="link-client"
                        value={linkClientId}
                        onChange={(e) => setLinkClientId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Elegir persona registrada...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.full_name} {c.dni_cuit ? `(${c.dni_cuit})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="link-role" className={labelClass}>
                          Rol
                        </label>
                        <select
                          id="link-role"
                          value={linkRole}
                          onChange={(e) => setLinkRole(e.target.value)}
                          className={inputClass}
                        >
                          {CLIENT_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="link-pct" className={labelClass}>
                          Porcentaje (%)
                        </label>
                        <input
                          id="link-pct"
                          type="number"
                          min="1"
                          max="100"
                          step="any"
                          value={linkPct}
                          onChange={(e) => setLinkPct(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={!linkClientId || linkingClient}
                      className="h-9 px-4 rounded-none bg-[#121312] hover:bg-[#A80038] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                    >
                      <PiLinkLight className="w-4 h-4" />
                      <span>{linkingClient ? "Vinculando..." : "Vincular persona"}</span>
                    </button>
                  </form>

                  {linkedClients.length === 0 ? (
                    <p className="text-xs text-[#5A5852]">
                      No hay propietarios vinculados todavía. Podés elegir uno registrado o pulsar Crear propietario arriba.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#D5D0C5] border border-[#D5D0C5]">
                      {linkedClients.map((lc) => {
                        const key = `${lc.client_id}-${lc.role}`;
                        return (
                          <div
                            key={key}
                            className="p-3 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <p className="font-semibold text-[#121312] truncate">{lc.full_name}</p>
                              <p className="text-[#5A5852] capitalize tabular-nums">
                                {lc.role}
                                {lc.ownership_pct ? ` · ${lc.ownership_pct}%` : ""}
                                {lc.phone ? ` · ${lc.phone}` : ""}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={detachingKey === key}
                              onClick={() =>
                                setPendingConfirm({
                                  type: "detach-client",
                                  clientId: lc.client_id,
                                  role: lc.role,
                                  fullName: lc.full_name,
                                })
                              }
                              className="h-8 px-2.5 border border-[#D5D0C5] hover:border-[#A80038] hover:text-[#A80038] disabled:opacity-50 text-[#5A5852] inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <PiUserMinusLight className="w-3.5 h-3.5" />
                              <span>{detachingKey === key ? "Quitando..." : "Quitar"}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {wizardStep === 6 && (
            <div className="cc-panel-enter border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-sans font-medium text-[#121312]">
                  Galería fotográfica ({images.length})
                </h3>
                {form.code && (
                  <span className="text-xs text-[#5A5852] tabular-nums">
                    Ficha {form.code} · {images.length}{" "}
                    {images.length === 1 ? "imagen" : "imágenes"}
                  </span>
                )}
              </div>

              <form
                data-no-wizard-enter="true"
                onSubmit={handleUploadImage}
                className="space-y-4 p-4 border border-[#D5D0C5] bg-[#F4F1EA]"
              >
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverUpload(true);
                  }}
                  onDragLeave={() => setDragOverUpload(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverUpload(false);
                    handleFilesPicked(e.dataTransfer?.files);
                  }}
                  className={`p-5 border border-dashed transition-colors ${
                    dragOverUpload
                      ? "border-[#A80038] bg-[#FCE7EE]/40"
                      : "border-[#D5D0C5] bg-white"
                  }`}
                >
                  <label
                    htmlFor="prop-img-file"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-0.5">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#121312]">
                        <PiUploadSimpleLight className="w-4 h-4 text-[#A80038]" />
                        <span>Arrastrá fotografías acá o elegí uno o varios archivos</span>
                      </span>
                      <span className="block text-[11px] text-[#5A5852]">
                        Formatos admitidos: JPEG, PNG o WEBP (hasta 5 MB por foto).
                      </span>
                    </div>
                    <span className="h-9 px-3.5 border border-[#121312] bg-[#F4F1EA] text-xs font-semibold uppercase tracking-wider text-[#121312] inline-flex items-center justify-center shrink-0">
                      Seleccionar fotos
                    </span>
                  </label>
                  <input
                    ref={fileInputRef}
                    disabled={uploadingImage}
                    id="prop-img-file"
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFilesPicked(e.target.files)}
                    className="sr-only"
                  />
                </div>

                {imageFiles.length > 0 && (
                  <div className="space-y-3 p-3 border border-[#D5D0C5] bg-white">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#121312] tabular-nums">
                        {imageFiles.length}{" "}
                        {imageFiles.length === 1 ? "archivo listo para subir" : "archivos listos para subir"}
                      </span>
                      <button
                        type="button"
                        disabled={uploadingImage}
                        onClick={resetUploadQueue}
                        className="text-[11px] text-[#5A5852] hover:text-[#A80038] cursor-pointer"
                      >
                        Limpiar selección
                      </button>
                    </div>
                    <ul className="divide-y divide-[#D5D0C5] border border-[#D5D0C5] text-xs">
                      {imageFiles.map((entry, idx) => (
                        <li
                          key={`${entry.file.name}-${entry.file.size}-${idx}`}
                          className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex flex-1 items-center gap-2.5 min-w-0">
                            <Image
                              unoptimized
                              width={48}
                              height={36}
                              src={entry.previewUrl}
                              alt={entry.file.name}
                              className="w-12 h-9 object-cover border border-[#D5D0C5] bg-[#ECE8DF] shrink-0"
                            />
                            <label className="min-w-0 flex-1">
                              <span className="block truncate">Texto alternativo de {entry.file.name}</span>
                              <input className={inputClass} value={entry.alt} maxLength={200}
                                disabled={uploadingImage} aria-label={`Texto alternativo de ${entry.file.name}`}
                                placeholder="Describí la foto"
                                onChange={(event) => {
                                  const alt = event.target.value;
                                  setImageFiles(files => files.map(photo => photo === entry ? { ...photo, alt } : photo));
                                }} />
                            </label>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-[#5A5852] tabular-nums">
                              {(entry.file.size / (1024 * 1024)).toFixed(2)} MB
                            </span>
                            <button
                              type="button"
                              disabled={uploadingImage}
                              onClick={() => {
                                URL.revokeObjectURL(entry.previewUrl);
                                previewUrlsRef.current.delete(entry.previewUrl);
                                setImageFiles((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              aria-label={`Quitar ${entry.file.name}`}
                              className="h-8 w-8 border border-[#D5D0C5] bg-white text-[#5A5852] hover:border-[#A80038] hover:text-[#A80038] inline-flex items-center justify-center cursor-pointer"
                            >
                              <PiXLight className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <label className="inline-flex items-center gap-2 text-xs text-[#121312] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={uploadingImage}
                      checked={imageIsCover}
                      onChange={(e) => setImageIsCover(e.target.checked)}
                      className="w-4 h-4 accent-[#A80038]"
                    />
                    <span>
                      {imageFiles.length > 1
                        ? "Definir la primera como portada"
                        : "Definir como portada"}
                    </span>
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={imageFiles.length === 0 || uploadingImage}
                  className="h-9 px-4 rounded-none bg-[#121312] hover:bg-[#A80038] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <PiUploadSimpleLight className="w-4 h-4" />
                  <span>
                    {uploadingImage
                      ? uploadProgress || "Subiendo..."
                      : imageFiles.length > 1
                      ? `Subir ${imageFiles.length} fotos`
                      : "Subir foto"}
                  </span>
                </button>
              </form>

              {images.length === 0 ? (
                <p className="text-xs text-[#5A5852]">Todavía no hay fotografías cargadas.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {images.map((img, idx) => {
                    const coverFirst = Boolean(images[0]?.is_cover);
                    const disableMoveLeft = idx === 0 || (coverFirst && idx === 1);
                    const disableMoveRight = idx === images.length - 1 || (coverFirst && idx === 0);

                    return (
                    <div
                      key={img.id}
                      style={{ contentVisibility: "auto", containIntrinsicSize: "240px" }}
                      className="border border-[#D5D0C5] bg-[#F4F1EA]"
                    >
                      <div className="aspect-[16/10] relative overflow-hidden bg-[#ECE8DF]">
                        <Image
                          unoptimized
                          width={400}
                          height={250}
                          src={img.url}
                          alt={img.alt_text || form.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        {img.is_cover ? (
                          <span className="absolute top-2 left-2 px-2.5 py-1 bg-[#A80038] text-white text-[10px] font-semibold uppercase tracking-wider">
                            Portada
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(img.id)}
                            className="absolute top-2 left-2 h-8 px-2.5 bg-[#121312]/85 hover:bg-[#A80038] active:scale-[0.98] text-white text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <PiStarLight className="w-3.5 h-3.5" />
                            <span>Usar portada</span>
                          </button>
                        )}
                      </div>
                      <form onSubmit={event => saveImageAlt(event, img.id)} className="px-2.5 pt-2.5">
                        <label className="block text-xs">Texto alternativo
                          <textarea name="alt_text" maxLength={200} rows={2} className={inputClass}
                            defaultValue={img.alt_text || ""} placeholder="Describí la foto" />
                        </label>
                        <button type="submit" className="text-xs font-semibold underline cursor-pointer disabled:opacity-50">Guardar texto</button>
                      </form>
                      <div className="p-2.5 flex items-center justify-between gap-2 text-[11px]">
                        <span className="truncate text-[#5A5852] flex-1 min-w-0">
                          {`Foto ${idx + 1}`}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={disableMoveLeft}
                            onClick={() => handleMoveImage(idx, -1)}
                            className="h-8 w-8 border border-[#D5D0C5] bg-white text-[#5A5852] hover:border-[#121312] hover:text-[#121312] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                            aria-label="Mover foto antes"
                            title={
                              coverFirst && idx === 1
                                ? "La portada siempre va primera"
                                : "Mover antes"
                            }
                          >
                            <PiCaretLeftLight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={disableMoveRight}
                            onClick={() => handleMoveImage(idx, 1)}
                            className="h-8 w-8 border border-[#D5D0C5] bg-white text-[#5A5852] hover:border-[#121312] hover:text-[#121312] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                            aria-label="Mover foto después"
                            title={
                              coverFirst && idx === 0
                                ? "La portada siempre va primera"
                                : "Mover después"
                            }
                          >
                            <PiCaretRightLight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingConfirm({
                                type: "delete-image",
                                img,
                              })
                            }
                            className="h-8 w-8 border border-[#D5D0C5] bg-white text-[#5A5852] hover:border-[#A80038] hover:text-[#A80038] inline-flex items-center justify-center cursor-pointer"
                            aria-label="Eliminar foto"
                            title="Eliminar foto"
                          >
                            <PiTrashLight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="sticky bottom-0 z-30 border border-[#D5D0C5] bg-[#F4F1EA] px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleGoToStep(wizardStep - 1)}
                  className="h-10 px-4 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-50 text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PiArrowLeftLight className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => (onRequestExit ? onRequestExit() : setMode("list"))}
                  className="h-10 px-4 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-50 text-xs font-medium text-[#121312] cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <span className="hidden sm:inline text-xs text-[#5A5852] tabular-nums">
                Paso {wizardStep} de {WIZARD_STEPS.length} · {WIZARD_STEPS[wizardStep - 1]?.shortLabel}
                {isDirty ? " · Cambios sin guardar" : ""}
                {wizardStep <= 5
                  ? form.id
                    ? " · Enter guarda · Ctrl+S"
                    : " · Enter continúa · Ctrl+S guarda"
                  : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {form.id ? (
                <>
                  {wizardStep < WIZARD_STEPS.length && (
                    <>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => persistProperty()}
                        className="h-10 px-4 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-60 text-xs font-medium text-[#121312] cursor-pointer transition-colors"
                      >
                        {saving ? "Guardando..." : "Guardar"}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleGoToStep(wizardStep + 1)}
                        className="h-10 px-4 rounded-none border border-[#121312] bg-[#121312] hover:bg-[#2a2b29] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>Siguiente</span>
                        <PiArrowRightLight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistProperty({ returnToList: true })}
                    className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <PiCheckLight className="w-4 h-4" />
                    <span>{saving ? "Guardando..." : "Guardar y finalizar"}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistProperty({ returnToList: true })}
                    className="h-10 px-4 rounded-none border border-[#121312] bg-white hover:bg-[#121312] hover:text-white disabled:opacity-60 text-xs font-semibold uppercase tracking-wider text-[#121312] cursor-pointer transition-colors"
                  >
                    {saving ? "Guardando..." : "Guardar y finalizar"}
                  </button>
                  {wizardStep < 5 ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleGoToStep(wizardStep + 1)}
                      className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Siguiente</span>
                      <PiArrowRightLight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => persistProperty({ nextStep: 6 })}
                      className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>{saving ? "Creando ficha..." : "Guardar y subir fotos"}</span>
                      <PiArrowRightLight className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(pendingConfirm)}
        variant="danger"
        title={
          pendingConfirm?.type === "delete-property"
            ? `Eliminar ${pendingConfirm.prop?.code || "inmueble"}`
            : pendingConfirm?.type === "delete-image"
            ? "Eliminar fotografía"
            : pendingConfirm?.type === "detach-client"
            ? "Desvincular propietario"
            : "Confirmar acción"
        }
        description={
          pendingConfirm?.type === "delete-property"
            ? `Se dará de baja "${pendingConfirm.prop?.title || ""}" junto a su ficha y galería asociada.${
                Array.isArray(pendingConfirm.prop?.cic_sync) &&
                pendingConfirm.prop.cic_sync.some((row) => row.cic_property_id && row.cic_status !== "baja")
                  ? " Recordá darla de baja manualmente en Portal CIC si todavía figura activa allí."
                  : ""
              }`
            : pendingConfirm?.type === "delete-image"
            ? `¿Querés quitar "${pendingConfirm.img?.alt_text || `Foto #${pendingConfirm.img?.id || ""}`}" de la galería de este inmueble?`
            : pendingConfirm?.type === "detach-client"
            ? `Se quitará a ${pendingConfirm.fullName || "esta persona"} (${pendingConfirm.role || "propietario"}) de este inmueble.`
            : ""
        }
        confirmLabel={
          pendingConfirm?.type === "detach-client" ? "Desvincular" : "Eliminar"
        }
        cancelLabel="Cancelar"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const action = pendingConfirm;
          setPendingConfirm(null);
          if (!action) return;
          if (action.type === "delete-property" && action.prop) {
            handleDeleteProperty(action.prop);
          } else if (action.type === "delete-image" && action.img) {
            handleDeleteImage(action.img.id);
          } else if (action.type === "detach-client" && action.clientId != null) {
            handleDetachClient(action.clientId, action.role);
          }
        }}
      />

      {cicModalProp && (
        <PropertyCicSyncModal
          key={cicModalProp.id}
          property={cicModalProp}
          onClose={() => setCicModalProp(null)}
          onAuthExpired={onAuthExpired}
          onNotify={onNotify}
          onSynced={(propId, nextSyncRows) => {
            setItems((prev) =>
              prev.map((item) =>
                item.id === propId ? { ...item, cic_sync: nextSyncRows } : item
              )
            );
            setCicModalProp((prev) =>
              prev && prev.id === propId ? { ...prev, cic_sync: nextSyncRows } : prev
            );
          }}
        />
      )}
    </div>
  );
}
