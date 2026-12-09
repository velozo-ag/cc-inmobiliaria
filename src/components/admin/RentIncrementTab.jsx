"use client";

import { useState } from "react";
import {
  PiArrowsClockwiseLight,
  PiCalculatorLight,
  PiCloudArrowDownLight,
} from "react-icons/pi";

function getIsoDateOffset(monthsDelta = 0) {
  const now = new Date();
  now.setMonth(now.getMonth() + monthsDelta);
  return now.toISOString().slice(0, 10);
}

function formatArs(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "-";
  return `$ ${num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPct(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "-";
  return `${num.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export default function RentIncrementTab({ onAuthExpired, onNotify }) {
  const [mode, setMode] = useState("percentage");
  const [baseAmount, setBaseAmount] = useState("650000");
  const [expensesAmount, setExpensesAmount] = useState("45000");
  const [periods, setPeriods] = useState("4");
  const [percentage, setPercentage] = useState("15");
  const [indexName, setIndexName] = useState("ICL");
  const [fromDate, setFromDate] = useState(() => getIsoDateOffset(-3));
  const [toDate, setToDate] = useState(() => getIsoDateOffset(0));
  const [fetchingOfficial, setFetchingOfficial] = useState(false);
  const [officialMeta, setOfficialMeta] = useState(null);
  const [initialIndex, setInitialIndex] = useState("100");
  const [currentIndex, setCurrentIndex] = useState("118.5");

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFetchOfficialIndex = async () => {
    setFetchingOfficial(true);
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
        return;
      }
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data) {
        throw new Error(payload?.error || "No se pudo consultar el indice oficial");
      }

      const info = payload.data;
      setInitialIndex(String(info.initial_index));
      setCurrentIndex(String(info.current_index));
      setOfficialMeta(info);

      onNotify?.({
        type: "success",
        title: `${info.type} oficial cargado`,
        message: `Variacion del periodo: ${info.variation_pct}% (${info.initial_date} a ${info.current_date}).`,
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "No se pudo traer el indice",
        message: err.message || "Podes ingresar los valores manualmente debajo.",
      });
    } finally {
      setFetchingOfficial(false);
    }
  };

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      mode,
      base_amount: Number(baseAmount) || 0,
      expenses_amount: Number(expensesAmount) || 0,
      periods: Math.max(1, parseInt(periods, 10) || 1),
      ...(mode === "percentage"
        ? {
            percentage: Number(percentage) || 0,
          }
        : {
            initial_index: Number(initialIndex) || 0,
            current_index: Number(currentIndex) || 0,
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
      onNotify?.({
        type: "success",
        title: "Calculo completado",
        message:
          mode === "index"
            ? `Ajuste calculado segun variacion de ${indexName}.`
            : "Ajuste por porcentaje calculado.",
      });
    } catch (err) {
      onNotify?.({
        type: "error",
        title: "Error en calculadora",
        message: err.message || "Error consultando calculadora.",
      });
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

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

  const inputClass =
    "w-full h-10 px-3 rounded-none border border-[#D5D0C5] bg-white text-sm text-[#121312] tabular-nums focus:outline-none focus:border-[#A80038]";
  const labelClass = "block text-[11px] font-medium uppercase tracking-wider text-[#5A5852] mb-1";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <form
        onSubmit={handleCalculate}
        className="lg:col-span-5 border border-[#D5D0C5] bg-white p-5 sm:p-7 space-y-5"
      >
        <div className="space-y-1 pb-4 border-b border-[#D5D0C5]">
          <h2 className="text-xl font-serif font-medium text-[#121312] flex items-center gap-2">
            <PiCalculatorLight className="w-5 h-5 text-[#A80038]" />
            <span>Calculadora de incrementos</span>
          </h2>
          <p className="text-xs text-[#5A5852]">
            Calculo por porcentaje directo o variacion entre indice inicial y actual (ICL / IPC).
          </p>
        </div>

        <div className="space-y-1.5">
          <span className={labelClass}>Modo de ajuste</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("percentage")}
              className={`h-10 text-xs font-medium border cursor-pointer transition-colors ${
                mode === "percentage"
                  ? "bg-[#121312] text-white border-[#121312]"
                  : "bg-[#F4F1EA] text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
              }`}
            >
              Porcentaje directo
            </button>
            <button
              type="button"
              onClick={() => setMode("index")}
              className={`h-10 text-xs font-medium border cursor-pointer transition-colors ${
                mode === "index"
                  ? "bg-[#121312] text-white border-[#121312]"
                  : "bg-[#F4F1EA] text-[#121312] border-[#D5D0C5] hover:border-[#121312]"
              }`}
            >
              Indice (ICL / IPC)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rent-base" className={labelClass}>
              Alquiler base ($) *
            </label>
            <input
              id="rent-base"
              type="number"
              min="1"
              step="any"
              required
              value={baseAmount}
              onChange={(e) => setBaseAmount(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rent-expenses" className={labelClass}>
              Expensas ($)
            </label>
            <input
              id="rent-expenses"
              type="number"
              min="0"
              step="any"
              value={expensesAmount}
              onChange={(e) => setExpensesAmount(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {mode === "percentage" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rent-pct" className={labelClass}>
                Porcentaje de ajuste (%) *
              </label>
              <input
                id="rent-pct"
                type="number"
                step="any"
                required
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="rent-periods" className={labelClass}>
                Periodos a proyectar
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
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rent-idx-name" className={labelClass}>
                  Tipo de indice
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
                  <option value="ICL">ICL (BCRA)</option>
                  <option value="IPC">IPC (INDEC)</option>
                </select>
              </div>
              <div>
                <label htmlFor="rent-periods-idx" className={labelClass}>
                  Periodos a proyectar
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

            <div className="p-3.5 border border-[#D5D0C5] bg-[#F4F1EA]/70 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#121312]">
                  Consultar {indexName} oficial (opcional)
                </span>
                <span className="text-[10px] text-[#5A5852]">
                  {indexName === "ICL" ? "BCRA diario" : "INDEC mensual"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rent-from-date" className={labelClass}>
                    Fecha inicio / ultimo ajuste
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
                    Fecha de actualizacion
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

              <button
                type="button"
                disabled={fetchingOfficial || !fromDate || !toDate}
                onClick={handleFetchOfficialIndex}
                className="w-full h-9 px-3 border border-[#121312] bg-white hover:bg-[#121312] hover:text-white disabled:opacity-50 text-xs font-semibold uppercase tracking-wider text-[#121312] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {fetchingOfficial ? (
                  <>
                    <PiArrowsClockwiseLight className="w-4 h-4 animate-spin" />
                    <span>Consultando {indexName}...</span>
                  </>
                ) : (
                  <>
                    <PiCloudArrowDownLight className="w-4 h-4" />
                    <span>Traer {indexName} oficial</span>
                  </>
                )}
              </button>

              {officialMeta && (
                <p className="text-[11px] text-[#5A5852] tabular-nums leading-relaxed">
                  Fuente: <strong className="text-[#121312]">{officialMeta.source}</strong>. Rango{" "}
                  {officialMeta.initial_date} ({officialMeta.initial_index}) a{" "}
                  {officialMeta.current_date} ({officialMeta.current_index}), variacion{" "}
                  <strong className="text-[#A80038]">+{officialMeta.variation_pct}%</strong>
                  {officialMeta.months_count ? ` (${officialMeta.months_count} meses)` : ""}.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="rent-idx-init" className={labelClass}>
                  Indice inicial *
                </label>
                <input
                  id="rent-idx-init"
                  type="number"
                  min="0.0001"
                  step="any"
                  required
                  value={initialIndex}
                  onChange={(e) => {
                    setInitialIndex(e.target.value);
                    setOfficialMeta(null);
                  }}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="rent-idx-curr" className={labelClass}>
                  Indice actual *
                </label>
                <input
                  id="rent-idx-curr"
                  type="number"
                  min="0.0001"
                  step="any"
                  required
                  value={currentIndex}
                  onChange={(e) => {
                    setCurrentIndex(e.target.value);
                    setOfficialMeta(null);
                  }}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-none bg-[#A80038] hover:bg-[#7F002A] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
        >
          {loading ? "Calculando..." : "Calcular incremento"}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-6">
        {!result ? (
          <div className="border border-[#D5D0C5] bg-white p-8 text-center space-y-2">
            <PiCalculatorLight className="w-7 h-7 mx-auto text-[#5A5852]" />
            <p className="text-base font-serif font-medium text-[#121312]">
              Completa los valores para calcular el nuevo alquiler y la proyeccion
            </p>
            <p className="text-xs text-[#5A5852]">
              Los calculos se procesan en el servidor y muestran el impacto con expensas incluidas.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[#D5D0C5] border border-[#D5D0C5]">
              <div className="bg-white p-4 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5A5852]">
                  Nuevo alquiler
                </span>
                <p className="text-xl font-semibold text-[#121312] tabular-nums">
                  {formatArs(newRent)}
                </p>
              </div>
              <div className="bg-white p-4 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5A5852]">
                  Diferencia ({appliedPct != null ? formatPct(appliedPct) : "ajuste"})
                </span>
                <p className="text-xl font-semibold text-[#A80038] tabular-nums">
                  + {formatArs(difference)}
                </p>
              </div>
              <div className="bg-white p-4 space-y-1">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#5A5852]">
                  Total con expensas
                </span>
                <p className="text-xl font-semibold text-[#121312] tabular-nums">
                  {formatArs(totalWithExpenses)}
                </p>
              </div>
            </div>

            {projectionRows.length > 0 && (
              <div className="border border-[#D5D0C5] bg-white overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#D5D0C5] bg-[#ECE8DF] text-[#5A5852] uppercase tracking-wider">
                      <th className="py-3 px-4 font-semibold">Periodo</th>
                      <th className="py-3 px-4 font-semibold">Alquiler</th>
                      <th className="py-3 px-4 font-semibold">Incremento</th>
                      <th className="py-3 px-4 font-semibold">Total c/ expensas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5D0C5]">
                    {projectionRows.map((row, idx) => {
                      const periodNum = row.period ?? idx + 1;
                      const rowRent = row.rent_amount ?? row.amount ?? row.new_amount ?? 0;
                      const rowDiff = row.increment_amount ?? row.difference ?? 0;
                      const rowTotal =
                        row.total_with_expenses ?? row.total_amount ?? rowRent;
                      return (
                        <tr key={periodNum} className="hover:bg-[#F4F1EA]/60">
                          <td className="py-3 px-4 font-semibold text-[#121312]">
                            Periodo {periodNum}
                          </td>
                          <td className="py-3 px-4 text-[#121312]">{formatArs(rowRent)}</td>
                          <td className="py-3 px-4 text-[#A80038]">+ {formatArs(rowDiff)}</td>
                          <td className="py-3 px-4 font-semibold text-[#121312]">
                            {formatArs(rowTotal)}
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
