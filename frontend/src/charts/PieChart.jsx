import React from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { CHART_COLORS } from "../utils/constants";
import ChartWrapper, { formatChartValue } from "./ChartWrapper";

export default function PieChart({
  title = "Category Distribution",
  subtitle = "",
  data = [],
  nameKey = "name",
  valueKey = "value",
  valueType = "currency",
  loading = false,
  emptyMessage = "No distribution breakdown available.",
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
        <RechartsPieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            cx="50%"
            cy="46%"
            innerRadius={56}
            outerRadius={88}
            paddingAngle={3}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(148,163,184,0.25)",
              backgroundColor: "rgba(15,23,42,0.92)",
              color: "#F8FAFC",
              fontSize: "12px",
            }}
            formatter={(val, name, entry) => {
              const share = entry?.payload?.share_pct;
              const formatted = formatChartValue(val, valueType);
              return [share != null ? `${formatted} (${share}%)` : formatted, name];
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </RechartsPieChart>
      </ResponsiveContainer>
    </ChartWrapper>
  );
}
