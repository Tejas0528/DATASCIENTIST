import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatAxisLabel, formatChartValue } from "./ChartWrapper";

export default function LineChart({
  title = "Performance Trend",
  subtitle = "",
  data = [],
  xKey = "period",
  lines = [{ key: "value", name: "Value", color: CHART_COLORS[0] }],
  valueType = "currency",
  dateAxis = false,
  xLabel = "",
  yLabel = "",
  loading = false,
  emptyMessage = "No line chart records available.",
  headerRight = null,
  height = "h-72",
}) {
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
        <RechartsLineChart data={data} margin={{ top: 8, right: 14, left: 4, bottom: xLabel ? 18 : 4 }}>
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
          {lines.map((l, idx) => (
            <Line
              key={l.key}
              type="monotone"
              dataKey={l.key}
              name={l.name || l.key}
              stroke={l.color || CHART_COLORS[idx % CHART_COLORS.length]}
              strokeWidth={2.5}
              strokeDasharray={l.dashed ? "5 5" : undefined}
              dot={data.length <= 24 ? { r: 3 } : false}
              activeDot={{ r: 5 }}
            />
          ))}
        </RechartsLineChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
