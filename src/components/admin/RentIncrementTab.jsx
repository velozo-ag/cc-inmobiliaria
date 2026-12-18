"use client";

import { useCallback, useEffect, useState } from "react";
import {
  PiArrowsClockwiseLight,
  PiBuildingsLight,
  PiCalculatorLight,
  PiCheckCircleLight,
  PiCheckLight,
  PiCopySimpleLight,
  PiWarningCircleLight,
} from "react-icons/pi";

function getIsoDateOffset(monthsDelta = 0) {
  const now = new Date();
  now.setMonth(now.getMonth() + monthsDelta);
  return now.toISOString().slice(0, 10);
}

function formatAmount(value, currency = "ARS") {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  const formatted = num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === "USD" ? `USD ${formatted}` : `$ ${formatted}`;
}

function formatPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return `${num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export default function RentIncrementTab({ onAuthExpired, onNotify }) {
  const [mode, setMode] = useState("index");
  const [rentalProps, setRentalProps] = useState([]);
  const [selectedPropId, setSelectedPropId] = useState("");
  const [currency, setCurrency] = useState("ARS");

  const [baseAmount, setBaseAmount] = useState("");
  const [expensesAmount, setExpensesAmount] = useState("0");
  const [periods, setPeriods] = useState("4");
  const [percentage, setPercentage] = useState("");

  const [indexName, setIndexName] = useState("ICL");
  const [fromDate, setFromDate] = useState(() => getIsoDateOffset(-3));
  const [toDate, setToDate] = useState(() => getIsoDateOffset(0));

  const [fetchingOfficial, setFetchingOfficial] = useState(false);
  const [officialMeta, setOfficialMeta] = useState(null);
  const [officialError, setOfficialError] = useState("");

  const [calculating, setCalculating] = useState(false);
  const [result, setResult] = useState(null);
  const [calcError, setCalcError] = useState("");
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    let active = true;
    const loadRentalProperties = async () => {
      try {
        const res = await fetch("/api/admin/proxy/admin/properties?limit=100", {
          cache: "no-store",
        });
        if (res.status === 401) {
          onAuthExpired?.();
          return;
        }
        const payload = await res.json().catch(() => null);
        if (!res.ok || !Array.isArray(payload?.data) || !active) return;

        const rentals = payload.data.filter(
          (p) => p.for_rent && Number(p.rent_price) > 0
        );
        setRentalProps(rentals);

        if (rentals.length > 0) {
          const preferred =
            rentals.find((p) => (p.rent_currency || "ARS") === "ARS") || rentals[0];
          setSelectedPropId(String(preferred.id));
          setBaseAmount(String(preferred.rent_price));
          setExpensesAmount(
            preferred.expenses_amount != null ? String(preferred.expenses_amount) : "0"
          );
          setCurrency(preferred.rent_currency || "ARS");
        }
      } catch {
        // ignore silent prefill failure
      }
    };

    loadRentalProperties();
    return () => {
      active = false;
    };
  }, [onAuthExpired]);

  const fetchOfficialIndex = useCallback(async () => {
    if (!fromDate || !toDate) return null;
    if (fromDate > toDate) {
      setOfficialMeta(null);
      setOfficialError("La fecha inicial no puede ser posterior a la fecha final.");
      return null;
    }

    setFetchingOfficial(true);
    setOfficialError("");

    try {
      const qs = new URLSearchParams({
        type: indexName.toLowerCase(),
        from: fromDate,
        to: toDate,
      });
      const res = await fetch(`/api/admin/indices?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        onAuthExpired?.();
        return null;
      }
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo consultar el índice oficial");
      }

      setOfficialMeta(payload.data);
      return payload.data;
    } catch (err) {
      setOfficialMeta(null);
      setOfficialError(err.message || "Error consultando el servicio oficial.");
      return null;
    } finally {
      setFetchingOfficial(false);
    }
  }, [indexName, fromDate, toDate, onAuthExpired]);

  useEffect(() => {
    if (mode !== "index") return undefined;
    const timer = window.setTimeout(() => {
      fetchOfficialIndex();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [mode, fetchOfficialIndex]);

  const runCalculation = useCallback(
    async ({ showToast = false } = {}) => {
      const baseNum = Number(baseAmount);
      if (!Number.isFinite(baseNum) || baseNum <= 0) {
        setCalcError("");
        setResult(null);
        return;
      }

      if (mode === "index") {
        if (!officialMeta?.initial_index || !officialMeta?.current_index) {
          setCalcError("");
          setResult(null);
          return;
        }
      } else {
        const pctNum = Number(percentage);
        if (!Number.isFinite(pctNum) || percentage === "") {
          setCalcError("");
          setResult(null);
          return;
        }
      }

      setCalculating(true);
      setCalcError("");

      const payload = {
        mode,
        base_amount: baseNum,
        expenses_amount: Math.max(0, Number(expensesAmount) || 0),
        periods: Math.max(1, parseInt(periods, 10) || 1),
        ...(mode === "percentage"
          ? {
              percentage: Number(percentage) || 0,
            }
          : {
              initial_index: Number(officialMeta.initial_index),
              current_index: Number(officialMeta.current_index),
            }),
      };

      try {
        const res = await fetch("/api/admin/proxy/tools/rent-increment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.status === 401) {
          onAuthExpired?.();
          return;
        }

        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "No se pudo calcular el incremento");
        }

        setResult(data?.data || data);
        setCalcError("");
        setCopiedSummary(false);
        if (showToast) {
          onNotify?.({
            type: "success",
            title: "Cálculo actualizado",
            message:
              mode === "index"
                ? `Ajuste calculado con ${officialMeta?.type || indexName} oficial (+${officialMeta?.variation_pct ?? 0}%).`
                : "Ajuste por porcentaje fijo calculado.",
          });
        }
      } catch (err) {
        setResult(null);
        setCalcError(err.message || "Revisá los datos ingresados.");
        if (showToast) {
          onNotify?.({
            type: "error",
            title: "Error en cálculo",
            message: err.message || "Revisá los datos ingresados.",
          });
        }
      } finally {
        setCalculating(false);
      }
    },
    [baseAmount, expensesAmount, periods, mode, percentage, officialMeta, indexName, onAuthExpired, onNotify]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      runCalculation({ showToast: false });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [runCalculation]);

  const handleSelectProperty = (propId) => {
    setSelectedPropId(propId);
    if (!propId) return;
    const found = rentalProps.find((p) => String(p.id) === String(propId));
    if (!found) return;
    setBaseAmount(found.rent_price != null ? String(found.rent_price) : "");
    setExpensesAmount(found.expenses_amount != null ? String(found.expenses_amount) : "0");
    setCurrency(found.rent_currency || "ARS");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runCalculation({ showToast: true });
  };

  const selectedProp = rentalProps.find((p) => String(p.id) === String(selectedPropId));

  const newRent =
    result?.new_amount ?? result?.new_rent ?? result?.updated_amount ?? result?.next_rent ?? null;
  const difference =
    result?.difference ?? result?.increment_amount ?? result?.delta_amount ?? null;
  const appliedPct =
    result?.increment_pct ?? result?.percentage ?? result?.applied_percentage ?? null;
  const totalWithExpenses =
    result?.total_with_expenses ?? result?.total_amount ?? null;
  const projectionRows = Array.isArray(result?.projection)
    ? result.projection
    : Array.isArray(result?.schedule)
    ? result.schedule
    : Array.isArray(result?.periods)
    ? result.periods
    : [];

  const handleCopySummary = async () => {
    if (!result) return;
    const summaryLines = [
      "Actualización de alquiler - CC Inmobiliaria",
      ...(selectedProp ? [`Inmueble: ${selectedProp.title}`] : []),
      `Alquiler base: ${formatAmount(baseAmount, currency)}`,
      mode === "index" && officialMeta
        ? `Índice aplicado: ${officialMeta.type} oficial (${officialMeta.initial_date} a ${officialMeta.current_date}, ${formatPct(
            appliedPct ?? officialMeta.variation_pct
          )})`
        : `Variación contractual: ${formatPct(appliedPct ?? percentage)}`,
      `Nuevo alquiler: ${formatAmount(newRent, currency)} (+ ${formatAmount(difference, currency)})`,
    ];
    if (Number(expensesAmount) > 0) {
      summaryLines.push(`Expensas: ${formatAmount(expensesAmount, currency)}`);
      summaryLines.push(`Total con expensas: ${formatAmount(totalWithExpenses, currency)}`);
    }
    try {
      await navigator.clipboard.writeText(summaryLines.join("\n"));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
      onNotify?.({
        type: "success",
        title: "Resumen copiado",
        message: "Listo para pegar en WhatsApp o enviar al propietario.",
      });
    } catch {
      onNotify?.({
        type: "error",
        title: "No se pudo copiar",
        message: "Tu navegador bloqueó el portapapeles.",
      });
    }
  };

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] tabular-nums focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5"
      >
        <div className="space-y-1 pb-4 border-b border-[#D5D0C5]">
          <h2 className="text-xl font-serif font-medium text-[#121312] flex items-center gap-2">
            <PiCalculatorLight className="w-5 h-5 text-[#A80038]" />
            <span>Datos del contrato</span>
          </h2>
          <p className="text-xs text-[#5A5852]">
            Elegí un inmueble o ingresá el alquiler. Podés usar el ICL del BCRA, el IPC del INDEC o un porcentaje propio.
          </p>
        </div>

        <div className="space-y-1.5">
          <span className={labelClass}>Base de actualización</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={mode === "index"}
              onClick={() => setMode("index")}
              className={`h-10 text-xs font-medium border cursor-pointer transition-colors ${
                mode === "index"
                  ? "bg-[#121312] text-white border-[#121312]"
                  : "bg-[#F4F1EA] text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
              }`}
            >
              Índice oficial (ICL / IPC)
            </button>
            <button
              type="button"
              aria-pressed={mode === "percentage"}
              onClick={() => setMode("percentage")}
              className={`h-10 text-xs font-medium border cursor-pointer transition-colors ${
                mode === "percentage"
                  ? "bg-[#121312] text-white border-[#121312]"
                  : "bg-[#F4F1EA] text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
              }`}
            >
              Porcentaje contractual
            </button>
          </div>
        </div>

        {rentalProps.length > 0 && (
          <div className="p-3.5 border border-[#D5D0C5] bg-[#F4F1EA]/70 space-y-1.5">
            <label htmlFor="rent-prop-select" className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <PiBuildingsLight className="w-3.5 h-3.5 text-[#A80038]" />
                <span>Cargar desde inmueble en alquiler</span>
              </span>
            </label>
            <select
              id="rent-prop-select"
              value={selectedPropId}
              onChange={(e) => handleSelectProperty(e.target.value)}
              className={inputClass}
            >
              <option value="">Ingreso manual...</option>
              {rentalProps.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.title} ({formatAmount(p.rent_price, p.rent_currency || "ARS")})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label htmlFor="rent-base" className={labelClass}>
              Alquiler base ({currency}) *
            </label>
            <input
              id="rent-base"
              type="number"
              min="1"
              step="any"
              required
              value={baseAmount}
              onChange={(e) => {
                setSelectedPropId("");
                setBaseAmount(e.target.value);
              }}
              placeholder="Ej: 450000"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="rent-expenses" className={labelClass}>
              Expensas ({currency})
            </label>
            <input
              id="rent-expenses"
              type="number"
              min="0"
              step="any"
              value={expensesAmount}
              onChange={(e) => setExpensesAmount(e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-3">
            <label htmlFor="rent-currency" className={labelClass}>
              Moneda
            </label>
            <select
              id="rent-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputClass}
            >
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        {mode === "index" ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rent-idx-name" className={labelClass}>
                  Índice oficial
                </label>
                <select
                  id="rent-idx-name"
                  value={indexName}
                  onChange={(e) => {
                    setIndexName(e.target.value);
                    setOfficialMeta(null);
                  }}
                  className={inputClass}
                >
                  <option value="ICL">ICL (BCRA oficial)</option>
                  <option value="IPC">IPC (INDEC oficial)</option>
                </select>
              </div>
              <div>
                <label htmlFor="rent-periods-idx" className={labelClass}>
                  Períodos a proyectar
                </label>
                <input
                  id="rent-periods-idx"
                  type="number"
                  min="1"
                  max="24"
                  required
                  value={periods}
                  onChange={(e) => setPeriods(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rent-from-date" className={labelClass}>
                  Fecha inicio / último ajuste
                </label>
                <input
                  id="rent-from-date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="rent-to-date" className={labelClass}>
                  Fecha de actualización
                </label>
                <input
                  id="rent-to-date"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="p-3.5 border border-[#D5D0C5] bg-[#F4F1EA] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#121312]">
                  Serie oficial en vivo ({indexName})
                </span>
                <button
                  type="button"
                  disabled={fetchingOfficial}
                  onClick={fetchOfficialIndex}
                  className="text-[11px] font-medium text-[#A80038] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <PiArrowsClockwiseLight
                    className={`w-3.5 h-3.5 ${fetchingOfficial ? "animate-spin" : ""}`}
                  />
                  <span>{fetchingOfficial ? "Consultando..." : "Actualizar"}</span>
                </button>
              </div>

              {fetchingOfficial && !officialMeta ? (
                <p className="text-xs text-[#5A5852]">
                  Consultando valores oficiales reales en {indexName === "ICL" ? "BCRA" : "INDEC"}...
                </p>
              ) : officialError ? (
                <div className="flex items-start gap-2 text-xs text-[#7F002A]">
                  <PiWarningCircleLight className="w-4 h-4 shrink-0 mt-0.5 text-[#A80038]" />
                  <span>{officialError}</span>
                </div>
              ) : officialMeta ? (
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-center gap-1.5 text-[#121312] font-medium">
                    <PiCheckCircleLight className="w-4 h-4 text-[#A80038] shrink-0" />
                    <span>{officialMeta.source}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="p-2 bg-white border border-[#D5D0C5]">
                      <span className="block text-[#5A5852]">
                        Inicial ({officialMeta.initial_date})
                      </span>
                      <strong className="text-sm text-[#121312]">
                        {officialMeta.initial_index}
                      </strong>
                    </div>
                    <div className="p-2 bg-white border border-[#D5D0C5]">
                      <span className="block text-[#5A5852]">
                        Actual ({officialMeta.current_date})
                      </span>
                      <strong className="text-sm text-[#121312]">
                        {officialMeta.current_index}
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#5A5852]">
                    Variación real acumulada:{" "}
                    <strong className="text-[#A80038]">+{officialMeta.variation_pct}%</strong>
                    {officialMeta.months_count ? ` (${officialMeta.months_count} meses)` : ""}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rent-pct" className={labelClass}>
                Porcentaje contractual (%) *
              </label>
              <input
                id="rent-pct"
                type="number"
                min="0"
                step="any"
                required
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                placeholder="Ej: 12.5"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="rent-periods" className={labelClass}>
                Períodos a proyectar
              </label>
              <input
                id="rent-periods"
                type="number"
                min="1"
                max="24"
                required
                value={periods}
                onChange={(e) => setPeriods(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={calculating || fetchingOfficial || !baseAmount || (mode === "index" && !officialMeta)}
          className="w-full h-11 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
        >
          {calculating ? "Calculando..." : "Recalcular incremento"}
        </button>
      </form>

      <div className="min-w-0 lg:col-span-7 space-y-6" role="region" aria-label="Resultado del ajuste" aria-busy={calculating || fetchingOfficial}>
        {!result ? (
          calcError ? (
            <div role="alert" className="border border-[#A80038]/30 bg-[#FCE7EE] p-6 space-y-2">
              <div className="flex items-start gap-2.5">
                <PiWarningCircleLight className="w-5 h-5 text-[#A80038] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#7F002A]">No se pudo calcular el ajuste</p>
                  <p className="text-xs text-[#7F002A]/90 mt-1">{calcError}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-[#D5D0C5] bg-white p-8 text-center space-y-2">
              <PiCalculatorLight className="w-7 h-7 mx-auto text-[#5A5852]" />
              <p className="text-base font-serif font-medium text-[#121312]">
                {fetchingOfficial
                  ? "Obteniendo índices oficiales reales..."
                  : !baseAmount
                  ? "Ingresá el alquiler base o elegí una propiedad para calcular"
                  : mode === "index" && officialError
                  ? "Ajustá el rango de fechas para obtener la serie oficial"
                  : "Completá los datos para ver el ajuste real"}
              </p>
              <p className="text-xs text-[#5A5852]">
                El cálculo se actualiza automáticamente apenas se cargan los valores oficiales y el monto base.
              </p>
            </div>
          )
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#D5D0C5] bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-[#5A5852]">
                  {mode === "index" && officialMeta
                    ? `${officialMeta.type} oficial (${officialMeta.initial_date} al ${officialMeta.current_date})`
                    : "Ajuste porcentual contractual"}
                </p>
                {selectedProp && (
                  <p className="text-xs font-medium text-[#121312] truncate">
                    {selectedProp.code} · {selectedProp.title}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D5D0C5] bg-[#F4F1EA] text-[#121312] hover:border-[#121312] active:scale-[0.99] transition-all cursor-pointer shrink-0"
              >
                {copiedSummary ? (
                  <PiCheckLight className="w-3.5 h-3.5 text-[#A80038]" />
                ) : (
                  <PiCopySimpleLight className="w-3.5 h-3.5" />
                )}
                <span>{copiedSummary ? "Resumen copiado" : "Copiar resumen"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-[#D5D0C5] border border-[#D5D0C5] [overflow-wrap:anywhere]">
              <div className="sm:col-span-2 bg-[#121312] text-[#F4F1EA] p-6 space-y-2" role="status">
                <span className="text-xs font-medium uppercase tracking-wider">
                  Nuevo alquiler
                </span>
                <p className="text-3xl xl:text-4xl font-semibold tabular-nums">
                  {formatAmount(newRent, currency)}
                </p>
              </div>
              <div className="bg-white p-4 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5A5852]">
                  Diferencia ({appliedPct != null ? formatPct(appliedPct) : "ajuste"})
                </span>
                <p className="text-xl font-semibold text-[#A80038] tabular-nums">
                  {difference > 0 ? "+ " : ""}{formatAmount(difference, currency)}
                </p>
              </div>
              <div className="bg-white p-4 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5A5852]">
                  Total con expensas
                </span>
                <p className="text-xl font-semibold text-[#121312] tabular-nums">
                  {formatAmount(totalWithExpenses, currency)}
                </p>
              </div>
            </div>

            {projectionRows.length > 0 && (
              <div className="border border-[#D5D0C5] bg-white overflow-x-auto">
                <div className="px-4 py-2.5 border-b border-[#D5D0C5] bg-[#F4F1EA]/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#121312]">
                    Proyección acumulada a variación constante
                  </span>
                  <span className="text-[11px] text-[#5A5852]">
                    El primer período muestra el nuevo alquiler. Los siguientes son estimaciones con ajuste compuesto.
                  </span>
                </div>
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#D5D0C5] bg-[#ECE8DF] text-[#5A5852] uppercase tracking-wider">
                      <th className="py-3 px-4 font-semibold">Período</th>
                      <th className="py-3 px-4 font-semibold">Alquiler</th>
                      <th className="py-3 px-4 font-semibold">Incremento del período</th>
                      <th className="py-3 px-4 font-semibold">Total c/ expensas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5D0C5]">
                    {projectionRows.map((row, idx) => {
                      const periodNum = row.period ?? idx + 1;
                      const rowRent = Number(row.rent_amount ?? row.amount ?? row.new_amount ?? 0);
                      const baseRentNum = Number(baseAmount) || 0;
                      const prevRent =
                        idx === 0
                          ? baseRentNum
                          : Number(
                              projectionRows[idx - 1]?.rent_amount ??
                                projectionRows[idx - 1]?.amount ??
                                projectionRows[idx - 1]?.new_amount ??
                                baseRentNum
                            );
                      const rowDiff =
                        row.increment_amount ?? row.difference ?? rowRent - prevRent;
                      const rowTotal =
                        row.total_with_expenses ?? row.total_amount ?? rowRent;
                      return (
                        <tr key={periodNum} className="hover:bg-[#F4F1EA]/60">
                          <td className="py-3 px-4 font-semibold text-[#121312]">
                            Período {periodNum}
                          </td>
                          <td className="py-3 px-4 text-[#121312]">
                            {formatAmount(rowRent, currency)}
                          </td>
                          <td className="py-3 px-4 text-[#A80038]">
                            + {formatAmount(rowDiff, currency)}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#121312]">
                            {formatAmount(rowTotal, currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
