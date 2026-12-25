import React, { useEffect, useState } from "react";
import { CheckCircle2, Moon, ShieldCheck, Sliders, Sun } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../context/ThemeContext";
import { extractErrorMessage } from "../services/api";
import { setActiveCurrency } from "../utils/formatters";
import Button from "../components/common/Button";
import ErrorMessage from "../components/common/ErrorMessage";

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const prefs = user?.preferences || {};
  const [defaultHorizon, setDefaultHorizon] = useState(prefs.default_forecast_days || 30);
  const [currency, setCurrency] = useState(prefs.currency || "USD");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (prefs.default_forecast_days) {
      setDefaultHorizon(prefs.default_forecast_days);
    }
    if (prefs.currency) {
      setCurrency(prefs.currency);
    }
  }, [prefs.default_forecast_days, prefs.currency]);

  const savePreferences = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      await updateProfile({
        preferences: {
          theme,
          default_forecast_days: Number(defaultHorizon),
          currency,
        },
      });
      setActiveCurrency(currency);
      setSaved(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save settings."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {error && <ErrorMessage message={error} />}

      {/* Appearance */}
      <div className="glass-card p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Appearance & Theme
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Switch between Light and Dark interface modes across all charts and dashboards.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              theme === "light"
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <Sun size={20} className="text-amber-500" />
            <div>
              <p className="text-sm font-bold">Light Mode</p>
              <p className="text-xs text-slate-500">Clean daylight BI canvas</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
              theme === "dark"
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <Moon size={20} className="text-indigo-400" />
            <div>
              <p className="text-sm font-bold">Dark Mode</p>
              <p className="text-xs text-slate-500">Low-glare executive slate</p>
            </div>
          </button>
        </div>
      </div>

      {/* Analytics Preferences */}
      <form onSubmit={savePreferences} className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <Sliders size={18} className="text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Analytics Defaults
          </h3>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Default Forecast Horizon
            </span>
            <select
              value={defaultHorizon}
              onChange={(e) => setDefaultHorizon(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value={7}>7 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Display Currency
            </span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button type="submit" loading={busy}>
            Save Preferences
          </Button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={15} /> Preferences saved
            </span>
          )}
        </div>
      </form>

      {/* Security Notice */}
      <div className="glass-card flex items-start gap-3 p-5">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="text-xs leading-5 text-slate-600 dark:text-slate-300">
          <p className="font-bold text-slate-900 dark:text-white">
            Data Isolation & Session Security
          </p>
          <p className="mt-0.5">
            Your uploaded datasets, reports, insights, and chat threads are scoped strictly to your
            authenticated account ({user?.email}) and protected with JWT token revocation on sign-out.
          </p>
        </div>
      </div>
    </div>
  );
}
