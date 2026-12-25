import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Layers,
  Lightbulb,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  UploadCloud,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../hooks/useAuth";
import Button from "../components/common/Button";
import Footer from "../components/layout/Footer";

const PREVIEW_TREND = [
  { month: "Jul", revenue: 42000, forecast: 41000 },
  { month: "Aug", revenue: 48500, forecast: 47200 },
  { month: "Sep", revenue: 51200, forecast: 50800 },
  { month: "Oct", revenue: 60400, forecast: 58900 },
  { month: "Nov", revenue: 72100, forecast: 69500 },
  { month: "Dec", revenue: 84200, forecast: 82000 },
];

const PREVIEW_CATEGORIES = [
  { name: "SaaS", value: 46 },
  { name: "Hardware", value: 28 },
  { name: "Services", value: 16 },
  { name: "Add-ons", value: 10 },
];

const FEATURES = [
  {
    icon: UploadCloud,
    title: "Guided Data Ingestion",
    desc: "Upload CSV, XLS, or XLSX files with automated type detection, quality scoring, and non-destructive cleaning.",
  },
  {
    icon: BarChart3,
    title: "Dynamic BI Dashboards",
    desc: "Auto-calculated KPIs, date-range comparisons, category breakdowns, product rankings, and activity heatmaps.",
  },
  {
    icon: Sparkles,
    title: "AI Insights Engine",
    desc: "Identifies revenue inflection points, segment concentration, anomalies, and inventory shortages automatically.",
  },
  {
    icon: Lightbulb,
    title: "Actionable Recommendations",
    desc: "Prioritized, evidence-backed actions with Pending, Applied, and Dismissed tracking across your team.",
  },
  {
    icon: TrendingUp,
    title: "Predictive Forecasting",
    desc: "Moving Average, Linear Regression, Exponential Smoothing, and ARIMA with holdout backtest evaluation.",
  },
  {
    icon: FileSpreadsheet,
    title: "Executive Reporting",
    desc: "Export multi-section PDF executive briefs, CSV slices, or multi-sheet Excel workbooks in one click.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Upload or Load Demo Data",
    desc: "Drop any business spreadsheet or start instantly with our synthetic retail & SaaS dataset.",
  },
  {
    step: "02",
    title: "Profile, Map & Clean",
    desc: "Review detected columns, quality scores, outliers, and apply guided cleaning to a safe copy.",
  },
  {
    step: "03",
    title: "Explore Visuals & Forecasts",
    desc: "Inspect trends, correlations, and 7–90 day statistical forecasts with uncertainty intervals.",
  },
  {
    step: "04",
    title: "Chat, Act & Export",
    desc: "Ask the AI Assistant natural-language questions and download board-ready PDF or Excel reports.",
  },
];

