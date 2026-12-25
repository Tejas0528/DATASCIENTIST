import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  DollarSign,
  Lightbulb,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import AreaChart from "../../charts/AreaChart";
import BarChart from "../../charts/BarChart";
import HeatMap from "../../charts/HeatMap";
import LineChart from "../../charts/LineChart";
import PieChart from "../../charts/PieChart";
import { CHART_COLORS, DATE_RANGE_OPTIONS } from "../../utils/constants";
import { formatCurrency, formatNumber } from "../../utils/formatters";
import Button from "../common/Button";
import KPICard from "./KPICard";
import QuickActions from "./QuickActions";
import RecentActivity from "./RecentActivity";

const KPI_ICONS = {
  total_revenue: DollarSign,
  total_sales: ShoppingBag,
  total_orders: ShoppingCart,
  total_customers: Users,
  average_order_value: PackageCheck,
  business_growth: TrendingUp,
};

export default function DashboardOverview({
  overview,
  datasets = [],
  reports = [],
  insights = [],
  recommendations = [],
  forecastSummary = null,
  dateRange,
  onDateRangeChange,
  customRange,
  onCustomRangeChange,
  onApplyCustomRange,
}) {
  const navigate = useNavigate();
  const [revChartType, setRevChartType] = useState("area");
  const [catChartType, setCatChartType] = useState("bar");

  const kpis = overview?.kpis || [];
  const charts = overview?.charts || {};
  const revenueSeries = charts.revenue_over_time || [];
  const categorySeries = charts.sales_by_category || [];
  const productSeries = charts.product_performance || [];
  const customerSeries = charts.customer_growth || [];
  const orderDist = charts.order_distribution || [];
  const heatmapData = charts.activity_heatmap || [];

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <Calendar size={15} className="text-indigo-600 dark:text-indigo-400" />
          <span>Period:</span>
          <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {overview?.period_label || "All Records"}
          </span>
          <span className="text-slate-400">
            ({formatNumber(overview?.filtered_rows || 0)} records)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DATE_RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onDateRangeChange(opt.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                dateRange === opt.value
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {dateRange === "custom" && (
          <div className="flex w-full flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <input
              type="date"
              aria-label="Start date"
              value={customRange?.start || ""}
              onChange={(e) => onCustomRangeChange({ ...customRange, start: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={customRange?.end || ""}
              onChange={(e) => onCustomRangeChange({ ...customRange, end: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <Button size="sm" onClick={onApplyCustomRange}>
              Apply
            </Button>
          </div>
        )}
      </div>

      {/* 6 Dynamic KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => (
          <KPICard key={kpi.key} kpi={kpi} icon={KPI_ICONS[kpi.key]} />
        ))}
      </div>

      {/* Primary Charts Row */}
      <div className="grid gap-6 xl:grid-cols-2">
        {revChartType === "area" ? (
          <AreaChart
            title="Revenue & Sales Over Time"
            subtitle="Calculated from active dataset timestamps"
            data={revenueSeries}
            xKey="period"
            series={[{ key: "revenue", name: "Revenue", color: CHART_COLORS[0] }]}
            valueType="currency"
            dateAxis
            headerRight={
              <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setRevChartType("area")}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                >
                  Area
                </button>
                <button
                  type="button"
                  onClick={() => setRevChartType("line")}
                  className="rounded-md px-2.5 py-1 font-semibold text-slate-500"
                >
                  Line
                </button>
              </div>
            }
          />
        ) : (
          <LineChart
            title="Revenue & Sales Over Time"
            subtitle="Calculated from active dataset timestamps"
            data={revenueSeries}
            xKey="period"
            lines={[
              { key: "revenue", name: "Revenue", color: CHART_COLORS[0] },
              { key: "sales", name: "Units / Sales", color: CHART_COLORS[1] },
            ]}
            valueType="currency"
            dateAxis
            headerRight={
              <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setRevChartType("area")}
                  className="rounded-md px-2.5 py-1 font-semibold text-slate-500"
                >
                  Area
                </button>
                <button
                  type="button"
                  onClick={() => setRevChartType("line")}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                >
                  Line
                </button>
              </div>
            }
          />
        )}

        {catChartType === "bar" ? (
          <BarChart
            title="Sales by Category"
            subtitle="Revenue contribution across segments"
            data={categorySeries}
            xKey="name"
            bars={[{ key: "value", name: "Revenue", color: CHART_COLORS[1] }]}
            valueType="currency"
            headerRight={
              <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setCatChartType("bar")}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setCatChartType("pie")}
                  className="rounded-md px-2.5 py-1 font-semibold text-slate-500"
                >
                  Pie
                </button>
              </div>
            }
          />
        ) : (
          <PieChart
            title="Sales by Category"
            subtitle="Share of total output by category"
            data={categorySeries}
            nameKey="name"
            valueKey="value"
            valueType="currency"
            headerRight={
              <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setCatChartType("bar")}
                  className="rounded-md px-2.5 py-1 font-semibold text-slate-500"
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setCatChartType("pie")}
                  className="rounded-md bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                >
                  Pie
                </button>
              </div>
            }
          />
        )}
      </div>

      {/* Secondary Charts Row */}
      <div className="grid gap-6 xl:grid-cols-2">
        <BarChart
          title="Product Performance"
          subtitle="Top revenue-generating products"
          data={productSeries.slice(0, 8)}
          xKey="product"
          bars={[{ key: "revenue", name: "Revenue", color: CHART_COLORS[0] }]}
          layout="vertical"
          valueType="currency"
        />
        <LineChart
          title="Customer & Order Growth"
          subtitle="Unique customer and order progression over time"
          data={customerSeries}
          xKey="period"
          lines={[
            { key: "customers", name: "Unique Customers", color: CHART_COLORS[1] },
            { key: "orders", name: "Orders", color: CHART_COLORS[3] },
          ]}
          valueType="number"
          dateAxis
        />
      </div>

      {/* Distribution & Heatmap Row */}
      <div className="grid gap-6 xl:grid-cols-2">
        <BarChart
          title="Order Value Distribution"
          subtitle="Frequency distribution across transaction value buckets"
          data={orderDist}
          xKey="range"
          bars={[{ key: "count", name: "Orders", color: CHART_COLORS[2] }]}
          valueType="number"
          xLabel="Order Value Bucket"
          yLabel="Count"
        />
        <HeatMap
          title="Business Activity Heatmap"
          subtitle="Day-of-week vs period intensity"
          data={heatmapData}
          valueType="currency"
        />
      </div>

      {/* Intelligence & Operations Summary Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Insights Preview */}
        <div className="glass-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={17} className="text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  AI-Generated Insights
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/insights")}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                View all <ArrowRight size={13} />
              </button>
            </div>
            <div className="space-y-2.5">
              {insights.slice(0, 3).map((ins, i) => (
                <div
                  key={ins.id || i}
                  className="rounded-xl bg-slate-50/90 p-3 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {ins.title}
                    </span>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {ins.type}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {ins.description}
                  </p>
                </div>
              ))}
              {insights.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-500">
                  No insights generated yet for this dataset.
                </p>
              )}
            </div>
          </div>

          {forecastSummary && (
            <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 dark:border-indigo-900/40 dark:bg-indigo-950/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {forecastSummary.horizon_days || 30}-Day Forecast Summary
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/forecasting")}
                  className="text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Open Forecast
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {forecastSummary.feasible
                  ? `Projected total: ${formatCurrency(
                      forecastSummary.summary?.projected_total
                    )} (${forecastSummary.method?.replace("_", " ")})`
                  : forecastSummary.reason}
              </p>
            </div>
          )}
        </div>

        {/* Top Recommendations Preview */}
        <div className="glass-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lightbulb size={17} className="text-amber-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Top Recommendations
              </h3>
            </div>
            <button
              type="button"
              onClick={() => navigate("/recommendations")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Manage <ArrowRight size={13} />
            </button>
          </div>
          <div className="space-y-2.5">
            {recommendations.slice(0, 3).map((rec, i) => (
              <div
                key={rec.id || i}
                className="rounded-xl bg-slate-50/90 p-3 dark:bg-slate-800/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {rec.title}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    {rec.priority}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {rec.suggested_action}
                </p>
              </div>
            ))}
            {recommendations.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500">
                Recommendations will appear once analytics are computed.
              </p>
            )}
          </div>
        </div>

        {/* Quick Actions + Recent Activity */}
        <div className="space-y-6">
          <QuickActions />
          <RecentActivity datasets={datasets} reports={reports} insights={insights} />
        </div>
      </div>
    </div>
  );
}
