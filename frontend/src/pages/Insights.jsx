import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AIInsights from "../ai/AIInsights";
import { useDataset } from "../hooks/useDataset";
import { aiService } from "../services/aiService";
import { extractErrorMessage } from "../services/api";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Loader from "../components/common/Loader";

export default function Insights() {
  const navigate = useNavigate();
  const { activeDatasetId, searchQuery } = useDataset();
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchInsights = async (forceRefresh = false) => {
    if (!activeDatasetId) return;
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await aiService.getInsights(activeDatasetId, forceRefresh);
      setInsights(res || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to generate AI insights."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInsights(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDatasetId]);

  if (!activeDatasetId) {
    return (
      <EmptyState
        title="No active dataset"
        description="Select or upload a dataset to generate AI-powered business insights."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  if (loading) {
    return (
      <Loader
        variant="ai-thinking"
        text="Generating grounded AI business insights..."
        subtext="Evaluating KPI shifts, category share, anomalies, and trends"
      />
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={() => fetchInsights(false)} />;
  }

  const visibleInsights = searchQuery.trim()
    ? insights.filter((ins) =>
        `${ins.title} ${ins.description} ${ins.evidence} ${ins.type} ${ins.related_metric}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      )
    : insights;

  return (
    <AIInsights
      insights={visibleInsights}
      onRefresh={() => fetchInsights(true)}
      refreshing={refreshing}
    />
  );
}
