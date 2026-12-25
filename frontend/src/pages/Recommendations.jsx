import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import RecommendationCard from "../ai/RecommendationCard";
import { useDataset } from "../hooks/useDataset";
import { aiService } from "../services/aiService";
import { extractErrorMessage } from "../services/api";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Loader from "../components/common/Loader";

export default function Recommendations() {
  const navigate = useNavigate();
  const { activeDatasetId, searchQuery } = useDataset();
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchRecommendations = async (forceRefresh = false) => {
    if (!activeDatasetId) return;
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await aiService.getRecommendations(activeDatasetId, forceRefresh);
      setItems(res || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load recommendations."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRecommendations(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDatasetId]);

  const handleStatusChange = async (recId, nextStatus) => {
    setError("");
    try {
      const updated = await aiService.updateRecommendationStatus(recId, nextStatus);
      setItems((prev) => prev.map((item) => (item.id === recId ? updated : item)));
    } catch (err) {
      setError(extractErrorMessage(err, "Could not update recommendation status."));
    }
  };

  if (!activeDatasetId) {
    return (
      <EmptyState
        title="No active dataset"
        description="Upload or select a dataset to receive prioritized AI business recommendations."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  if (loading) {
    return (
      <Loader
        variant="ai-thinking"
        text="Building actionable recommendations..."
        subtext="Identifying inventory gaps, revenue drivers, and growth levers"
      />
    );
  }

  const queryFiltered = searchQuery.trim()
    ? items.filter((r) =>
        `${r.title} ${r.suggested_action} ${r.category} ${r.expected_impact}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      )
    : items;

  const filtered =
    statusFilter === "All"
      ? queryFiltered
      : queryFiltered.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-5">
      {error && <ErrorMessage message={error} />}

      <div className="glass-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          {["All", "Pending", "Applied", "Dismissed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === s
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="secondary"
          icon={RefreshCw}
          loading={refreshing}
          onClick={() => fetchRecommendations(true)}
        >
          Regenerate Recommendations
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((rec, idx) => (
          <RecommendationCard
            key={rec.id || idx}
            recommendation={rec}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>
    </div>
  );
}
