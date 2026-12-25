import React, { useId } from "react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatAxisLabel, formatChartValue } from "./ChartWrapper";

export default function AreaChart({
  title = "Trend Over Time",
  subtitle = "",
  data = [],
  xKey = "period",
  series = [{ key: "revenue", name: "Revenue", color: CHART_COLORS[0] }],
  valueType = "currency",
  xLabel = "",
  yLabel = "",
  dateAxis = false,
  loading = false,
  emptyMessage = "No time-series records available.",
  headerRight = null,
  height = "h-72",
}) {
  const gradPrefix = useId().replace(/:/g, "");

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
        <RechartsAreaChart data={data} margin={{ top: 8, right: 14, left: 4, bottom: xLabel ? 18 : 4 }}>
          <defs>
            {series.map((s, idx) => {
              const color = s.color || CHART_COLORS[idx % CHART_COLORS.length];
              return (
                <linearGradient key={s.key} id={`${gradPrefix}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.02} />
                </linearGradient>
              );
            })}
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" strokeOpacity={0.35} />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => (dateAxis ? formatAxisLabel(v, "date") : String(v))}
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
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(148,163,184,0.25)",
              backgroundColor: "rgba(15,23,42,0.92)",
              color: "#F8FAFC",
              fontSize: "12px",
            }}
            formatter={(val, name) => [formatChartValue(val, valueType), name]}
            labelFormatter={(lbl) => (dateAxis ? formatAxisLabel(lbl, "date") : lbl)}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          {series.map((s, idx) => {
            const color = s.color || CHART_COLORS[idx % CHART_COLORS.length];
            return (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name || s.key}
                stroke={color}
                strokeWidth={2.5}
                fill={`url(#${gradPrefix}-${s.key})`}
              />
            );
          })}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
