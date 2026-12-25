import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Lightbulb,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatDateTime } from "../utils/formatters";
import Button from "../components/common/Button";

const TYPE_STYLES = {
  Positive: {
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    iconBg: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
    Icon: TrendingUp,
  },
  Warning: {
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    iconBg: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  Negative: {
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    iconBg: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
    Icon: TrendingDown,
  },
  Trend: {
    badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
    iconBg: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400",
    Icon: ArrowUpRight,
  },
  Opportunity: {
    badge: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
    iconBg: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/50 dark:text-cyan-400",
    Icon: Lightbulb,
  },
};

const PRIORITY_STYLES = {
  High: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900/50",
  Medium: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/50",
  Low: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export default function AIInsights({ insights = [], onRefresh, refreshing = false }) {
  const [filterType, setFilterType] = useState("All");
  const types = ["All", "Positive", "Warning", "Negative", "Trend", "Opportunity"];

  const filtered =
    filterType === "All"
      ? insights
      : insights.filter((ins) => ins.type === filterType);

  return (
    <div className="space-y-5">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterType === t
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {onRefresh && (
          <Button
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            loading={refreshing}
            onClick={onRefresh}
          >
            Re-analyze Dataset
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <Sparkles className="mx-auto text-slate-300" size={32} />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            No {filterType !== "All" ? filterType.toLowerCase() : ""} insights found.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item, idx) => {
            const style = TYPE_STYLES[item.type] || TYPE_STYLES.Trend;
            const Icon = style.Icon;
            const prioCls = PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.Medium;

            return (
              <article
                key={item.id || idx}
                className="glass-card flex flex-col justify-between p-5 transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${style.iconBg}`}>
                        <Icon size={18} />
                      </div>
                      <div>
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}>
                          {item.type}
                        </span>
                        {item.related_metric && (
                          <span className="ml-2 text-[11px] font-medium text-slate-400">
                            {item.related_metric}
                          </span>
                        )}
                      </div>
                    </div>

                    <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${prioCls}`}>
                      {item.priority} Priority
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  {item.evidence && (
                    <p className="rounded-lg bg-slate-50 px-3 py-2 font-medium text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">Evidence: </span>
                      {item.evidence}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock size={12} />
                    <span>{formatDateTime(item.created_at || item.timestamp)}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
