import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAnalytics } from "../hooks/useAnalytics";
import { useAuth } from "../hooks/useAuth";
import { useDataset } from "../hooks/useDataset";
import { aiService } from "../services/aiService";
import { reportService } from "../services/reportService";
import { extractErrorMessage } from "../services/api";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Loader from "../components/common/Loader";
import DashboardOverview from "../components/dashboard/DashboardOverview";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { datasets, activeDataset, activeDatasetId, loadDemoDataset } = useDataset();
  const defaultHorizon = Number(user?.preferences?.default_forecast_days) || 30;
  const [dateRange, setDateRange] = useState("all");
  const [customRange, setCustomRange] = useState({ start: "", end: "" });
  const [appliedCustom, setAppliedCustom] = useState({ start: "", end: "" });

  const { overview, loading, error, refetch } = useAnalytics(
    activeDatasetId,
    dateRange,
    appliedCustom
  );

  const [insights, setInsights] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [reports, setReports] = useState([]);
  const [forecastSummary, setForecastSummary] = useState(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState("");

  useEffect(() => {
    if (!activeDatasetId) return;
    let active = true;
    Promise.allSettled([
      aiService.getInsights(activeDatasetId),
      aiService.getRecommendations(activeDatasetId),
      reportService.listReports(),
      aiService.runForecast(activeDatasetId, { metric: "revenue", horizon_days: defaultHorizon, method: "auto" }),
    ]).then(([insRes, recRes, repRes, fcRes]) => {
      if (!active) return;
      if (insRes.status === "fulfilled") setInsights(insRes.value || []);
      if (recRes.status === "fulfilled") setRecommendations(recRes.value || []);
      if (repRes.status === "fulfilled") setReports(repRes.value || []);
      if (fcRes.status === "fulfilled") setForecastSummary(fcRes.value || null);
    });
    return () => {
      active = false;
    };
  }, [activeDatasetId, defaultHorizon]);

  const handleLoadDemo = async () => {
    setDemoBusy(true);
    setDemoError("");
    try {
      await loadDemoDataset();
    } catch (err) {
      setDemoError(extractErrorMessage(err, "Could not load demo dataset."));
    } finally {
      setDemoBusy(false);
    }
  };

  if (!activeDataset) {
    return (
      <div className="space-y-4">
        {demoError && <ErrorMessage message={demoError} />}
        <EmptyState
          title="Welcome to LiveBoard AI"
          description="Upload a CSV or Excel business dataset to unlock KPIs, forecasts, and AI insights—or explore immediately with clearly labeled synthetic DEMO DATA."
          actionLabel="Upload Dataset"
          onAction={() => navigate("/upload")}
          secondaryLabel={demoBusy ? "Loading Demo..." : "Load Synthetic Demo Data"}
          onSecondaryAction={handleLoadDemo}
        />
      </div>
    );
  }

  if (loading && !overview) {
    return (
      <Loader
        variant="dashboard-loading"
        text="Calculating KPIs & intelligence..."
        subtext={`Analyzing ${activeDataset.name}`}
      />
    );
  }

  if (error) {
    return <ErrorMessage title="Dashboard Error" message={error} onRetry={refetch} />;
  }

  return (
    <DashboardOverview
      overview={overview}
      datasets={datasets}
      reports={reports}
      insights={insights}
      recommendations={recommendations}
      forecastSummary={forecastSummary}
      dateRange={dateRange}
      onDateRangeChange={setDateRange}
      customRange={customRange}
      onCustomRangeChange={setCustomRange}
      onApplyCustomRange={() => setAppliedCustom(customRange)}
    />
  );
}
