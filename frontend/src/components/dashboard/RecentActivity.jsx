import React from "react";
import { Clock, Database, FileSpreadsheet, Sparkles } from "lucide-react";
import { formatDateTime } from "../../utils/formatters";

const ICON_MAP = {
  dataset: Database,
  report: FileSpreadsheet,
  insight: Sparkles,
};

export default function RecentActivity({ datasets = [], reports = [], insights = [] }) {
  const events = [
    ...datasets.slice(0, 4).map((d) => ({
      id: `ds-${d.id}`,
      type: "dataset",
      title: d.is_cleaned ? `Cleaned "${d.name}"` : `Uploaded "${d.name}"`,
      meta: `${d.row_count?.toLocaleString() || 0} rows · ${d.file_type?.toUpperCase()}`,
      time: d.updated_at || d.upload_date,
    })),
    ...reports.slice(0, 3).map((r) => ({
      id: `rep-${r.id}`,
      type: "report",
      title: `Generated ${r.title || r.report_type}`,
      meta: `${(r.format || "pdf").toUpperCase()} · ${r.dataset_name}`,
      time: r.created_at,
    })),
    ...insights.slice(0, 2).map((ins, i) => ({
      id: `ins-${ins.id || i}`,
      type: "insight",
      title: ins.title,
      meta: `${ins.type} · ${ins.priority} priority`,
      time: ins.created_at || ins.timestamp,
    })),
  ]
    .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
    .slice(0, 6);

  return (
    <div className="glass-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity</h3>
        <Clock size={16} className="text-slate-400" />
      </div>

      {events.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          Activity will appear here as you upload datasets, generate insights, and export reports.
        </p>
      ) : (
        <ul className="space-y-3">
          {events.map((ev) => {
            const Icon = ICON_MAP[ev.type] || Database;
            return (
              <li
                key={ev.id}
                className="flex items-start gap-3 rounded-xl bg-slate-50/80 p-3 dark:bg-slate-800/50"
              >
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                    {ev.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {ev.meta}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] text-slate-400">
                  {formatDateTime(ev.time)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
