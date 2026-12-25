import React from "react";
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatChartValue } from "./ChartWrapper";

export default function BarChart({
  title = "Category Comparison",
  subtitle = "",
  data = [],
  xKey = "name",
  bars = [{ key: "value", name: "Value", color: CHART_COLORS[0] }],
  valueType = "currency",
  layout = "horizontal",
  xLabel = "",
  yLabel = "",
  loading = false,
  emptyMessage = "No categorical comparison data available.",
  headerRight = null,
  height = "h-72",
}) {
  const isVertical = layout === "vertical";

  return (
    <ChartWrapper
      title={title}
      subtitle={subtitle}
      loading={loading}
      isEmpty={!data || data.length === 0}
      emptyMessage={emptyMessage}
      headerRight={headerRight}
      height={height}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={data}
          layout={isVertical ? "vertical" : "horizontal"}
          margin={{ top: 8, right: 16, left: isVertical ? 28 : 4, bottom: xLabel ? 18 : 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={!isVertical} horizontal={isVertical || true} stroke="#CBD5E1" strokeOpacity={0.35} />
          {isVertical ? (
            <>
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => formatChartValue(v, valueType === "currency" ? "currency" : "compact")}
              />
              <YAxis
                type="category"
                dataKey={xKey}
                width={110}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
              />
            </>
          ) : (
            <>
              <XAxis
                dataKey={xKey}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
                label={xLabel ? { value: xLabel, position: "insideBottom", offset: -10, fontSize: 11, fill: "#64748B" } : undefined}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickLine={false}
                axisLine={false}
                width={62}
                tickFormatter={(v) => formatChartValue(v, valueType === "currency" ? "currency" : "compact")}
                label={yLabel ? { value: yLabel, angle: -90, position: "insideLeft", fontSize: 11, fill: "#64748B" } : undefined}
              />
            </>
          )}
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(148,163,184,0.25)",
              backgroundColor: "rgba(15,23,42,0.92)",
              color: "#F8FAFC",
              fontSize: "12px",
            }}
            formatter={(val, name) => [formatChartValue(val, valueType), name]}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          {bars.map((b, idx) => (
            <Bar
              key={b.key}
              dataKey={b.key}
              name={b.name || b.key}
              fill={b.color || CHART_COLORS[idx % CHART_COLORS.length]}
              radius={isVertical ? [0, 6, 6, 0] : [6, 6, 0, 0]}
              maxBarSize={42}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
