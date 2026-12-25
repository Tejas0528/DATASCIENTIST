import React from "react";
import { BarChart3 } from "lucide-react";
import { formatCompactNumber, formatCurrency, formatDate, formatNumber } from "../utils/formatters";
import Loader from "../components/common/Loader";

export function formatChartValue(value, valueType = "number") {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  if (valueType === "currency") return formatCurrency(value);
  if (valueType === "percent") return `${Number(value).toFixed(1)}%`;
  if (valueType === "compact") return formatCompactNumber(value);
  return formatNumber(value, Number.isInteger(Number(value)) ? 0 : 2);
}

export function formatAxisLabel(label, labelType = "text") {
  if (!label) return "";
  if (labelType === "date") return formatDate(label);
  return String(label);
}

export default function ChartWrapper({
  title,
  subtitle,
  loading = false,
  isEmpty = false,
  emptyMessage = "No chart data available for this selection.",
  headerRight = null,
  height = "h-72",
  children,
}) {
  return (
    <div className="glass-card flex flex-col p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
      </div>

      {loading ? (
        <div className={`grid ${height} place-items-center`}>
          <Loader size="sm" text="Computing chart..." />
        </div>
      ) : isEmpty ? (
        <div
          className={`flex ${height} flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center dark:border-slate-800`}
        >
          <BarChart3 size={28} className="text-slate-300 dark:text-slate-600" />
          <p className="mt-2 max-w-xs text-xs font-medium text-slate-500 dark:text-slate-400">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <div className={`w-full ${height}`}>{children}</div>
      )}
    </div>
  );
}
