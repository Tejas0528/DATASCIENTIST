import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { useDataset } from "../../hooks/useDataset";
import Footer from "./Footer";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

const PAGE_TITLES = [
  ["/dashboard", "Executive Dashboard", "Real-time KPIs, trends, and intelligence overview"],
  ["/upload", "Data Upload", "Upload CSV or Excel datasets or load synthetic DEMO DATA"],
  ["/datasets", "Dataset Management", "Preview, clean, map columns, and manage uploaded files"],
  ["/analytics", "Business Analytics", "Descriptive, diagnostic, trend, and data quality analysis"],
  ["/insights", "AI Insights Engine", "Automated pattern discovery grounded in your metrics"],
  ["/recommendations", "AI Recommendations", "Prioritized actions with impact tracking"],
  ["/forecasting", "Predictive Forecasting", "Time-series modeling with holdout evaluation"],
  ["/chat", "AI Business Assistant", "Ask natural-language questions backed by live calculations"],
  ["/reports", "Business Reports", "Export executive PDF, CSV, and Excel reports"],
  ["/profile", "User Profile", "Manage your account identity and workspace role"],
  ["/settings", "Workspace Settings", "Theme, security, and analytical workspace preferences"],
];

export default function MainLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeDataset } = useDataset();
  const location = useLocation();

  const matched =
    PAGE_TITLES.find(([path]) => location.pathname.startsWith(path)) || PAGE_TITLES[0];

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-slate-950">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        activeDataset={activeDataset}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <Navbar onOpenMobile={() => setMobileOpen(true)} />

        <main className="flex-1 p-4 md:p-8">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  LiveBoard AI
                </p>
                {activeDataset?.is_demo && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    DEMO DATA ACTIVE
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {matched[1]}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{matched[2]}</p>
            </div>
          </div>

          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
