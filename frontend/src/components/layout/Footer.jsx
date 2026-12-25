import React from "react";
import { Link } from "react-router-dom";
import { BarChart3 } from "lucide-react";

export default function Footer({ publicMode = false }) {
  if (!publicMode) {
    return (
      <footer className="mt-10 border-t border-slate-200/80 px-4 py-5 text-xs text-slate-500 md:px-8 dark:border-slate-800 dark:text-slate-400">
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p>
            <span className="font-semibold text-slate-700 dark:text-slate-300">LiveBoard AI</span> —
            Transform Data Into Intelligent Decisions.
          </p>
          <p>All metrics are dynamically computed from your active dataset.</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-white">
                <BarChart3 size={20} />
              </div>
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                LiveBoard <span className="text-indigo-600 dark:text-indigo-400">AI</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
              AI-powered business intelligence that transforms raw spreadsheets into executive KPIs,
              forecasts, insights, and downloadable board reports.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <a href="#features" className="hover:text-indigo-600">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-indigo-600">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#ai-capabilities" className="hover:text-indigo-600">
                  AI Capabilities
                </a>
              </li>
              <li>
                <a href="#use-cases" className="hover:text-indigo-600">
                  Use Cases
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Account
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/login" className="hover:text-indigo-600">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} LiveBoard AI. Built for intelligent business decisions.</p>
          <p>React · FastAPI · Scikit-Learn · Statsmodels · ReportLab</p>
        </div>
      </div>
    </footer>
  );
}
