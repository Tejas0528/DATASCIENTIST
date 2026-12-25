import React, { useMemo, useState } from "react";
import ChartWrapper, { formatChartValue } from "./ChartWrapper";

export default function HeatMap({
  title = "Business Activity Heatmap",
  subtitle = "Activity intensity by day of week and period",
  data = [],
  valueType = "currency",
  loading = false,
  emptyMessage = "Date records are required to generate the activity heatmap.",
  headerRight = null,
}) {
  const [hovered, setHovered] = useState(null);

  const { days, buckets, lookup, maxVal } = useMemo(() => {
    const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const bucketList = [];
    const seenBuckets = new Set();
    const map = {};
    let max = 0;

    for (const item of data || []) {
      if (!seenBuckets.has(item.bucket)) {
        seenBuckets.add(item.bucket);
        bucketList.push(item.bucket);
      }
      map[`${item.day}__${item.bucket}`] = Number(item.value) || 0;
      if (Number(item.value) > max) max = Number(item.value);
    }

    const activeDays = dayOrder.filter((d) =>
      (data || []).some((item) => item.day === d)
    );

    return {
      days: activeDays.length ? activeDays : dayOrder,
      buckets: bucketList,
      lookup: map,
      maxVal: max || 1,
    };
  }, [data]);

  const getCellStyle = (val) => {
    const ratio = Math.min(1, Math.max(0, val / maxVal));
    if (val === 0) {
      return "bg-slate-100 text-slate-400 dark:bg-slate-800/70 dark:text-slate-500";
    }
    if (ratio >= 0.75) {
      return "bg-indigo-600 text-white";
    }
    if (ratio >= 0.5) {
      return "bg-indigo-500/80 text-white";
    }
    if (ratio >= 0.25) {
      return "bg-indigo-300/75 text-indigo-950 dark:bg-indigo-700/60 dark:text-indigo-100";
    }
    return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300";
  };

  return (
    <ChartWrapper
      title={title}
      subtitle={subtitle}
      loading={loading}
      isEmpty={!data || data.length === 0 || buckets.length === 0}
      emptyMessage={emptyMessage}
      headerRight={headerRight}
      height="min-h-[270px]"
    >
      <div className="flex flex-col justify-between gap-3">
        <div className="overflow-x-auto">
          <div className="min-w-[420px]">
            <div
              className="grid gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400"
              style={{ gridTemplateColumns: `52px repeat(${buckets.length}, minmax(44px, 1fr))` }}
            >
              <div />
              {buckets.map((b) => (
                <div key={b} className="truncate text-center">
                  {b}
                </div>
              ))}

              {days.map((day) => (
                <React.Fragment key={day}>
                  <div className="flex items-center font-bold text-slate-600 dark:text-slate-300">
                    {day}
                  </div>
                  {buckets.map((bucket) => {
                    const val = lookup[`${day}__${bucket}`] || 0;
                    return (
                      <div
                        key={`${day}-${bucket}`}
                        onMouseEnter={() => setHovered({ day, bucket, val })}
                        onMouseLeave={() => setHovered(null)}
                        title={`${day} · ${bucket}: ${formatChartValue(val, valueType)}`}
                        className={`flex h-8 cursor-default items-center justify-center rounded-lg text-[10px] font-semibold transition-transform hover:scale-[1.04] ${getCellStyle(
                          val
                        )}`}
                      >
                        {val > 0 ? formatChartValue(val, "compact") : "0"}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">
            {hovered
              ? `${hovered.day} (${hovered.bucket}): ${formatChartValue(hovered.val, valueType)}`
              : "Hover any cell for exact activity total"}
          </span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Low</span>
            <span className="h-3 w-3 rounded bg-slate-100 dark:bg-slate-800" />
            <span className="h-3 w-3 rounded bg-indigo-100 dark:bg-indigo-950" />
            <span className="h-3 w-3 rounded bg-indigo-300" />
            <span className="h-3 w-3 rounded bg-indigo-500" />
            <span className="h-3 w-3 rounded bg-indigo-600" />
            <span>High</span>
          </div>
        </div>
      </div>
    </ChartWrapper>
  );
}
