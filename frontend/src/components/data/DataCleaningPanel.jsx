import React, { useState } from "react";
import { CheckCircle2, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { datasetService } from "../../services/datasetService";
import { extractErrorMessage } from "../../services/api";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";

export default function DataCleaningPanel({ dataset, onCleaned }) {
  const [options, setOptions] = useState({
    drop_duplicates: true,
    missing_numeric_strategy: "median",
    missing_categorical_strategy: "mode",
    parse_dates: true,
    trim_whitespace: true,
    remove_outliers: false,
    normalize_numeric: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  if (!dataset) return null;
  const q = dataset.quality_summary || {};

  const applyCleaning = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setReport(null);
    try {
      const res = await datasetService.cleanDataset(dataset.id, options);
      setReport(res.cleaning_report);
      onCleaned?.(res.dataset);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to clean dataset."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Data Profiling Summary */}
      <div className="glass-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Data Profiling & Quality Summary
            </h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            Quality Score: {q.quality_score ?? "—"}/100
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Total Rows", q.total_rows ?? dataset.row_count],
            ["Total Columns", q.total_columns ?? dataset.columns?.length],
            ["Missing Cells", q.missing_values_total ?? 0],
            ["Duplicate Rows", q.duplicate_rows ?? 0],
            ["Outliers (IQR)", q.total_outliers ?? 0],
            ["Invalid Records", q.invalid_records ?? 0],
          ].map(([label, val]) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {Number(val || 0).toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            ["Numeric Columns", q.numeric_columns || []],
            ["Categorical Columns", q.categorical_columns || []],
            ["Date Columns", q.date_columns || []],
          ].map(([title, cols]) => (
            <div
              key={title}
              className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
            >
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {title} ({cols.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {cols.length > 0 ? (
                  cols.map((c) => (
                    <span
                      key={c}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">None detected</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User-Approved Cleaning Operations */}
      <form onSubmit={applyCleaning} className="glass-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Wand2 size={18} className="text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Guided Preprocessing Operations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select operations to apply to a separate cleaned dataset copy. Your original uploaded
              file is never overwritten.
            </p>
          </div>
        </div>

        {error && <ErrorMessage message={error} />}

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Missing Numeric Values
            </span>
            <select
              value={options.missing_numeric_strategy}
              onChange={(e) =>
                setOptions((o) => ({ ...o, missing_numeric_strategy: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="median">Impute with Median (Recommended)</option>
              <option value="mean">Impute with Mean</option>
              <option value="zero">Fill with 0</option>
              <option value="drop">Drop rows with missing numeric values</option>
              <option value="none">Leave untouched</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Missing Categorical Values
            </span>
            <select
              value={options.missing_categorical_strategy}
              onChange={(e) =>
                setOptions((o) => ({ ...o, missing_categorical_strategy: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="mode">Impute with Mode (Most Frequent)</option>
              <option value="unknown">Fill with "Unknown"</option>
              <option value="drop">Drop rows with missing categories</option>
              <option value="none">Leave untouched</option>
            </select>
          </label>

          <div className="space-y-2.5 pt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            {[
              ["drop_duplicates", "Remove exact duplicate rows"],
              ["parse_dates", "Standardize & parse date columns"],
              ["trim_whitespace", "Trim extra whitespace in text"],
              ["remove_outliers", "Filter statistical IQR outliers"],
              ["normalize_numeric", "Min-max normalize numeric columns"],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => setOptions((o) => ({ ...o, [key]: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Original file remains downloadable from Dataset Management at any time.
          </p>
          <Button type="submit" loading={busy} icon={Sparkles}>
            Apply Cleaning to Clean Copy
          </Button>
        </div>

        {report && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 size={16} /> Cleaning completed successfully
            </div>
            <p className="mt-1">
              Rows: {report.rows_before} → {report.rows_after} | Duplicates removed:{" "}
              {report.duplicates_removed} | New Quality Score:{" "}
              {report.new_quality_summary?.quality_score}/100
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
