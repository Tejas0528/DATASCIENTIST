import React, { useEffect, useState } from "react";
import { AlertCircle, Cpu, Play, TrendingUp } from "lucide-react";
import ForecastChart from "../charts/ForecastChart";
import { useAuth } from "../hooks/useAuth";
import { aiService } from "../services/aiService";
import { extractErrorMessage } from "../services/api";
import { formatCurrency, formatNumber, formatPercent } from "../utils/formatters";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";

const PERIOD_PRESETS = [
  { label: "7 Days", days: 7 },
  { label: "30 Days", days: 30 },
  { label: "90 Days", days: 90 },
  { label: "Custom", days: "custom" },
];

const METHODS = [
  { value: "auto", label: "Auto Model Selection" },
  { value: "moving_average", label: "Moving Average" },
  { value: "linear_regression", label: "Linear Regression" },
  { value: "exponential_smoothing", label: "Holt Exponential Smoothing" },
  { value: "arima", label: "ARIMA (1,1,1)" },
];

export default function ForecastPanel({ dataset }) {
  const { user } = useAuth();
  const preferredHorizon = Number(user?.preferences?.default_forecast_days) || 30;
  const [metric, setMetric] = useState("revenue");
  const [horizonChoice, setHorizonChoice] = useState(preferredHorizon);
  const [customDays, setCustomDays] = useState(45);
  const [method, setMethod] = useState("auto");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const resolvedHorizon =
    horizonChoice === "custom" ? Math.min(365, Math.max(1, Number(customDays) || 30)) : horizonChoice;

  const runForecast = async () => {
    if (!dataset?.id) return;
    setLoading(true);
    setError("");
    try {
      const res = await aiService.runForecast(dataset.id, {
        metric,
        horizon_days: resolvedHorizon,
        method,
      });
      setResult(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to generate forecast."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset?.id) {
      runForecast();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.id]);

  const numericCols = dataset?.quality_summary?.numeric_columns || [];
  const metricOptions = [
    { value: "revenue", label: "Revenue" },
    { value: "sales", label: "Sales / Quantity" },
    { value: "orders", label: "Order Volume" },
    { value: "customers", label: "Customer Growth" },
    ...(dataset?.column_mapping?.inventory ? [{ value: "inventory", label: "Inventory Demand" }] : []),
    ...numericCols
      .filter((c) => !["revenue", "sales", "quantity", "inventory"].includes(c.toLowerCase()))
      .slice(0, 4)
      .map((c) => ({ value: c, label: c })),
  ];

  const isCurrency = ["revenue", "sales"].includes(metric.toLowerCase()) || metric.toLowerCase().includes("price");

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="glass-card p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Target Metric
            </span>
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {metricOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Forecast Period
            </span>
            <select
              value={horizonChoice}
              onChange={(e) =>
                setHorizonChoice(e.target.value === "custom" ? "custom" : Number(e.target.value))
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {PERIOD_PRESETS.map((p) => (
                <option key={p.days} value={p.days}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          {horizonChoice === "custom" ? (
            <label className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Custom Horizon (Days)
              </span>
              <input
                type="number"
                min={1}
                max={365}
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
          ) : (
            <label className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Forecasting Method
              </span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="flex items-end">
            <Button
              onClick={runForecast}
              loading={loading}
              icon={Play}
              className="w-full"
            >
              Generate Forecast
            </Button>
          </div>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={runForecast} />}

      {result && !result.feasible && (
        <div className="glass-card flex items-start gap-3 border-amber-200 bg-amber-50/70 p-5 dark:border-amber-900/50 dark:bg-amber-950/30">
          <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
              Reliable Forecast Cannot Be Produced
            </h3>
            <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">{result.reason}</p>
          </div>
        </div>
      )}

      {result?.feasible && (
        <>
          {/* Summary KPI Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-4">
              <p className="text-xs font-semibold text-slate-500">Projected Total ({resolvedHorizon}d)</p>
              <p className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                {isCurrency
                  ? formatCurrency(result.summary?.projected_total)
                  : formatNumber(result.summary?.projected_total, 1)}
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs font-semibold text-slate-500">Projected Period Avg</p>
              <p className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                {isCurrency
                  ? formatCurrency(result.summary?.projected_period_average)
                  : formatNumber(result.summary?.projected_period_average, 1)}
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs font-semibold text-slate-500">Baseline Shift</p>
              <p className="mt-2 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {formatPercent(result.summary?.expected_change_pct)}
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs font-semibold text-slate-500">Selected Model</p>
              <p className="mt-2 text-sm font-extrabold uppercase text-slate-900 dark:text-white">
                {result.method?.replaceAll("_", " ")}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {result.observations} {result.frequency} observations
              </p>
            </div>
          </div>

          <ForecastChart
            title={`${metric.toUpperCase()} — Historical vs ${resolvedHorizon}-Day Forecast`}
            subtitle={result.explanation}
            data={result.combined_series || []}
            valueType={isCurrency ? "currency" : "number"}
            loading={loading}
          />

          {/* Model Info & Backtest Evaluation */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-card p-5">
              <div className="flex items-center gap-2">
                <Cpu size={17} className="text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Model Selection & Explanation
                </h3>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {result.explanation}
              </p>
              {result.method_rationale && (
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  <span className="font-bold">Model Rationale: </span>
                  {result.method_rationale}
                </p>
              )}
            </div>

            <div className="glass-card p-5">
              <div className="flex items-center gap-2">
                <TrendingUp size={17} className="text-cyan-600 dark:text-cyan-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Historical Holdout Evaluation
                </h3>
              </div>
              {result.evaluation?.mae != null ? (
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-[11px] font-semibold text-slate-500">MAE</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {formatNumber(result.evaluation.mae, 2)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-[11px] font-semibold text-slate-500">RMSE</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {formatNumber(result.evaluation.rmse, 2)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-[11px] font-semibold text-slate-500">MAPE</p>
                    <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                      {result.evaluation.mape != null ? `${result.evaluation.mape}%` : "N/A"}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Holdout evaluation requires at least 8 chronological periods. Forecast uncertainty
                  intervals are shown directly on the chart.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
