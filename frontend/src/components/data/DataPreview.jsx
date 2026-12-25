import React, { useEffect, useState } from "react";
import { Columns3, Save, Table2 } from "lucide-react";
import { datasetService } from "../../services/datasetService";
import { extractErrorMessage } from "../../services/api";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import Loader from "../common/Loader";

const MAPPING_FIELDS = [
  { key: "date", label: "Date / Timestamp" },
  { key: "revenue", label: "Revenue / Amount" },
  { key: "sales", label: "Sales" },
  { key: "quantity", label: "Quantity / Units" },
  { key: "unit_price", label: "Unit Price" },
  { key: "order_id", label: "Order ID" },
  { key: "customer_id", label: "Customer ID" },
  { key: "product", label: "Product" },
  { key: "category", label: "Category" },
  { key: "region", label: "Region" },
  { key: "inventory", label: "Inventory / Stock" },
];

export default function DataPreview({ dataset, onDatasetUpdated }) {
  const [preview, setPreview] = useState(null);
  const [version, setVersion] = useState("active");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapping, setMapping] = useState(dataset?.column_mapping || {});
  const [savingMap, setSavingMap] = useState(false);
  const [mapSaved, setMapSaved] = useState(false);

  useEffect(() => {
    setMapping(dataset?.column_mapping || {});
  }, [dataset?.id, dataset?.column_mapping]);

  useEffect(() => {
    if (!dataset?.id) return;
    let active = true;
    setLoading(true);
    setError("");
    datasetService
      .getPreview(dataset.id, 50, version)
      .then((res) => {
        if (active) setPreview(res);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, "Failed to load dataset preview."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dataset?.id, dataset?.is_cleaned, version]);

  const handleSaveMapping = async () => {
    setSavingMap(true);
    setMapSaved(false);
    setError("");
    try {
      const updated = await datasetService.updateMapping(dataset.id, mapping);
      onDatasetUpdated?.(updated);
      setMapSaved(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update column mapping."));
    } finally {
      setSavingMap(false);
    }
  };

  if (!dataset) return null;

  const columns = preview?.columns || dataset.columns || [];
  const rows = preview?.rows || [];
  const colTypes = dataset.column_types || {};

  return (
    <div className="space-y-6">
      {error && <ErrorMessage message={error} />}

      {/* Column Mapping Editor */}
      <div className="glass-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Columns3 size={18} className="text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Semantic Column Mapping
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verify or override auto-detected business roles for your dataset columns.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {mapSaved && (
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Mapping saved
              </span>
            )}
            <Button
              size="sm"
              icon={Save}
              loading={savingMap}
              onClick={handleSaveMapping}
            >
              Save Mapping
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {MAPPING_FIELDS.map((field) => (
            <label key={field.key} className="block">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {field.label}
              </span>
              <select
                value={mapping[field.key] || ""}
                onChange={(e) =>
                  setMapping((prev) => ({
                    ...prev,
                    [field.key]: e.target.value || null,
                  }))
                }
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Not mapped</option>
                {(dataset.columns || []).map((col) => (
                  <option key={col} value={col}>
                    {col} ({colTypes[col] || "text"})
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>

      {/* Data Rows Preview */}
      <div className="glass-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Table2 size={18} className="text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Dataset Preview ({preview?.version === "cleaned" ? "Cleaned Copy" : "Original"})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {rows.length} of {preview?.total_rows?.toLocaleString() || dataset.row_count?.toLocaleString()} rows
              </p>
            </div>
          </div>

          {dataset.is_cleaned && (
            <div className="flex rounded-xl border border-slate-200 p-0.5 text-xs dark:border-slate-700">
              <button
                type="button"
                onClick={() => setVersion("active")}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  version === "active"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Cleaned Version
              </button>
              <button
                type="button"
                onClick={() => setVersion("original")}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  version === "original"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Original Preserved
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <Loader size="sm" text="Loading preview rows..." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/80">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col}
                      className="whitespace-nowrap px-3.5 py-2.5 font-bold text-slate-700 dark:text-slate-200"
                    >
                      <span>{col}</span>
                      <span className="ml-1.5 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {colTypes[col] || "col"}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800/70 dark:bg-slate-900">
                {rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="max-w-[200px] truncate whitespace-nowrap px-3.5 py-2 text-slate-600 dark:text-slate-300"
                      >
                        {row[col] === null || row[col] === undefined ? (
                          <span className="italic text-slate-400">null</span>
                        ) : (
                          String(row[col])
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
