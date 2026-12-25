import React from "react";
import { useNavigate } from "react-router-dom";
import ForecastPanel from "../ai/ForecastPanel";
import { useDataset } from "../hooks/useDataset";
import EmptyState from "../components/common/EmptyState";

export default function Forecasting() {
  const navigate = useNavigate();
  const { activeDataset } = useDataset();

  if (!activeDataset) {
    return (
      <EmptyState
        title="No active dataset"
        description="Select or upload a time-stamped dataset to generate 7–90 day predictive forecasts."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
      />
    );
  }

  return <ForecastPanel dataset={activeDataset} />;
}
