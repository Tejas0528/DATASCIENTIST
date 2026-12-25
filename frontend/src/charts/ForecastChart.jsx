import React, { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatAxisLabel, formatChartValue } from "./ChartWrapper";

export default function ForecastChart({
  title = "Actual vs Predicted Forecast",
  subtitle = "",
  data = [],
  valueType = "currency",
  loading = false,
  emptyMessage = "Run a forecast to compare historical observations and predicted values.",
  headerRight = null,
  height = "h-80",
}) {
  const gradId = useId().replace(/:/g, "");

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
        <ComposedChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
          <defs>
            <linearGradient id={`${gradId}-band`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={CHART_COLORS[1]} stopOpacity={0.22} />
              <stop offset="95%" stopColor={CHART_COLORS[1]} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" strokeOpacity={0.35} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatAxisLabel(v, "date")}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            width={65}
            tickFormatter={(v) => formatChartValue(v, valueType === "currency" ? "currency" : "compact")}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(148,163,184,0.25)",
              backgroundColor: "rgba(15,23,42,0.92)",
              color: "#F8FAFC",
              fontSize: "12px",
            }}
            formatter={(val, name) => [
              val === null || val === undefined ? "—" : formatChartValue(val, valueType),
              name,
            ]}
            labelFormatter={(lbl) => formatAxisLabel(lbl, "date")}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Area
            type="monotone"
            dataKey="upper_bound"
            name="Upper Uncertainty"
            stroke="none"
            fill={`url(#${gradId}-band)`}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="lower_bound"
            name="Lower Uncertainty"
            stroke="#94A3B8"
            strokeDasharray="4 4"
            dot={false}
            strokeWidth={1.5}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="actual"
            name="Historical Actual"
            stroke={CHART_COLORS[0]}
            strokeWidth={2.5}
            dot={data.length <= 45 ? { r: 2.5 } : false}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="predicted"
            name="Predicted Forecast"
            stroke={CHART_COLORS[1]}
            strokeWidth={3}
            strokeDasharray="6 3"
            dot={{ r: 2.5 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
