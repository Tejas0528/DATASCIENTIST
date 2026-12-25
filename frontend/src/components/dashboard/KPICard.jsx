import React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatCurrency, formatNumber, formatPercent } from "../../utils/formatters";

function formatMetricValue(value, format) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  if (format === "currency") return formatCurrency(value);
  if (format === "percent") return formatPercent(value);
  return formatNumber(value, Number.isInteger(Number(value)) ? 0 : 2);
}

export default function KPICard({ kpi, icon: Icon }) {
  const {
    label,
    value,
    previous_value,
    percentage_change,
    trend = "neutral",
    format = "number",
    explanation = "",
  } = kpi || {};

  const badgeClass =
    trend === "up"
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
      : trend === "down"
      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

  const TrendIcon =
    trend === "up" ? ArrowUpRight : trend === "down" ? ArrowDownRight : Minus;

  return (
    <div className="glass-card flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Icon size={18} />
            </div>
          )}
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {label}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-bold ${badgeClass}`}
        >
          <TrendIcon size={13} />
          {percentage_change != null ? formatPercent(percentage_change) : "Live"}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {formatMetricValue(value, format)}
        </p>
        {previous_value !== null && previous_value !== undefined && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Previous period:{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {formatMetricValue(previous_value, format)}
            </span>
          </p>
        )}
      </div>

      {explanation && (
        <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {explanation}
        </p>
      )}
    </div>
  );
}
