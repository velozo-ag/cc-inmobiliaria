"use client";

import { createAdminSearch } from "@/lib/adminSearch";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PiArrowsClockwiseLight,
  PiBuildingsLight,
  PiLinkLight,
  PiMagnifyingGlassLight,
  PiPencilSimpleLight,
  PiPhoneLight,
  PiPlusLight,
  PiTrashLight,
  PiUsersLight,
  PiWhatsappLogoLight,
  PiXLight,
} from "react-icons/pi";
import AdminConfirmModal from "@/components/admin/AdminConfirmModal";

const CLIENT_TYPES = [
  { value: "propietario", label: "Propietario" },
  { value: "inquilino", label: "Inquilino" },
  { value: "comprador", label: "Comprador" },
  { value: "garante", label: "Garante" },
  { value: "mixto", label: "Mixto" },
];

const PROPERTY_ROLES = [
  { value: "propietario", label: "Propietario" },
  { value: "copropietario", label: "Copropietario" },
  { value: "apoderado", label: "Apoderado" },
  { value: "inquilino", label: "Inquilino" },
];

function emptyClientForm() {
  return {
    id: null,
    full_name: "",
    dni_cuit: "",
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    client_type: "propietario",
    notes: "",
  };
}

function toOptFloat(val) {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

function buildDirectWhatsAppHref(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  const normalized = digits.startsWith("54") ? digits : `549${digits}`;
  return `https://wa.me/${normalized}`;
}

async function fetchClientsBundle() {
  const [clientsRes, propsRes] = await Promise.all([
    fetch("/api/admin/proxy/admin/clients?limit=100", { cache: "no-store" }),
    fetch("/api/admin/proxy/admin/properties?limit=100", { cache: "no-store" }),
  ]);

  if (clientsRes.status === 401 || propsRes.status === 401) {
    return { authExpired: true, nextClients: [], nextProps: null };
  }

  const payload = await clientsRes.json().catch(() => null);
  const propsPayload = await propsRes.json().catch(() => null);

  if (!clientsRes.ok) {
    throw new Error(payload?.error || "No se pudo cargar la lista de propietarios");
  }

  return {
    authExpired: false,
    nextClients: Array.isArray(payload?.data) ? payload.data : [],
    nextProps: propsRes.ok && Array.isArray(propsPayload?.data) ? propsPayload.data : null,
  };
}

export default function ClientsTab({
  isActive = true,
  onAuthExpired,
  onNotify,
  refreshKey = 0,
  onEditingChange,
  onRequestExit,
  onPropertiesChanged,
  onCountsChange,
}) {
  const [clients, setClients] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [clientTypeFilter, setClientTypeFilter] = useState("todos");

  const [mode, setMode] = useState("list");
  const [form, setForm] = useState(emptyClientForm);
  const [initialSnapshot, setInitialSnapshot] = useState(() => JSON.stringify(emptyClientForm()));
  const [linkedProps, setLinkedProps] = useState([]);
  const [pendingProps, setPendingProps] = useState([]);
  const [linkPropId, setLinkPropId] = useState("");
  const [linkRole, setLinkRole] = useState("propietario");
  const [linkPct, setLinkPct] = useState("100");
  const [linkingProp, setLinkingProp] = useState(false);
  const [detachingKey, setDetachingKey] = useState(null);

  const [saving, setSaving] = useState(false);
  const [openingId, setOpeningId] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(null);

  const applyClientsBundle = useCallback(
    ({ nextClients, nextProps }, showToast = false) => {
      setLoadError("");
      setClients(nextClients);
      if (nextProps) {
        setProperties(nextProps);
      }
      onCountsChange?.({
        propietarios: nextClients.length,
        ...(nextProps ? { inmuebles: nextProps.length } : {}),
      });
      if (showToast) {
        onNotify?.({
          type: "info",
          title: "Propietarios actualizados",
          message: "Se sincronizó el listado de contactos.",
        });
      }
    },
    [onCountsChange, onNotify]
  );

  const loadClients = useCallback(
    async ({ showToast = false } = {}) => {
      try {
        const res = await fetchClientsBundle();
        if (res.authExpired) {
          onAuthExpired?.();
          return;
        }
        applyClientsBundle(res, showToast);
      } catch (err) {
        const msg = err.message || "Error cargando propietarios";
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
    [onAuthExpired, onNotify, applyClientsBundle]
  );

  useEffect(() => {
    let active = true;
    const syncClients = async () => {
      try {
        const res = await fetchClientsBundle();
        if (!active) return;
        if (res.authExpired) {
          onAuthExpired?.();
          return;
        }
        applyClientsBundle(res, false);
      } catch (err) {
        if (!active) return;
        const msg = err.message || "Error cargando propietarios";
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
    syncClients();
    return () => {
      active = false;
    };
  }, [refreshKey, onAuthExpired, onNotify, applyClientsBundle]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    setLoadError("");
    loadClients({ showToast: true });
  };

  const handleRetryLoad = () => {
    setLoading(true);
    setLoadError("");
    loadClients();
  };

  const isDirty = useMemo(() => {
    if (mode !== "form") return false;
    return JSON.stringify(form) !== initialSnapshot;
  }, [mode, form, initialSnapshot]);

  useEffect(() => {
    if (!isActive) return;
    if (mode === "form") {
      onEditingChange?.({
        badge: form.id ? "Editando" : "Alta",
        title: form.id ? form.full_name || "Propietario" : "Nuevo propietario / cliente",
        backLabel: "Volver a Propietarios",
        isDirty,
        onExit: () => setMode("list"),
      });
    } else {
      onEditingChange?.(null);
    }
  }, [isActive, mode, form.id, form.full_name, isDirty, onEditingChange]);

  useEffect(() => {
    return () => onEditingChange?.(null);
  }, [onEditingChange]);

  const hasActiveFilters = search.trim() !== "" || clientTypeFilter !== "todos";

  const filteredClients = useMemo(() => {
    const matches = createAdminSearch(search);
    return clients.filter((c) => {
      const matchType = clientTypeFilter === "todos" || c.client_type === clientTypeFilter;
      const matchSearch = matches(c.full_name, c.dni_cuit, c.phone, c.email, c.whatsapp);
      return matchType && matchSearch;
    });
  }, [clients, search, clientTypeFilter]);

  const resetLinkInputs = () => {
    setLinkPropId("");
    setLinkRole("propietario");
    setLinkPct("100");
  };

  const handleOpenCreate = () => {
    const initial = emptyClientForm();
    setInitialSnapshot(JSON.stringify(initial));
    setForm(initial);
    setLinkedProps([]);
    setPendingProps([]);
    resetLinkInputs();
    setPendingConfirm(null);
    setMode("form");
  };

  const refreshClientDetail = useCallback(
    async (clientId) => {
      const res = await fetch(`/api/admin/proxy/admin/clients/${clientId}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return null;
      }
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo cargar el detalle");
      }
      return payload.data;
    },
    [onAuthExpired]
  );

  const handleOpenEdit = async (id) => {
    setOpeningId(id);
    setPendingConfirm(null);
    try {
      const c = await refreshClientDetail(id);
      if (!c) return;
      const mapped = {
        id: c.id,
        full_name: c.full_name || "",
        dni_cuit: c.dni_cuit || "",
        phone: c.phone || "",
        whatsapp: c.whatsapp || "",
        email: c.email || "",
        address: c.address || "",
        client_type: c.client_type || "propietario",
        notes: c.notes || "",
      };
      setInitialSnapshot(JSON.stringify(mapped));
      setForm(mapped);
      setLinkedProps(Array.isArray(c.properties) ? c.properties : []);
      setPendingProps([]);
      resetLinkInputs();
      setMode("form");
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo abrir la ficha",
        message: err.message || "Error abriendo cliente.",
      });
    } finally {
      setOpeningId(null);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      full_name: form.full_name.trim(),
      dni_cuit: form.dni_cuit.trim(),
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      client_type: form.client_type,
      notes: form.notes.trim(),
    };

    try {
      const isEdit = Boolean(form.id);
      const url = isEdit
        ? `/api/admin/proxy/admin/clients/${form.id}`
        : "/api/admin/proxy/admin/clients";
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
        throw new Error(data?.error || "No se pudo guardar el registro");
      }

      const savedClient = data.data;

      if (!isEdit && pendingProps.length > 0) {
        const failedLinks = [];
        for (let i = 0; i < pendingProps.length; i += 1) {
          const pp = pendingProps[i];
          const linkRes = await fetch(
            `/api/admin/proxy/admin/properties/${pp.property_id}/clients`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                client_id: Number(savedClient.id),
                role: pp.role,
                ownership_pct: pp.ownership_pct,
                is_primary: i === 0,
              }),
            }
          );
          if (linkRes.status === 401) {
            onAuthExpired?.();
            return;
          }
          if (!linkRes.ok) {
            failedLinks.push(pp.code || `ID ${pp.property_id}`);
          }
        }
        onPropertiesChanged?.();
        if (failedLinks.length > 0) {
          onNotify?.({
            type: "error",
            title: "Algunas asignaciones fallaron",
            message: `Contacto guardado, pero no se pudo vincular: ${failedLinks.join(", ")}.`,
          });
        }
      }

      const nextForm = { ...form, id: savedClient.id };
      setInitialSnapshot(JSON.stringify(nextForm));
      setForm(nextForm);
      setClients((prev) => {
        const exists = prev.some((c) => c.id === savedClient.id);
        const nextList = exists
          ? prev.map((c) => (c.id === savedClient.id ? savedClient : c))
          : [savedClient, ...prev];
        onCountsChange?.({ propietarios: nextList.length });
        return nextList;
      });
      onNotify?.({
        type: "success",
        title: isEdit ? "Propietario actualizado" : "Propietario registrado",
        message: `${savedClient.full_name} guardado correctamente.`,
      });
      loadClients();
      setMode("list");
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo guardar",
        message: err.message || "Error guardando cliente.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAssignProperty = async () => {
    if (!linkPropId) return;
    const selectedProp = properties.find((p) => String(p.id) === String(linkPropId));
    if (!selectedProp) return;

    if (!form.id) {
      const exists = pendingProps.some(
        (p) => Number(p.property_id) === Number(selectedProp.id) && p.role === linkRole
      );
      if (exists) {
        onNotify?.({
          type: "info",
          title: "Ya asignado",
          message: `${selectedProp.code} ya está en la lista con ese rol.`,
        });
        return;
      }
      setPendingProps((prev) => [
        ...prev,
        {
          property_id: selectedProp.id,
          code: selectedProp.code,
          title: selectedProp.title,
          status: selectedProp.status,
          role: linkRole,
          ownership_pct: toOptFloat(linkPct),
        },
      ]);
      setLinkPropId("");
      onNotify?.({
        type: "info",
        title: "Pre-asignado",
        message: `${selectedProp.code} se vinculará al guardar el propietario.`,
      });
      return;
    }

    const alreadyLinked = linkedProps.some(
      (p) => Number(p.property_id) === Number(selectedProp.id) && p.role === linkRole
    );
    if (alreadyLinked) {
      onNotify?.({
        type: "info",
        title: "Ya asignado",
        message: `${selectedProp.code} ya figura vinculado con ese rol.`,
      });
      return;
    }

    const previousLinked = linkedProps;
    const optimisticEntry = {
      property_id: selectedProp.id,
      code: selectedProp.code,
      title: selectedProp.title,
      status: selectedProp.status,
      role: linkRole,
      ownership_pct: toOptFloat(linkPct),
    };
    setLinkedProps((prev) => [...prev, optimisticEntry]);
    setLinkPropId("");
    setLinkingProp(true);

    try {
      const res = await fetch(`/api/admin/proxy/admin/properties/${selectedProp.id}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: Number(form.id),
          role: linkRole,
          ownership_pct: toOptFloat(linkPct),
          is_primary: previousLinked.length === 0,
        }),
      });
      if (res.status === 401) {
        setLinkedProps(previousLinked);
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo asignar el inmueble");
      }

      onPropertiesChanged?.();
      onNotify?.({
        type: "success",
        title: "Inmueble asignado",
        message: `${selectedProp.code} · ${selectedProp.title} quedó vinculado.`,
      });

      refreshClientDetail(form.id)
        .then((detail) => {
          if (detail) {
            setLinkedProps(Array.isArray(detail.properties) ? detail.properties : []);
          }
        })
        .catch(() => null);
    } catch (err) {
      setLinkedProps(previousLinked);
      onNotify?.({
        type: "error",
        title: "Error asignando inmueble",
        message: err.message || "Intentá nuevamente.",
      });
    } finally {
      setLinkingProp(false);
    }
  };

  const handleDetachProperty = async (propertyId, role) => {
    if (!form.id) {
      setPendingProps((prev) =>
        prev.filter((p) => !(Number(p.property_id) === Number(propertyId) && p.role === role))
      );
      return;
    }

    const previousLinked = linkedProps;
    setLinkedProps((prev) =>
      prev.filter((p) => !(Number(p.property_id) === Number(propertyId) && p.role === role))
    );
    const key = `${propertyId}-${role}`;
    setDetachingKey(key);
    try {
      const qs = role ? `?role=${encodeURIComponent(role)}` : "";
      const res = await fetch(
        `/api/admin/proxy/admin/properties/${propertyId}/clients/${form.id}${qs}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        setLinkedProps(previousLinked);
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo desvincular el inmueble");
      }
      onPropertiesChanged?.();
      onNotify?.({
        type: "success",
        title: "Vínculo removido",
        message: "El inmueble fue desvinculado de este propietario.",
      });
    } catch (err) {
      setLinkedProps(previousLinked);
      onNotify?.({
        type: "error",
        title: "Error desvinculando",
        message: err.message || "Intentá nuevamente.",
      });
    } finally {
      setDetachingKey(null);
    }
  };

  const handleDelete = async (client) => {
    const previousClients = clients;
    const optimisticList = clients.filter((c) => c.id !== client.id);
    setClients(optimisticList);
    onCountsChange?.({ propietarios: optimisticList.length });
    setPendingConfirm(null);

    try {
      const res = await fetch(`/api/admin/proxy/admin/clients/${client.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setClients(previousClients);
        onCountsChange?.({ propietarios: previousClients.length });
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar el registro");
      }
      onPropertiesChanged?.();
      onNotify?.({
        type: "success",
        title: "Registro eliminado",
        message: `${client.full_name} fue eliminado.`,
      });
    } catch (err) {
      setClients(previousClients);
      onCountsChange?.({ propietarios: previousClients.length });
      onNotify?.({
        type: "error",
        title: "Error eliminando registro",
        message: err.message || "Se restauró el contacto en la cartera.",
      });
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";
  const activePropertiesList = form.id ? linkedProps : pendingProps;

  return (
    <div className="space-y-6">
      {mode === "list" ? (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-5 border-b border-[#D5D0C5]">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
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
                  aria-label="Buscar por nombre, DNI/CUIT, teléfono o email"
                  placeholder="Buscar por nombre, DNI/CUIT, teléfono o email"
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
                value={clientTypeFilter}
                onChange={(e) => setClientTypeFilter(e.target.value)}
                aria-label="Filtrar por tipo de contacto"
                className="h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              >
                <option value="todos">Todos los tipos</option>
                {CLIENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setClientTypeFilter("todos");
                  }}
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
                title="Actualizar propietarios"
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
                <span>Nuevo propietario / cliente</span>
              </button>
            </div>
          </div>

          <p role="status" className="text-sm text-[#5A5852] tabular-nums">
            {loading ? "Cargando propietarios..." : `${filteredClients.length} de ${clients.length} propietarios`}
          </p>
          {loading ? (
            <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="p-4 space-y-2 animate-pulse">
                  <div className="h-3 w-32 bg-[#ECE8DF]" />
                  <div className="h-4 w-56 bg-[#ECE8DF]" />
                  <div className="h-3 w-64 bg-[#ECE8DF]" />
                </div>
              ))}
            </div>
          ) : loadError && clients.length === 0 ? (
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
          ) : filteredClients.length === 0 ? (
            <div className="p-10 border border-[#D5D0C5] bg-white text-center space-y-3">
              <PiUsersLight className="w-8 h-8 mx-auto text-[#5A5852]" />
              <div className="space-y-1">
                <p className="text-base font-serif font-medium text-[#121312]">
                  {clients.length === 0
                    ? "Todavía no registraste propietarios o clientes"
                    : "No se encontraron propietarios o clientes"}
                </p>
                <p className="text-xs text-[#5A5852]">
                  {clients.length === 0
                    ? "Creá tu primer contacto y asignale inmuebles de tu cartera."
                    : "Probá limpiando los filtros o buscando por otro dato."}
                </p>
              </div>
              <div className="pt-1 flex justify-center gap-2">
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setClientTypeFilter("todos");
                    }}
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
                    <span>Nuevo propietario</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {filteredClients.map((c) => {
                const isOpening = openingId === c.id;
                const waHref = buildDirectWhatsAppHref(c.whatsapp || c.phone);
                const telDigits = String(c.phone || "").replace(/[^\d+]/g, "");

                return (
                  <div
                    key={c.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F4F1EA]/50 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A5852] tabular-nums">
                        <span className="px-2 py-0.5 bg-[#ECE8DF] border border-[#D5D0C5] text-[#121312] font-medium capitalize">
                          {c.client_type}
                        </span>
                        {c.dni_cuit && <span>DNI/CUIT: {c.dni_cuit}</span>}
                      </div>
                      <h3 className="text-xl font-serif font-medium text-[#121312] line-clamp-2 break-words">
                        {c.full_name}
                      </h3>
                      <p className="text-xs text-[#5A5852] tabular-nums">
                        Tel: {c.phone}
                        {c.whatsapp ? ` · WA: ${c.whatsapp}` : ""}
                        {c.email ? ` · ${c.email}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {telDigits && (
                        <a
                          href={`tel:${telDigits}`}
                          title={`Llamar a ${c.full_name}`}
                          className="h-9 px-2.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs text-[#5A5852] hover:text-[#121312] inline-flex items-center transition-colors"
                          aria-label={`Llamar a ${c.full_name}`}
                        >
                          <PiPhoneLight className="w-4 h-4" />
                        </a>
                      )}
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Escribir por WhatsApp a ${c.full_name}`}
                          className="h-9 px-2.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs text-[#5A5852] hover:text-[#121312] inline-flex items-center transition-colors"
                          aria-label={`WhatsApp a ${c.full_name}`}
                        >
                          <PiWhatsappLogoLight className="w-4 h-4" />
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={isOpening}
                        onClick={() => handleOpenEdit(c.id)}
                        className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-60 text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PiPencilSimpleLight className="w-3.5 h-3.5" />
                        <span>{isOpening ? "Abriendo..." : "Editar"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPendingConfirm({ type: "delete-client", client: c })}
                        className="h-9 w-9 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs text-[#5A5852] inline-flex items-center justify-center cursor-pointer transition-colors"
                        aria-label={`Eliminar ${c.full_name}`}
                        title="Eliminar contacto"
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
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D5D0C5]">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A80038]">
                {form.id ? "Ficha de contacto" : "Alta de contacto"}
              </p>
              <h2 className="text-2xl font-serif font-medium text-[#121312]">
                {form.id ? form.full_name || "Editar propietario / cliente" : "Nuevo propietario / cliente"}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSave}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                  e.preventDefault();
                  if (!saving) {
                    e.currentTarget.requestSubmit();
                  }
                }
              }}
              className="lg:col-span-7 border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="cli-name" className={labelClass}>
                    Nombre y apellido *
                  </label>
                  <input
                    id="cli-name"
                    type="text"
                    required
                    autoFocus={!form.id}
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cli-type" className={labelClass}>
                    Tipo *
                  </label>
                  <select
                    id="cli-type"
                    value={form.client_type}
                    onChange={(e) => setForm({ ...form, client_type: e.target.value })}
                    className={inputClass}
                  >
                    {CLIENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cli-dni" className={labelClass}>
                    DNI / CUIT
                  </label>
                  <input
                    id="cli-dni"
                    type="text"
                    value={form.dni_cuit}
                    onChange={(e) => setForm({ ...form, dni_cuit: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cli-phone" className={labelClass}>
                    Teléfono *
                  </label>
                  <input
                    id="cli-phone"
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cli-wa" className={labelClass}>
                    WhatsApp
                  </label>
                  <input
                    id="cli-wa"
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cli-email" className={labelClass}>
                    Email
                  </label>
                  <input
                    id="cli-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="cli-address" className={labelClass}>
                    Domicilio
                  </label>
                  <input
                    id="cli-address"
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cli-notes" className={labelClass}>
                  Notas internas
                </label>
                <textarea
                  id="cli-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full p-3 rounded-none border border-[#D5D0C5] bg-[#F4F1EA] text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
                />
              </div>

              <div className="sticky bottom-0 z-30 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#F4F1EA] border-t border-[#D5D0C5] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#5A5852]">
                  {form.id ? `Editando ${form.full_name || "contacto"}` : "Nuevo propietario / cliente"}
                  {isDirty ? " · Cambios sin guardar" : ""}
                  {" · Enter guarda · Ctrl+S"}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => (onRequestExit ? onRequestExit() : setMode("list"))}
                    className="h-10 px-5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-10 px-6 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    {saving ? "Guardando..." : form.id ? "Guardar cambios" : "Registrar"}
                  </button>
                </div>
              </div>
            </form>

            <div className="lg:col-span-5 border border-[#D5D0C5] bg-white p-5 space-y-5">
              <div className="space-y-1">
                <h3 className="text-lg font-serif font-medium text-[#121312] flex items-center gap-2">
                  <PiBuildingsLight className="w-5 h-5 text-[#A80038]" />
                  <span>Inmuebles asignados ({activePropertiesList.length})</span>
                </h3>
                <p className="text-xs text-[#5A5852]">
                  {form.id
                    ? "Asigná o quitá inmuebles vinculados a esta persona."
                    : "Podés pre-asignar inmuebles; se vincularán automáticamente al registrar."}
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAssignProperty();
                }}
                className="space-y-3 p-4 border border-[#D5D0C5] bg-[#F4F1EA]"
              >
                <div>
                  <label htmlFor="cli-assign-prop" className={labelClass}>
                    Seleccionar inmueble
                  </label>
                  <select
                    id="cli-assign-prop"
                    value={linkPropId}
                    onChange={(e) => setLinkPropId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Elegir propiedad...</option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cli-assign-role" className={labelClass}>
                      Rol
                    </label>
                    <select
                      id="cli-assign-role"
                      value={linkRole}
                      onChange={(e) => setLinkRole(e.target.value)}
                      className={inputClass}
                    >
                      {PROPERTY_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cli-assign-pct" className={labelClass}>
                      Porcentaje (%)
                    </label>
                    <input
                      id="cli-assign-pct"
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
                  disabled={!linkPropId || linkingProp}
                  className="w-full h-9 px-4 rounded-none bg-[#121312] hover:bg-[#A80038] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <PiLinkLight className="w-4 h-4" />
                  <span>{linkingProp ? "Asignando..." : "Asignar inmueble"}</span>
                </button>
              </form>

              {activePropertiesList.length === 0 ? (
                <p className="text-xs text-[#5A5852]">
                  Todavía no tiene inmuebles asignados.
                </p>
              ) : (
                <div className="divide-y divide-[#D5D0C5] border border-[#D5D0C5]">
                  {activePropertiesList.map((p) => {
                    const key = `${p.property_id}-${p.role}`;
                    return (
                      <div
                        key={key}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-[#121312] truncate">
                            {p.code} · {p.title}
                          </p>
                          <p className="text-[#5A5852] capitalize tabular-nums">
                            {p.role}
                            {p.ownership_pct ? ` · ${p.ownership_pct}%` : ""}
                            {p.status ? ` · ${p.status}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={detachingKey === key}
                          onClick={() => {
                            if (!form.id) {
                              handleDetachProperty(p.property_id, p.role);
                              return;
                            }
                            setPendingConfirm({
                              type: "detach-property",
                              propertyId: p.property_id,
                              role: p.role,
                              code: p.code,
                              title: p.title,
                            });
                          }}
                          className="h-8 px-2.5 border border-[#D5D0C5] hover:border-[#A80038] hover:text-[#A80038] disabled:opacity-50 text-[#5A5852] inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <PiTrashLight className="w-3.5 h-3.5" />
                          <span>{detachingKey === key ? "Quitando..." : "Quitar"}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(pendingConfirm)}
        variant="danger"
        title={
          pendingConfirm?.type === "delete-client"
            ? `Eliminar a ${pendingConfirm.client?.full_name || "contacto"}`
            : pendingConfirm?.type === "detach-property"
            ? `Desvincular ${pendingConfirm.code || "inmueble"}`
            : "Confirmar acción"
        }
        description={
          pendingConfirm?.type === "delete-client"
            ? "Se eliminará esta persona de tu cartera junto con sus vínculos asociados."
            : pendingConfirm?.type === "detach-property"
            ? `Se quitará "${pendingConfirm.code || ""} · ${pendingConfirm.title || ""}" (${pendingConfirm.role || ""}) de este propietario.`
            : ""
        }
        confirmLabel={
          pendingConfirm?.type === "detach-property" ? "Desvincular" : "Eliminar"
        }
        cancelLabel="Cancelar"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const action = pendingConfirm;
          setPendingConfirm(null);
          if (!action) return;
          if (action.type === "delete-client" && action.client) {
            handleDelete(action.client);
          } else if (action.type === "detach-property" && action.propertyId != null) {
            handleDetachProperty(action.propertyId, action.role);
          }
        }}
      />
    </div>
  );
}