const USE_CASES = [
  {
    title: "Retail & E-Commerce",
    desc: "Monitor SKU velocity, detect low-stock alerts, optimize order value, and forecast seasonal demand.",
  },
  {
    title: "SaaS & Subscriptions",
    desc: "Track recurring revenue momentum, plan adoption, customer expansion, and cohort retention.",
  },
  {
    title: "Operations & Supply Chain",
    desc: "Identify weekly activity peaks, spot anomalous drops early, and balance regional inventory.",
  },
  {
    title: "Executive Leadership",
    desc: "Replace manual spreadsheet pivots with plain-English insights and automated weekly board packs.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 1. Navigation bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl gradient-primary text-white shadow-lg shadow-indigo-500/25">
              <BarChart3 size={20} />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              LiveBoard <span className="text-indigo-600 dark:text-indigo-400">AI</span>
            </span>
          </Link>

          <div className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex dark:text-slate-300">
            <a href="#intro" className="hover:text-indigo-600">Overview</a>
            <a href="#features" className="hover:text-indigo-600">Features</a>
            <a href="#how-it-works" className="hover:text-indigo-600">How It Works</a>
            <a href="#ai-capabilities" className="hover:text-indigo-600">AI Engine</a>
            <a href="#use-cases" className="hover:text-indigo-600">Use Cases</a>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="icon-button"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {isAuthenticated ? (
              <Button onClick={() => navigate("/dashboard")}>Open Dashboard</Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate("/login")}>
                  Sign in
                </Button>
                <Button onClick={() => navigate("/register")}>Get Started</Button>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pb-20 pt-14 md:pt-20">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles size={13} />
              AI-POWERED BUSINESS INTELLIGENCE
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Transform Your Data Into{" "}
              <span className="text-gradient">Intelligent Decisions.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">
              Unlock powerful business insights, predictive analytics, and AI-driven recommendations
              with LiveBoard AI.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                size="lg"
                icon={ArrowRight}
                onClick={() => navigate(isAuthenticated ? "/dashboard" : "/register")}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Explore Features
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-500" /> No technical setup required
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-500" /> Works offline with built-in AI fallback
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-500" /> Synthetic Demo Mode included
              </span>
            </div>
          </div>

          {/* 7. Dashboard Preview Card */}
          <div id="preview" className="relative">
            <div className="absolute -inset-6 rounded-3xl bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 blur-2xl" />
            <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Executive BI Preview</p>
                  <p className="text-xs text-slate-400">Illustrative platform layout</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Live Analytics Engine
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  ["Total Revenue", "$84.2K", "+18.4%"],
                  ["Orders", "1,240", "+12.1%"],
                  ["Avg Order", "$67.90", "+5.6%"],
                ].map(([lbl, val, chg]) => (
                  <div
                    key={lbl}
                    className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70"
                  >
                    <p className="text-[11px] text-slate-400">{lbl}</p>
                    <p className="mt-1 text-lg font-extrabold">{val}</p>
                    <p className="mt-0.5 text-[11px] font-bold text-emerald-600">{chg}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="h-44 rounded-2xl bg-slate-50 p-3 sm:col-span-2 dark:bg-slate-800/60">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsAreaChart data={PREVIEW_TREND}>
                      <defs>
                        <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.3} />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#4F46E5"
                        strokeWidth={2.5}
                        fill="url(#heroGrad)"
                      />
                    </RechartsAreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-44 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={PREVIEW_CATEGORIES}>
                      <XAxis dataKey="name" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Product Introduction */}
      <section id="intro" className="border-y border-slate-100 bg-slate-50/80 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Meet LiveBoard AI
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            From Raw Spreadsheets to Boardroom Clarity
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
            Most teams spend hours wrangling spreadsheets before they ever answer a business
            question. LiveBoard AI automates data profiling, cleaning, KPI computation, statistical
            forecasting, and executive reporting in one unified SaaS workspace—without requiring data
            science expertise.
          </p>
        </div>
      </section>

      {/* 4. Features Overview */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Complete Analytics Suite
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Everything Needed for Modern Business Intelligence
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="glass-card p-6 transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon size={22} />
                </div>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="bg-slate-50/80 py-20 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Four Steps From File to Action
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="glass-card p-6">
                <span className="text-2xl font-extrabold text-gradient">{item.step}</span>
                <h3 className="mt-3 text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. AI Capabilities */}
      <section id="ai-capabilities" className="py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Grounded AI Architecture
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              AI That Calculates First and Explains Second
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Unlike generic chatbots that hallucinate numbers, LiveBoard AI runs deterministic
              Pandas, NumPy, Scikit-learn, and Statsmodels calculations on your actual dataset
              before generating natural-language explanations.
            </p>
            <div className="mt-6 space-y-3">
              {[
                [Bot, "Conversational Business Assistant with dataset context & history"],
                [Activity, "IQR & Z-score anomaly detection for unexpected spikes or drops"],
                [Layers, "Automatic column mapping with user-editable overrides"],
              ].map(([Icon, text]) => (
                <div key={text} className="flex items-center gap-3 text-sm font-medium">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Icon size={16} />
                  </div>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card space-y-4 p-6">
            <div className="rounded-xl bg-indigo-600 p-4 text-sm text-white">
              “Which product drives the most revenue and what should we forecast next month?”
            </div>
            <div className="rounded-xl bg-slate-100 p-4 text-sm leading-6 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              <p className="font-bold text-indigo-600 dark:text-indigo-400">
                LiveBoard AI Assistant · Grounded Calculation
              </p>
              <p className="mt-1">
                Every answer summarizes verified totals, category share percentages, and holdout-tested
                predictions directly from your selected dataset—with deterministic fallback even when
                external LLM keys are omitted.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Business Use Cases */}
      <section id="use-cases" className="bg-slate-50/80 py-20 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Built For Every Team
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Business Use Cases</h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((uc) => (
              <div key={uc.title} className="glass-card p-6">
                <h3 className="text-base font-bold">{uc.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {uc.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Platform Benefits */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              [
                ShieldCheck,
                "Strict Data Isolation",
                "JWT authentication, bcrypt hashing, magic-byte upload checks, and user-isolated storage.",
              ],
              [
                Database,
                "Original Files Preserved",
                "Cleaning creates a reproducible clean copy so raw source spreadsheets are never altered.",
              ],
              [
                Zap,
                "Fast Self-Service BI",
                "Interactive Recharts visualizations, dark mode, and one-click PDF/CSV/Excel exports.",
              ],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="glass-card p-6">
                <Icon size={24} className="text-cyan-600 dark:text-cyan-400" />
                <h3 className="mt-4 text-base font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Call-to-Action Section */}
      <section className="px-6 pb-20">
        <div className="mx-auto max-w-5xl rounded-3xl gradient-primary p-10 text-center text-white shadow-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight">
            Ready to Turn Raw Data Into Confident Decisions?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-indigo-100">
            Create your free workspace, load the synthetic DEMO DATA in one click, or upload your
            own CSV and Excel files right away.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? "/dashboard" : "/register")}
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
            >
              Get Started Free
            </button>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* 11. Footer */}
      <Footer publicMode />
    </div>
  );
}
