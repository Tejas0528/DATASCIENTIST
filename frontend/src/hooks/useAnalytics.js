import { useCallback, useEffect, useState } from "react";
import { analyticsService } from "../services/analyticsService";
import { extractErrorMessage } from "../services/api";

export function useAnalytics(datasetId, dateRange = "all", customRange = null) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchOverview = useCallback(async () => {
    if (!datasetId) {
      setOverview(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = { date_range: dateRange };
      if (dateRange === "custom" && customRange?.start && customRange?.end) {
        params.start_date = customRange.start;
        params.end_date = customRange.end;
      }
      const res = await analyticsService.getOverview(datasetId, params);
      setOverview(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load dashboard analytics."));
    } finally {
      setLoading(false);
    }
  }, [datasetId, dateRange, customRange?.start, customRange?.end]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  return { overview, loading, error, refetch: fetchOverview };
}
