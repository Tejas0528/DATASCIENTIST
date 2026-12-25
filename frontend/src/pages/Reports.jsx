import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileSpreadsheet, FileText, PlusCircle } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useDataset } from "../hooks/useDataset";
import { reportService } from "../services/reportService";
import { extractErrorMessage } from "../services/api";
import { REPORT_TYPES } from "../utils/constants";
import { formatBytes, formatDateTime } from "../utils/formatters";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";

export default function Reports() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeDataset, activeDatasetId, searchQuery } = useDataset();
  const preferredHorizon = Number(user?.preferences?.default_forecast_days) || 30;
  const [reportType, setReportType] = useState("business_performance");
  const [format, setFormat] = useState("pdf");
  const [horizonDays, setHorizonDays] = useState(preferredHorizon);
  const [reports, setReports] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState("");

  const loadReports = async () => {
    try {
      const list = await reportService.listReports();
      setReports(list || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load report history."));
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!activeDatasetId) return;
    setGenerating(true);
    setError("");
    try {
      const created = await reportService.generateReport({
        dataset_id: activeDatasetId,
        report_type: reportType,
        format,
        horizon_days: Number(horizonDays),
      });
      await loadReports();
      if (created?.id) {
        await reportService.downloadReport(created.id, created.filename);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Report generation failed."));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (report) => {
    setDownloadingId(report.id);
    setError("");
    try {
      await reportService.downloadReport(report.id, report.filename);
    } catch (err) {
      setError(extractErrorMessage(err, "Could not download report."));
    } finally {
      setDownloadingId(null);
    }
  };

  if (!activeDataset) {
    const filteredReports = searchQuery.trim()
    ? reports.filter((r) =>
        `${r.title} ${r.dataset_name} ${r.format}`.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : reports;

  return (
      <EmptyState
        title="No active dataset"
        description="Select or upload a dataset before generating executive PDF, CSV, or Excel reports."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  const filteredReports = searchQuery.trim()
    ? reports.filter((r) =>
        `${r.title} ${r.dataset_name} ${r.format}`.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : reports;

  return (
    <div className="space-y-6">
      {error && <ErrorMessage message={error} />}

      <form onSubmit={handleGenerate} className="glass-card p-6">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <FileText size={22} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Generate Business Report
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Active dataset: <span className="font-semibold">{activeDataset.name}</span>. PDF
              reports include KPIs, category chart, AI insights, recommendations, and forecast
              summary.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <label className="block md:col-span-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Report Type
            </span>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.value} value={rt.value}>
                  {rt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Export Format
            </span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="pdf">PDF Executive Report (.pdf)</option>
              <option value="xlsx">Excel Multi-Sheet (.xlsx)</option>
              <option value="csv">CSV Data Export (.csv)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Forecast Horizon
            </span>
            <select
              value={horizonDays}
              onChange={(e) => setHorizonDays(Number(e.target.value))}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value={7}>7 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex justify-end">
          <Button type="submit" loading={generating} icon={PlusCircle}>
            Generate & Download Report
          </Button>
        </div>
      </form>

      {/* Report History */}
      <div className="glass-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <FileSpreadsheet size={18} className="text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Generated Reports ({filteredReports.length})
          </h3>
        </div>

        {filteredReports.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {reports.length === 0
              ? "No reports generated yet. Use the form above to build your first report."
              : "No reports match your search filter."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/80">
                <tr>
                  <th className="px-3.5 py-2.5 font-bold">Report</th>
                  <th className="px-3.5 py-2.5 font-bold">Dataset</th>
                  <th className="px-3.5 py-2.5 font-bold">Format</th>
                  <th className="px-3.5 py-2.5 font-bold">Size</th>
                  <th className="px-3.5 py-2.5 font-bold">Created</th>
                  <th className="px-3.5 py-2.5 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredReports.map((rep) => (
                  <tr key={rep.id}>
                    <td className="px-3.5 py-3 font-bold text-slate-900 dark:text-white">
                      {rep.title}
                    </td>
                    <td className="px-3.5 py-3 text-slate-600 dark:text-slate-300">
                      {rep.dataset_name}
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-bold uppercase text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {rep.format}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-slate-500">
                      {formatBytes(rep.file_size_bytes)}
                    </td>
                    <td className="px-3.5 py-3 text-slate-500">
                      {formatDateTime(rep.created_at)}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Download}
                        loading={downloadingId === rep.id}
                        onClick={() => handleDownload(rep)}
                      >
                        Download
                      </Button>
                    </td>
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
