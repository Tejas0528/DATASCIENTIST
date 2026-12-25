import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useDataset } from "../../hooks/useDataset";
import { useTheme } from "../../context/ThemeContext";

export default function Navbar({ onOpenMobile }) {
  const { user, logout } = useAuth();
  const { datasets, activeDataset, selectDataset, searchQuery, setSearchQuery } = useDataset();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifications = [];
  if (activeDataset?.is_demo) {
    notifications.push({
      id: "demo",
      title: "Demo Mode Active",
      text: "You are viewing synthetic DEMO DATA. Upload your own CSV or Excel file anytime.",
    });
  }
  if (activeDataset?.quality_summary?.missing_values_total > 0) {
    notifications.push({
      id: "quality",
      title: "Data Cleaning Available",
      text: `${activeDataset.quality_summary.missing_values_total} missing cells detected in ${activeDataset.name}.`,
    });
  }
  if (notifications.length === 0) {
    notifications.push({
      id: "ready",
      title: "Workspace Ready",
      text: activeDataset
        ? `${activeDataset.name} is ready for analytics, forecasting, and AI chat.`
        : "Upload a dataset or load demo data to unlock insights.",
    });
  }

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md md:px-8 dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Menu size={20} />
        </button>

        <div className="relative hidden md:block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={15}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter datasets, insights, reports..."
            aria-label="Search workspace"
            className="h-9 w-64 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {datasets.length > 0 && (
          <select
            aria-label="Select active dataset"
            value={activeDataset?.id || ""}
            onChange={(e) => selectDataset(e.target.value)}
            className="max-w-[160px] sm:max-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="">Select dataset</option>
            {datasets.map((d) => (
              <option key={d.id} value={d.id}>
                {d.is_demo ? `[DEMO] ${d.name}` : d.name}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className="icon-button"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="icon-button relative"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-cyan-500" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Workspace Notices
              </p>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-800/70"
                  >
                    <p className="font-bold text-slate-800 dark:text-slate-100">{n.title}</p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-2 py-1.5 text-left transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/80"
          >
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </div>
            <span className="hidden max-w-[100px] truncate text-xs font-semibold text-slate-700 sm:block dark:text-slate-200">
              {user?.name || "Analyst"}
            </span>
            <ChevronDown size={14} className="text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/profile");
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <User size={14} />
                Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/settings");
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Settings size={14} />
                Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
