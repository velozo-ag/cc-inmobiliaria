"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PiArrowLeftLight,
  PiArrowsClockwiseLight,
  PiArrowsLeftRightLight,
  PiBuildingsLight,
  PiCaretLeftLight,
  PiCaretRightLight,
  PiCheckLight,
  PiLinkLight,
  PiMagnifyingGlassLight,
  PiPencilSimpleLight,
  PiPlusLight,
  PiStarFill,
  PiStarLight,
  PiTrashLight,
  PiUploadSimpleLight,
  PiUserMinusLight,
  PiUserPlusLight,
  PiXLight,
} from "react-icons/pi";
import AdminLocationPicker from "@/components/admin/AdminLocationPicker";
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

export default function PropertiesTab({ onAuthExpired, onNotify, onClientsChanged }) {
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todas");

  const [editingStatusId, setEditingStatusId] = useState(null);
  const [draftStatus, setDraftStatus] = useState("");
  const [savingStatusId, setSavingStatusId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [openingId, setOpeningId] = useState(null);

  const [mode, setMode] = useState("list");
  const [form, setForm] = useState(emptyFormState);
  const [saving, setSaving] = useState(false);

  const [images, setImages] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imageAlt, setImageAlt] = useState("");
  const [imageIsCover, setImageIsCover] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState(null);
  const [updatingImageOrder, setUpdatingImageOrder] = useState(false);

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

  const loadData = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError("");

      try {
        const [propsRes, clientsRes] = await Promise.all([
          fetch("/api/admin/proxy/admin/properties?limit=100", { cache: "no-store" }),
          fetch("/api/admin/proxy/admin/clients?limit=100", { cache: "no-store" }),
        ]);

        if (propsRes.status === 401 || clientsRes.status === 401) {
          onAuthExpired?.();
          return;
        }

        const propsData = await propsRes.json().catch(() => null);
        const clientsData = await clientsRes.json().catch(() => null);

        if (!propsRes.ok) {
          throw new Error(propsData?.error || "No se pudieron cargar los inmuebles");
        }

        setItems(Array.isArray(propsData?.data) ? propsData.data : []);
        if (clientsRes.ok && Array.isArray(clientsData?.data)) {
          setClients(clientsData.data);
        }
        if (showToast) {
          onNotify?.({
            type: "info",
            title: "Listado actualizado",
            message: "Se sincronizaron los inmuebles desde el servidor.",
          });
        }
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
    [onAuthExpired, onNotify]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus = statusFilter === "todas" || item.status === statusFilter;
      const matchSearch =
        !q ||
        (item.code || "").toLowerCase().includes(q) ||
        (item.title || "").toLowerCase().includes(q) ||
        (item.neighborhood || "").toLowerCase().includes(q) ||
        (item.address || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [items, search, statusFilter]);

  const resetOwnerWidgets = () => {
    setLinkClientId("");
    setLinkRole("propietario");
    setLinkPct("100");
    setShowQuickOwner(false);
    setQuickOwner(emptyQuickOwner());
  };

  const handleOpenCreate = () => {
    setForm(emptyFormState());
    setImages([]);
    setLinkedClients([]);
    setPendingOwners([]);
    resetOwnerWidgets();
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
      setForm(mapDetailToForm(payload.data));
      setImages(Array.isArray(payload.data.images) ? payload.data.images : []);
      setLinkedClients(Array.isArray(payload.data.clients) ? payload.data.clients : []);
      setPendingOwners([]);
      resetOwnerWidgets();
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

  const handleSaveProperty = async (e) => {
    e.preventDefault();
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
      specs: Array.isArray(form.specs) ? form.specs : [],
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
        return;
      }

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.data) {
        throw new Error(data?.error || "Error guardando inmueble");
      }

      setForm(mapDetailToForm(data.data));
      setImages(Array.isArray(data.data.images) ? data.data.images : []);
      setLinkedClients(Array.isArray(data.data.clients) ? data.data.clients : []);
      setPendingOwners([]);

      onNotify?.({
        type: "success",
        title: isEdit ? "Inmueble actualizado" : "Inmueble creado",
        message: isEdit
          ? `${data.data.code} guardado correctamente.`
          : `${data.data.code} creado. Ya podes subir fotografias a la galeria.`,
      });

      await loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo guardar",
        message: err.message || "Revisa los campos obligatorios e intenta nuevamente.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenStatusEdit = (prop) => {
    setConfirmDeleteId(null);
    setEditingStatusId(prop.id);
    setDraftStatus(prop.status);
  };

  const handleCancelStatusEdit = () => {
    setEditingStatusId(null);
    setDraftStatus("");
  };

  const handleConfirmStatus = async (prop) => {
    if (!draftStatus || draftStatus === prop.status) {
      handleCancelStatusEdit();
      return;
    }

    setSavingStatusId(prop.id);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${prop.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: draftStatus }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo cambiar el estado");
      }
      setItems((prev) =>
        prev.map((item) => (item.id === prop.id ? { ...item, status: draftStatus } : item))
      );
      const nextLabel = STATUS_META[draftStatus]?.label || draftStatus;
      onNotify?.({
        type: "success",
        title: "Estado actualizado",
        message: `${prop.code} paso a ${nextLabel}.`,
      });
      handleCancelStatusEdit();
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error cambiando estado",
        message: err.message || "Intenta nuevamente.",
      });
    } finally {
      setSavingStatusId(null);
    }
  };

  const handleDeleteProperty = async (prop) => {
    setDeletingId(prop.id);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${prop.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar el inmueble");
      }
      setItems((prev) => prev.filter((p) => p.id !== prop.id));
      setConfirmDeleteId(null);
      onNotify?.({
        type: "success",
        title: "Inmueble eliminado",
        message: `${prop.code} · ${prop.title} fue eliminado.`,
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error eliminando inmueble",
        message: err.message || "No se pudo completar la baja.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    if (!form.id || !imageFile) return;
    setUploadingImage(true);

    try {
      const fd = new FormData();
      fd.append("file", imageFile);
      fd.append("alt_text", imageAlt.trim() || form.title);
      fd.append("is_cover", imageIsCover ? "true" : "false");
      fd.append("sort_order", String(images.length));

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
        throw new Error(data?.error || "No se pudo subir la imagen");
      }

      setImages((prev) => {
        const next = imageIsCover
          ? prev.map((img) => ({ ...img, is_cover: false }))
          : [...prev];
        return [...next, data.data];
      });
      setImageFile(null);
      setImageAlt("");
      setImageIsCover(false);
      onNotify?.({
        type: "success",
        title: "Fotografia subida",
        message: "La imagen ya esta disponible en la galeria.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error subiendo fotografia",
        message: err.message || "Verifica formato y peso maximo (5 MB).",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!form.id) return;
    setDeletingImageId(imageId);
    try {
      const res = await fetch(
        `/api/admin/proxy/admin/properties/${form.id}/images/${imageId}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar la fotografia");
      }
      setImages((prev) => prev.filter((img) => img.id !== imageId));
      onNotify?.({
        type: "success",
        title: "Fotografia eliminada",
        message: "Se quito la imagen de la galeria.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error eliminando fotografia",
        message: err.message || "Intenta nuevamente.",
      });
    } finally {
      setDeletingImageId(null);
    }
  };

  const handleSetCoverImage = async (imageId) => {
    if (!form.id || updatingImageOrder) return;
    setUpdatingImageOrder(true);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${form.id}/images/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_ids: images.map((img) => img.id),
          cover_image_id: imageId,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo actualizar la portada");
      }
      if (Array.isArray(data?.data)) {
        setImages(data.data);
      } else {
        setImages((prev) => prev.map((img) => ({ ...img, is_cover: img.id === imageId })));
      }
      onNotify?.({
        type: "success",
        title: "Portada actualizada",
        message: "La imagen seleccionada ahora es la portada del inmueble.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error cambiando portada",
        message: err.message || "Intenta nuevamente.",
      });
    } finally {
      setUpdatingImageOrder(false);
    }
  };

  const handleMoveImage = async (index, delta) => {
    const targetIndex = index + delta;
    if (!form.id || updatingImageOrder || targetIndex < 0 || targetIndex >= images.length) {
      return;
    }

    const nextOrder = [...images];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    const currentCoverId = nextOrder.find((img) => img.is_cover)?.id ?? null;

    setUpdatingImageOrder(true);
    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${form.id}/images/reorder`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_ids: nextOrder.map((img) => img.id),
          cover_image_id: currentCoverId,
        }),
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo reordenar la galeria");
      }
      setImages(Array.isArray(data?.data) ? data.data : nextOrder);
      onNotify?.({
        type: "info",
        title: "Orden actualizado",
        message: "Se guardo el nuevo orden de la galeria.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error reordenando fotos",
        message: err.message || "Intenta nuevamente.",
      });
    } finally {
      setUpdatingImageOrder(false);
    }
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
        title: "Vinculo guardado",
        message: "Se asocio la persona al inmueble.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error vinculando propietario",
        message: err.message || "Intenta nuevamente.",
      });
    } finally {
      setLinkingClient(false);
    }
  };

  const handleDetachClient = async (clientId, role) => {
    if (!form.id) return;
    const key = `${clientId}-${role}`;
    setDetachingKey(key);
    try {
      const qs = role ? `?role=${encodeURIComponent(role)}` : "";
      const res = await fetch(
        `/api/admin/proxy/admin/properties/${form.id}/clients/${clientId}${qs}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo desvincular");
      }
      setLinkedClients((prev) =>
        prev.filter((c) => !(c.client_id === clientId && c.role === role))
      );
      onNotify?.({
        type: "success",
        title: "Vinculo removido",
        message: "La persona fue desvinculada de este inmueble.",
      });
      loadData({ silent: true });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error desvinculando",
        message: err.message || "Intenta nuevamente.",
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
        message: "Completa al menos el nombre completo y el telefono del propietario.",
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
            linkData?.error || "El propietario se creo, pero fallo la vinculacion al inmueble"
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
          message: `${createdClient.full_name} se asociara automaticamente al guardar el inmueble.`,
        });
      }

      setQuickOwner(emptyQuickOwner());
      setShowQuickOwner(false);
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo crear el propietario",
        message: err.message || "Verifica los datos e intenta nuevamente.",
      });
    } finally {
      setCreatingOwner(false);
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  const renderQuickOwnerPanel = () => (
    <div className="p-4 border border-[#A80038]/35 bg-[#FCE7EE]/35 space-y-3">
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
            value={quickOwner.full_name}
            onChange={(e) => setQuickOwner({ ...quickOwner, full_name: e.target.value })}
            placeholder="Maria Gonzalez"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="qo-phone" className={labelClass}>
            Telefono *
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
          type="button"
          disabled={creatingOwner}
          onClick={handleQuickCreateOwner}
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
    </div>
  );

  return (
    <div className="space-y-6">
      {mode === "list" ? (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#D5D0C5]">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <PiMagnifyingGlassLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por codigo, titulo, calle o barrio"
                  className="w-full h-10 pl-9 pr-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
                className="h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="todas">Todos los estados</option>
                {PROPERTY_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={refreshing}
                onClick={() => loadData({ silent: true, showToast: true })}
                className="h-10 px-3.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
                className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <PiPlusLight className="w-4 h-4" />
                <span>Nuevo inmueble</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="p-4 flex items-center gap-4 animate-pulse">
                  <div className="w-24 h-16 bg-[#ECE8DF] shrink-0" />
                  <div className="flex-1 space-y-2">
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
                onClick={() => loadData()}
                className="h-9 px-4 bg-[#A80038] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 border border-[#D5D0C5] bg-white text-center space-y-2">
              <PiBuildingsLight className="w-7 h-7 mx-auto text-[#5A5852]" />
              <p className="text-base font-serif font-medium text-[#121312]">
                No hay inmuebles que coincidan con el filtro
              </p>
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
                const isEditingStatus = editingStatusId === prop.id;
                const isSavingStatus = savingStatusId === prop.id;
                const isConfirmDelete = confirmDeleteId === prop.id;
                const isDeleting = deletingId === prop.id;
                const isOpening = openingId === prop.id;

                return (
                  <div
                    key={prop.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F4F1EA]/50 transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 h-16 bg-[#ECE8DF] border border-[#D5D0C5] shrink-0 overflow-hidden flex items-center justify-center">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={prop.title}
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
                          <span className="capitalize">{prop.property_type}</span>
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

                        <h3 className="text-base font-serif font-medium text-[#121312] truncate">
                          {prop.title}
                        </h3>

                        <p className="text-xs text-[#5A5852] tabular-nums">
                          {prop.neighborhood || prop.address || "Sin ubicacion"} ·{" "}
                          <strong className="text-[#121312]">{priceDisplay}</strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isEditingStatus ? (
                        <div className="flex items-center gap-1.5 bg-[#F4F1EA] border border-[#D5D0C5] p-1">
                          <select
                            value={draftStatus}
                            onChange={(e) => setDraftStatus(e.target.value)}
                            disabled={isSavingStatus}
                            aria-label={`Nuevo estado para ${prop.title}`}
                            className="h-7 px-2 rounded-none border border-[#D5D0C5] bg-white text-xs font-medium text-[#121312] focus:outline-none focus:border-[#A80038]"
                          >
                            {PROPERTY_STATUSES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={isSavingStatus || draftStatus === prop.status}
                            onClick={() => handleConfirmStatus(prop)}
                            className="h-7 px-2.5 bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-45 text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
                          >
                            <PiCheckLight className="w-3.5 h-3.5" />
                            <span>{isSavingStatus ? "..." : "Aplicar"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSavingStatus}
                            onClick={handleCancelStatusEdit}
                            aria-label="Cancelar cambio de estado"
                            className="h-7 px-2 border border-[#D5D0C5] bg-white hover:border-[#121312] text-[#5A5852] inline-flex items-center cursor-pointer"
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

                      {isConfirmDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteProperty(prop)}
                            className="h-9 px-3 bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
                          >
                            {isDeleting ? "Borrando..." : "Confirmar"}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-9 px-2.5 border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs text-[#5A5852] cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStatusId(null);
                            setConfirmDeleteId(prop.id);
                          }}
                          className="h-9 px-2.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs text-[#5A5852] inline-flex items-center cursor-pointer"
                          aria-label={`Eliminar ${prop.title}`}
                        >
                          <PiTrashLight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D5D0C5]">
            <button
              type="button"
              onClick={() => setMode("list")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121312] hover:text-[#A80038] cursor-pointer"
            >
              <PiArrowLeftLight className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-serif font-medium text-[#121312]">
                {form.id ? `Editar inmueble ${form.code}` : "Nuevo inmueble"}
              </h2>
              <button
                type="submit"
                form="property-editor-form"
                disabled={saving}
                className="h-9 px-4 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                {saving ? "Guardando..." : form.id ? "Guardar cambios" : "Crear inmueble"}
              </button>
            </div>
          </div>

          <form
            id="property-editor-form"
            onSubmit={handleSaveProperty}
            className="border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="prop-code" className={labelClass}>
                  Codigo *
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
                  Titulo *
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
                  placeholder="auto desde titulo"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prop-type" className={labelClass}>
                  Tipologia *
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
                  <span>Tiene balcon o patio</span>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-[#D5D0C5] grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 border border-[#D5D0C5] bg-[#F4F1EA]/60 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#121312] cursor-pointer">
                  <input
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

            <div className="pt-4 border-t border-[#D5D0C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                  Direccion completa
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
                  value={form.neighborhood}
                  onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                  placeholder="B° Libertad"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prop-zone" className={labelClass}>
                  Grupo de zona
                </label>
                <input
                  id="prop-zone"
                  type="text"
                  value={form.zone_group}
                  onChange={(e) => setForm({ ...form, zone_group: e.target.value })}
                  placeholder="B° Libertad / La Cruz"
                  className={inputClass}
                />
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

            <div className="pt-4 border-t border-[#D5D0C5] grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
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
                  Banos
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
                  m2 cub.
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
                  m2 tot.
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
                  Antiguedad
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prop-legal" className={labelClass}>
                  Situacion documental
                </label>
                <input
                  id="prop-legal"
                  type="text"
                  value={form.legal_status}
                  onChange={(e) => setForm({ ...form, legal_status: e.target.value })}
                  placeholder="Documentacion lista para escriturar"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prop-summary" className={labelClass}>
                  Resumen comercial (publico)
                </label>
                <textarea
                  id="prop-summary"
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  className="w-full p-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
              </div>

              <div>
                <label htmlFor="prop-amenities" className={labelClass}>
                  Equipamiento y terminaciones (una por linea o coma)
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
                <label htmlFor="prop-internal" className={labelClass}>
                  Notas internas (solo staff, nunca publico)
                </label>
                <textarea
                  id="prop-internal"
                  rows={3}
                  value={form.internal_notes}
                  onChange={(e) => setForm({ ...form, internal_notes: e.target.value })}
                  placeholder="Llaves en oficina, comision acordada, horarios de visita..."
                  className="w-full p-3 rounded-none border border-[#D5D0C5] bg-[#F4F1EA] text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
              </div>
            </div>

            {!form.id && (
              <div className="pt-5 border-t border-[#D5D0C5] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-[#121312]">
                      Propietarios asociados (opcional)
                    </h3>
                    <p className="text-xs text-[#5A5852]">
                      Podes asociar un propietario existente o crear uno nuevo ahora mismo antes de guardar el inmueble.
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

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 border border-[#D5D0C5] bg-[#F4F1EA]/60">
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
                      type="button"
                      disabled={!linkClientId}
                      onClick={handleAddPendingOwner}
                      className="w-full h-10 px-3 bg-[#121312] hover:bg-[#A80038] disabled:opacity-45 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <PiPlusLight className="w-4 h-4" />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>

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
            )}

            <FloorplanBuilder
              enabled={form.hasFloorplan}
              onToggleEnabled={(checked) =>
                setForm((prev) => ({ ...prev, hasFloorplan: checked }))
              }
              value={form.floorplan}
              onChange={(nextFp) => setForm((prev) => ({ ...prev, floorplan: nextFp }))}
              images={images}
            />

            <div className="sticky bottom-0 z-30 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#F4F1EA]/95 backdrop-blur-sm border-t border-[#D5D0C5] shadow-[0_-4px_14px_rgba(18,19,18,0.06)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5A5852]">
                {form.id ? `Editando ${form.code || "inmueble"}` : "Alta de nuevo inmueble"}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMode("list")}
                  className="h-10 px-5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-6 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  {saving ? "Guardando..." : form.id ? "Guardar cambios" : "Crear inmueble"}
                </button>
              </div>
            </div>
          </form>

          {form.id && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-[#D5D0C5] bg-white p-5 space-y-5">
                <h3 className="text-lg font-serif font-medium text-[#121312]">
                  Galeria fotografica ({images.length})
                </h3>

                <form
                  onSubmit={handleUploadImage}
                  className="space-y-3 p-4 border border-[#D5D0C5] bg-[#F4F1EA]"
                >
                  <div>
                    <label htmlFor="prop-img-file" className={labelClass}>
                      Archivo (JPEG, PNG o WEBP, max 5 MB)
                    </label>
                    <input
                      id="prop-img-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-[#121312] file:mr-3 file:py-2 file:px-3 file:rounded-none file:border file:border-[#D5D0C5] file:bg-white file:text-xs file:font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <input
                      type="text"
                      value={imageAlt}
                      onChange={(e) => setImageAlt(e.target.value)}
                      placeholder="Descripcion breve (alt)"
                      className={inputClass}
                    />
                    <label className="inline-flex items-center gap-2 text-xs text-[#121312] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={imageIsCover}
                        onChange={(e) => setImageIsCover(e.target.checked)}
                        className="w-4 h-4 accent-[#A80038]"
                      />
                      <span>Definir como portada</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={!imageFile || uploadingImage}
                    className="h-9 px-4 rounded-none bg-[#121312] hover:bg-[#A80038] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    <PiUploadSimpleLight className="w-4 h-4" />
                    <span>{uploadingImage ? "Subiendo..." : "Subir foto"}</span>
                  </button>
                </form>

                {images.length === 0 ? (
                  <p className="text-xs text-[#5A5852]">Todavia no hay fotografias cargadas.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {images.map((img, idx) => (
                      <div key={img.id} className="border border-[#D5D0C5] bg-[#F4F1EA]">
                        <div className="aspect-[16/10] relative overflow-hidden bg-[#ECE8DF]">
                          <img
                            src={img.url}
                            alt={img.alt_text || form.title}
                            className="w-full h-full object-cover"
                          />
                          {img.is_cover ? (
                            <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#A80038] text-white text-[10px] font-semibold uppercase tracking-wider">
                              Portada
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={updatingImageOrder}
                              onClick={() => handleSetCoverImage(img.id)}
                              className="absolute top-2 left-2 px-2 py-1 bg-[#121312]/80 hover:bg-[#A80038] disabled:opacity-50 text-white text-[10px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <PiStarLight className="w-3 h-3" />
                              <span>Usar portada</span>
                            </button>
                          )}
                        </div>
                        <div className="p-2 flex items-center justify-between gap-2 text-[11px]">
                          <span className="truncate text-[#5A5852] flex-1 min-w-0">
                            {img.alt_text || `Foto #${img.id}`}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={updatingImageOrder || idx === 0}
                              onClick={() => handleMoveImage(idx, -1)}
                              className="p-0.5 text-[#5A5852] hover:text-[#121312] disabled:opacity-30 cursor-pointer"
                              aria-label="Mover foto antes"
                              title="Mover antes"
                            >
                              <PiCaretLeftLight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={updatingImageOrder || idx === images.length - 1}
                              onClick={() => handleMoveImage(idx, 1)}
                              className="p-0.5 text-[#5A5852] hover:text-[#121312] disabled:opacity-30 cursor-pointer"
                              aria-label="Mover foto despues"
                              title="Mover despues"
                            >
                              <PiCaretRightLight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingImageId === img.id}
                              onClick={() => handleDeleteImage(img.id)}
                              className="p-0.5 text-[#5A5852] hover:text-[#A80038] disabled:opacity-50 cursor-pointer"
                              aria-label="Eliminar foto"
                              title="Eliminar foto"
                            >
                              <PiTrashLight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-[#D5D0C5] bg-white p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-serif font-medium text-[#121312]">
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
                    No hay propietarios vinculados todavia. Podes elegir uno registrado o pulsar Crear propietario arriba.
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
                            onClick={() => handleDetachClient(lc.client_id, lc.role)}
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
