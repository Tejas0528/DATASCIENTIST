import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, BarChart3, GitCompare, ShieldAlert, TrendingUp } from "lucide-react";
import BarChart from "../charts/BarChart";
import LineChart from "../charts/LineChart";
import ScatterChart from "../charts/ScatterChart";
import { useDataset } from "../hooks/useDataset";
import { analyticsService } from "../services/analyticsService";
import { extractErrorMessage } from "../services/api";
import { CHART_COLORS } from "../utils/constants";
import { formatNumber } from "../utils/formatters";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Loader from "../components/common/Loader";

const TABS = [
  { id: "descriptive", label: "Descriptive", icon: BarChart3 },
  { id: "trends", label: "Trends & Seasonality", icon: TrendingUp },
  { id: "correlations", label: "Correlations", icon: GitCompare },
  { id: "quality", label: "Quality & Anomalies", icon: ShieldAlert },
];

export default function Analytics() {
  const navigate = useNavigate();
  const { activeDatasetId } = useDataset();
  const [tab, setTab] = useState("descriptive");
  const [granularity, setGranularity] = useState("auto");
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState(null);
  const [correlations, setCorrelations] = useState(null);
  const [quality, setQuality] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeDatasetId) return;
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      analyticsService.getStatistics(activeDatasetId),
      analyticsService.getTrends(activeDatasetId, granularity),
      analyticsService.getCorrelations(activeDatasetId),
      analyticsService.getQuality(activeDatasetId),
    ])
      .then(([s, t, c, q]) => {
        if (!active) return;
        setStats(s);
        setTrends(t);
        setCorrelations(c);
        setQuality(q);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, "Failed to compute analytics."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeDatasetId, granularity]);

  if (!activeDatasetId) {
    return (
      <EmptyState
        title="No active dataset"
        description="Select or upload a dataset to inspect descriptive statistics, trends, correlations, and anomalies."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  if (loading && !stats) {
    return <Loader text="Computing descriptive, diagnostic, and trend analytics..." />;
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {tab === "trends" && (
          <select
            aria-label="Trend granularity"
            value={granularity}
            onChange={(e) => setGranularity(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="auto">Auto Granularity</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        )}
      </div>

      {/* Descriptive Tab */}
      {tab === "descriptive" && stats && (
        <div className="space-y-6">
          <div className="glass-card overflow-hidden p-5">
            <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
              Numeric Column Summary
            </h3>
            {stats.numeric_summary?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                  <thead className="bg-slate-50 dark:bg-slate-800">
                    <tr>
                      {["Column", "Mean", "Median", "Mode", "Min", "Max", "Std Dev", "P25 / P75"].map((h) => (
                        <th key={h} className="px-3 py-2.5 font-bold text-slate-700 dark:text-slate-200">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {stats.numeric_summary.map((col) => (
                      <tr key={col.column}>
                        <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                          {col.column}
                        </td>
                        <td className="px-3 py-2.5">{formatNumber(col.mean, 2)}</td>
                        <td className="px-3 py-2.5">{formatNumber(col.median, 2)}</td>
                        <td className="px-3 py-2.5">{col.mode != null ? formatNumber(col.mode, 2) : "—"}</td>
                        <td className="px-3 py-2.5">{formatNumber(col.min, 2)}</td>
                        <td className="px-3 py-2.5">{formatNumber(col.max, 2)}</td>
                        <td className="px-3 py-2.5">{formatNumber(col.std, 2)}</td>
                        <td className="px-3 py-2.5">
                          {formatNumber(col.percentiles?.p25, 1)} / {formatNumber(col.percentiles?.p75, 1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No numeric columns detected.</p>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {stats.numeric_summary?.[0]?.distribution && (
              <BarChart
                title={`Frequency Distribution: ${stats.numeric_summary[0].column}`}
                subtitle="Histogram across observed range"
                data={stats.numeric_summary[0].distribution}
                xKey="range"
                bars={[{ key: "count", name: "Records", color: CHART_COLORS[0] }]}
                valueType="number"
              />
            )}

            <div className="glass-card p-5">
              <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                Categorical Distributions
              </h3>
              <div className="space-y-4">
                {(stats.categorical_summary || []).slice(0, 3).map((cat) => (
                  <div key={cat.column} className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{cat.column}</span>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {cat.unique_count} unique · Mode: {cat.mode}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {cat.top_frequencies.slice(0, 4).map((f) => (
                        <div key={f.label} className="flex items-center justify-between text-xs">
                          <span className="truncate text-slate-600 dark:text-slate-300">{f.label}</span>
                          <span className="font-semibold">
                            {f.count} ({f.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {(!stats.categorical_summary || stats.categorical_summary.length === 0) && (
                  <p className="text-sm text-slate-500">No categorical columns detected.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trends Tab */}
      {tab === "trends" && trends && (
        <div className="space-y-6">
          {!trends.available ? (
            <div className="glass-card p-6 text-sm text-slate-600 dark:text-slate-300">
              {trends.message}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="glass-card p-4">
                  <p className="text-xs text-slate-500">Tracked Metric</p>
                  <p className="mt-1 text-lg font-extrabold">{trends.metric_column}</p>
                </div>
                <div className="glass-card p-4">
                  <p className="text-xs text-slate-500">Trend Direction</p>
                  <p className="mt-1 text-lg font-extrabold capitalize">{trends.direction}</p>
                </div>
                <div className="glass-card p-4">
                  <p className="text-xs text-slate-500">First-to-Last Shift</p>
                  <p className="mt-1 text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                    {trends.overall_growth_pct >= 0 ? "+" : ""}
                    {trends.overall_growth_pct}%
                  </p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-2">
                <LineChart
                  title={`${trends.metric_column} Trend (${trends.granularity})`}
                  subtitle="Period sum vs 3-period moving average"
                  data={trends.series || []}
                  xKey="period"
                  lines={[
                    { key: "value", name: "Actual", color: CHART_COLORS[0] },
                    { key: "moving_average", name: "Moving Avg", color: CHART_COLORS[1], dashed: true },
                  ]}
                  valueType="number"
                  dateAxis
                />
                <BarChart
                  title="Day-of-Week Seasonality"
                  subtitle={`Average & total ${trends.metric_column} by weekday`}
                  data={trends.day_of_week_pattern || []}
                  xKey="day"
                  bars={[{ key: "total", name: "Total", color: CHART_COLORS[2] }]}
                  valueType="number"
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* Correlations Tab */}
      {tab === "correlations" && correlations && (
        <div className="space-y-6">
          {correlations.message ? (
            <div className="glass-card p-6 text-sm text-slate-600 dark:text-slate-300">
              {correlations.message}
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              <div className="glass-card p-5">
                <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                  Strongest Variable Correlations
                </h3>
                <div className="space-y-2.5">
                  {(correlations.strong_relationships || []).map((rel, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {rel.feature_a} ↔ {rel.feature_b}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rel.strength} {rel.direction} relationship
                        </p>
                      </div>
                      <span className="rounded-lg bg-indigo-100 px-2.5 py-1 font-extrabold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        r = {rel.correlation.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <ScatterChart
                title={
                  correlations.top_pair
                    ? `${correlations.top_pair.feature_a} vs ${correlations.top_pair.feature_b}`
                    : "Bivariate Scatter"
                }
                subtitle="Visualizing relationship & potential outliers"
                data={correlations.scatter_points || []}
                xLabel={correlations.top_pair?.feature_a || "X"}
                yLabel={correlations.top_pair?.feature_b || "Y"}
              />
            </div>
          )}
        </div>
      )}

      {/* Quality & Anomalies Tab */}
      {tab === "quality" && quality && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-4">
              <p className="text-xs text-slate-500">Quality Score</p>
              <p className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {quality.quality?.quality_score}/100
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-slate-500">Missing Values</p>
              <p className="mt-1 text-2xl font-extrabold">
                {quality.quality?.missing_values_total} ({quality.quality?.missing_percentage}%)
              </p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-slate-500">Duplicate Rows</p>
              <p className="mt-1 text-2xl font-extrabold">{quality.quality?.duplicate_rows}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-slate-500">Detected Anomalies</p>
              <p className="mt-1 text-2xl font-extrabold">{quality.anomalies?.total_anomalies}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-card p-5">
              <h3 className="mb-3 text-base font-bold">Time-Series Spikes & Drops (|Z| ≥ 2.0)</h3>
              {quality.anomalies?.time_series_anomalies?.length > 0 ? (
                <div className="space-y-2">
                  {quality.anomalies.time_series_anomalies.map((a, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70"
                    >
                      <div className="flex items-center gap-2">
                        <AlertTriangle
                          size={15}
                          className={a.kind === "spike" ? "text-amber-500" : "text-rose-500"}
                        />
                        <div>
                          <p className="font-bold">{a.date}</p>
                          <p className="text-[11px] text-slate-500">
                            {a.metric}: {formatNumber(a.value, 2)} (mean {formatNumber(a.expected_mean, 2)})
                          </p>
                        </div>
                      </div>
                      <span className="font-bold uppercase">
                        {a.kind} (Z={a.z_score})
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No unusual time-series spikes or drops detected.</p>
              )}
            </div>

            <div className="glass-card p-5">
              <h3 className="mb-3 text-base font-bold">Metric Outliers (IQR Method)</h3>
              {quality.anomalies?.metric_outliers?.length > 0 ? (
                <div className="space-y-2">
                  {quality.anomalies.metric_outliers.map((m) => (
                    <div
                      key={m.column}
                      className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/70"
                    >
                      <div>
                        <p className="font-bold">{m.column}</p>
                        <p className="text-[11px] text-slate-500">
                          Bounds: [{m.lower_bound}, {m.upper_bound}]
                        </p>
                      </div>
                      <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {m.outlier_count} outliers ({m.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No significant IQR outliers detected.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
