import React from "react";
import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatChartValue } from "./ChartWrapper";

export default function ScatterChart({
  title = "Variable Relationship & Outliers",
  subtitle = "",
  data = [],
  xKey = "x",
  yKey = "y",
  xLabel = "Feature X",
  yLabel = "Feature Y",
  seriesName = "Observations",
  valueType = "number",
  loading = false,
  emptyMessage = "At least two numeric columns are required for scatter analysis.",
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
        <RechartsScatterChart margin={{ top: 10, right: 16, left: 6, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" strokeOpacity={0.35} />
          <XAxis
            type="number"
            dataKey={xKey}
            name={xLabel}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatChartValue(v, "compact")}
            label={{
              value: xLabel,
              position: "insideBottom",
              offset: -12,
              fontSize: 11,
              fill: "#64748B",
            }}
          />
          <YAxis
            type="number"
            dataKey={yKey}
            name={yLabel}
            width={62}
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatChartValue(v, "compact")}
            label={{
              value: yLabel,
              angle: -90,
              position: "insideLeft",
              fontSize: 11,
              fill: "#64748B",
            }}
          />
          <ZAxis range={[45, 90]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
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
          <Scatter name={seriesName} data={data} fill={CHART_COLORS[1]} fillOpacity={0.78} />
        </RechartsScatterChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
