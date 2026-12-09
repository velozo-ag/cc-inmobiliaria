"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PiArrowLeftLight,
  PiArrowsClockwiseLight,
  PiBuildingsLight,
  PiMagnifyingGlassLight,
  PiPencilSimpleLight,
  PiPlusLight,
  PiTrashLight,
  PiUsersLight,
} from "react-icons/pi";

const CLIENT_TYPES = [
  { value: "propietario", label: "Propietario" },
  { value: "inquilino", label: "Inquilino" },
  { value: "comprador", label: "Comprador" },
  { value: "garante", label: "Garante" },
  { value: "mixto", label: "Mixto" },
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

export default function ClientsTab({ onAuthExpired, onNotify, refreshKey = 0 }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  const [mode, setMode] = useState("list");
  const [form, setForm] = useState(emptyClientForm);
  const [linkedProps, setLinkedProps] = useState([]);
  const [saving, setSaving] = useState(false);
  const [openingId, setOpeningId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadClients = useCallback(
    async ({ silent = false, showToast = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadError("");

      try {
        const res = await fetch("/api/admin/proxy/admin/clients?limit=100", {
          cache: "no-store",
        });
        if (res.status === 401) {
          onAuthExpired?.();
          return;
        }
        const payload = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(payload?.error || "No se pudo cargar la lista de propietarios");
        }
        setClients(Array.isArray(payload?.data) ? payload.data : []);
        if (showToast) {
          onNotify?.({
            type: "info",
            title: "Propietarios actualizados",
            message: "Se sincronizo el listado de contactos.",
          });
        }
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
    [onAuthExpired, onNotify]
  );

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    if (refreshKey > 0) {
      loadClients({ silent: true });
    }
  }, [refreshKey, loadClients]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.dni_cuit || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
    );
  }, [clients, search]);

  const handleOpenCreate = () => {
    setForm(emptyClientForm());
    setLinkedProps([]);
    setConfirmDeleteId(null);
    setMode("form");
  };

  const handleOpenEdit = async (id) => {
    setOpeningId(id);
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/admin/proxy/admin/clients/${id}`, { cache: "no-store" });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo cargar el detalle");
      }
      const c = payload.data;
      setForm({
        id: c.id,
        full_name: c.full_name || "",
        dni_cuit: c.dni_cuit || "",
        phone: c.phone || "",
        whatsapp: c.whatsapp || "",
        email: c.email || "",
        address: c.address || "",
        client_type: c.client_type || "propietario",
        notes: c.notes || "",
      });
      setLinkedProps(Array.isArray(c.properties) ? c.properties : []);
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

      setForm((prev) => ({ ...prev, id: data.data.id }));
      onNotify?.({
        type: "success",
        title: isEdit ? "Propietario actualizado" : "Propietario registrado",
        message: `${data.data.full_name} guardado correctamente.`,
      });
      await loadClients({ silent: true });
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

  const handleDelete = async (client) => {
    setDeletingId(client.id);
    try {
      const res = await fetch(`/api/admin/proxy/admin/clients/${client.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return;
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "No se pudo eliminar el registro");
      }
      setClients((prev) => prev.filter((c) => c.id !== client.id));
      setConfirmDeleteId(null);
      onNotify?.({
        type: "success",
        title: "Registro eliminado",
        message: `${client.full_name} fue eliminado.`,
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error eliminando registro",
        message: err.message || "No se pudo completar la baja.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] placeholder:text-[#5A5852]/60 focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  return (
    <div className="space-y-6">
      {mode === "list" ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#D5D0C5]">
            <div className="relative flex-1 max-w-md">
              <PiMagnifyingGlassLight className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A5852]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, DNI/CUIT, telefono o email"
                className="w-full h-10 pl-9 pr-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] focus:outline-none focus:border-[#A80038]"
              />
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={refreshing}
                onClick={() => loadClients({ silent: true, showToast: true })}
                className="h-10 px-3.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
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
                className="h-10 px-5 rounded-none bg-[#A80038] hover:bg-[#7F002A] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <PiPlusLight className="w-4 h-4" />
                <span>Nuevo propietario / cliente</span>
              </button>
            </div>
          </div>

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
                onClick={() => loadClients()}
                className="h-9 px-4 bg-[#A80038] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="p-8 border border-[#D5D0C5] bg-white text-center space-y-2">
              <PiUsersLight className="w-7 h-7 mx-auto text-[#5A5852]" />
              <p className="text-base font-serif font-medium text-[#121312]">
                No se encontraron propietarios o clientes
              </p>
            </div>
          ) : (
            <div className="border border-[#D5D0C5] bg-white divide-y divide-[#D5D0C5]">
              {filteredClients.map((c) => {
                const isOpening = openingId === c.id;
                const isConfirmDelete = confirmDeleteId === c.id;
                const isDeleting = deletingId === c.id;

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
                      <h3 className="text-base font-serif font-medium text-[#121312] truncate">
                        {c.full_name}
                      </h3>
                      <p className="text-xs text-[#5A5852] tabular-nums">
                        Tel: {c.phone}
                        {c.whatsapp ? ` · WA: ${c.whatsapp}` : ""}
                        {c.email ? ` · ${c.email}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isOpening}
                        onClick={() => handleOpenEdit(c.id)}
                        className="h-9 px-3 rounded-none border border-[#D5D0C5] bg-white hover:border-[#121312] disabled:opacity-60 text-xs font-medium text-[#121312] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <PiPencilSimpleLight className="w-3.5 h-3.5" />
                        <span>{isOpening ? "Abriendo..." : "Ver / Editar"}</span>
                      </button>

                      {isConfirmDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(c)}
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
                          onClick={() => setConfirmDeleteId(c.id)}
                          className="h-9 px-2.5 rounded-none border border-[#D5D0C5] bg-white hover:border-[#A80038] hover:text-[#A80038] text-xs text-[#5A5852] inline-flex items-center cursor-pointer"
                          aria-label={`Eliminar ${c.full_name}`}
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
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D5D0C5]">
            <button
              type="button"
              onClick={() => setMode("list")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#121312] hover:text-[#A80038] cursor-pointer"
            >
              <PiArrowLeftLight className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>
            <h2 className="text-xl font-serif font-medium text-[#121312]">
              {form.id ? "Editar propietario / cliente" : "Nuevo propietario / cliente"}
            </h2>
          </div>

          <form
            onSubmit={handleSave}
            className="border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="cli-name" className={labelClass}>
                  Nombre y apellido *
                </label>
                <input
                  id="cli-name"
                  type="text"
                  required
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
                  Telefono *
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

              <div className="sm:col-span-2">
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

            <div className="sticky bottom-0 z-30 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#F4F1EA]/95 backdrop-blur-sm border-t border-[#D5D0C5] shadow-[0_-4px_14px_rgba(18,19,18,0.06)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5A5852]">
                {form.id ? `Editando ${form.full_name || "contacto"}` : "Nuevo propietario / cliente"}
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
                  {saving ? "Guardando..." : form.id ? "Guardar cambios" : "Registrar"}
                </button>
              </div>
            </div>
          </form>

          {form.id && (
            <div className="border border-[#D5D0C5] bg-white p-5 space-y-3">
              <h3 className="text-lg font-serif font-medium text-[#121312] flex items-center gap-2">
                <PiBuildingsLight className="w-5 h-5 text-[#A80038]" />
                <span>Inmuebles vinculados ({linkedProps.length})</span>
              </h3>
              {linkedProps.length === 0 ? (
                <p className="text-xs text-[#5A5852]">No tiene inmuebles asociados.</p>
              ) : (
                <div className="divide-y divide-[#D5D0C5] border border-[#D5D0C5]">
                  {linkedProps.map((p) => (
                    <div
                      key={`${p.property_id}-${p.role}`}
                      className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-[#121312]">
                        {p.code} · {p.title}
                      </span>
                      <span className="text-[#5A5852] capitalize tabular-nums">
                        {p.role}
                        {p.ownership_pct ? ` (${p.ownership_pct}%)` : ""} · {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
