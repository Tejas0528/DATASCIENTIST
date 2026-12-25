import React from "react";
import { useNavigate } from "react-router-dom";
import {
  FileSpreadsheet,
  MessageSquareText,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from "lucide-react";

const ACTIONS = [
  {
    label: "Upload Dataset",
    desc: "Import CSV or Excel data",
    path: "/upload",
    icon: UploadCloud,
    color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
  },
  {
    label: "Run AI Insights",
    desc: "Inspect key drivers & alerts",
    path: "/insights",
    icon: Sparkles,
    color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400",
  },
  {
    label: "Forecast Demand",
    desc: "Predict 7–90 day revenue",
    path: "/forecasting",
    icon: TrendingUp,
    color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
  },
  {
    label: "Ask AI Assistant",
    desc: "Chat with your live metrics",
    path: "/chat",
    icon: MessageSquareText,
    color: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
  },
  {
    label: "Export Report",
    desc: "Download PDF, CSV, or XLSX",
    path: "/reports",
    icon: FileSpreadsheet,
    color: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
  },
];

export default function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="glass-card p-5">
      <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Quick Actions</h3>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        {ACTIONS.map(({ label, desc, path, icon: Icon, color }) => (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-white p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 dark:hover:bg-slate-800"
          >
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${color}`}>
              <Icon size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">{label}</p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
