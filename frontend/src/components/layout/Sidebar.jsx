import React from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Lightbulb,
  MessageSquareText,
  Settings,
  Sparkles,
  TrendingUp,
  UploadCloud,
  User,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/upload", icon: UploadCloud, label: "Data Upload" },
  { path: "/datasets", icon: Database, label: "Datasets" },
  { path: "/analytics", icon: BarChart3, label: "Analytics" },
  { path: "/insights", icon: Sparkles, label: "AI Insights" },
  { path: "/recommendations", icon: Lightbulb, label: "Recommendations" },
  { path: "/forecasting", icon: TrendingUp, label: "Forecasting" },
  { path: "/chat", icon: MessageSquareText, label: "AI Assistant" },
  { path: "/reports", icon: FileSpreadsheet, label: "Reports" },
  { path: "/profile", icon: User, label: "Profile" },
  { path: "/settings", icon: Settings, label: "Settings" },
];

export default function Sidebar({ mobileOpen, onClose, activeDataset }) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center justify-between px-2">
          <NavLink to="/dashboard" onClick={onClose} className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-white shadow-lg shadow-indigo-500/25">
              <BarChart3 size={20} />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                LiveBoard <span className="text-indigo-600 dark:text-indigo-400">AI</span>
              </span>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mt-7 flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Primary">
          {NAV_LINKS.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 shadow-xs dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
                }`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Dataset
          </p>
          {activeDataset ? (
            <div className="mt-1.5">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                  {activeDataset.name}
                </p>
                {activeDataset.is_demo && (
                  <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                    DEMO
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {activeDataset.row_count?.toLocaleString()} rows ·{" "}
                {activeDataset.columns?.length || 0} cols
              </p>
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              No dataset loaded yet
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
