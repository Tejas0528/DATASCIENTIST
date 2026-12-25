import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import KPICard from "../components/dashboard/KPICard";
import DataCleaningPanel from "../components/data/DataCleaningPanel";
import { setActiveCurrency } from "../utils/formatters";
import { datasetService } from "../services/datasetService";

vi.mock("../services/datasetService", () => ({
  datasetService: {
    cleanDataset: vi.fn(),
  },
}));

describe("KPICard", () => {
  beforeEach(() => {
    setActiveCurrency("USD");
  });

  it("renders formatted KPI value, change badge, and active currency", () => {
    setActiveCurrency("EUR");
    render(
      <KPICard
        kpi={{
          label: "Total Revenue",
          value: 4500,
          previous_value: 4000,
          percentage_change: 12.5,
          trend: "up",
          format: "currency",
          explanation: "Sum of revenue column",
        }}
      />
    );

    expect(screen.getByText("Total Revenue")).toBeInTheDocument();
    expect(screen.getByText("€4,500")).toBeInTheDocument();
    expect(screen.getByText("+12.5%")).toBeInTheDocument();
    expect(screen.getByText("Sum of revenue column")).toBeInTheDocument();
  });
});

describe("DataCleaningPanel", () => {
  it("submits cleaning options and renders cleaning report metrics", async () => {
    datasetService.cleanDataset.mockResolvedValue({
      dataset: { id: "ds-1", is_cleaned: true, row_count: 9 },
      cleaning_report: {
        rows_before: 10,
        rows_after: 9,
        duplicates_removed: 1,
        new_quality_summary: { quality_score: 98.5 },
      },
    });

    const onCleaned = vi.fn();
    render(
      <DataCleaningPanel
        dataset={{
          id: "ds-1",
          row_count: 10,
          columns: ["Order Date", "Revenue"],
          quality_summary: {
            total_rows: 10,
            total_columns: 2,
            missing_values_total: 1,
            duplicate_rows: 1,
            total_outliers: 0,
            invalid_records: 0,
            quality_score: 82,
            numeric_columns: ["Revenue"],
            categorical_columns: [],
            date_columns: ["Order Date"],
          },
        }}
        onCleaned={onCleaned}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Apply Cleaning to Clean Copy/i }));

    await waitFor(() => {
      expect(screen.getByText(/Cleaning completed successfully/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Rows: 10 → 9/i)).toBeInTheDocument();
    expect(screen.getByText(/Duplicates removed: 1/i)).toBeInTheDocument();
    expect(onCleaned).toHaveBeenCalledWith(expect.objectContaining({ id: "ds-1", is_cleaned: true }));
  });
});
