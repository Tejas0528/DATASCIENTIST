import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Table2, Wand2 } from "lucide-react";
import { useDataset } from "../hooks/useDataset";
import { datasetService } from "../services/datasetService";
import { extractErrorMessage } from "../services/api";
import Button from "../components/common/Button";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import Loader from "../components/common/Loader";
import DataCleaningPanel from "../components/data/DataCleaningPanel";
import DataPreview from "../components/data/DataPreview";
import DatasetTable from "../components/data/DatasetTable";

export default function Datasets() {
  const navigate = useNavigate();
  const {
    datasets,
    activeDatasetId,
    loadingDatasets,
    searchQuery,
    selectDataset,
    refreshDatasets,
    loadDemoDataset,
  } = useDataset();

  const [inspectedId, setInspectedId] = useState(null);
  const [inspectTab, setInspectTab] = useState("preview");
  const [error, setError] = useState("");

  const filteredDatasets = searchQuery.trim()
    ? datasets.filter((d) =>
        `${d.name} ${d.original_filename}`.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : datasets;

  const inspectedDataset =
    datasets.find((d) => d.id === (inspectedId || activeDatasetId)) || null;

  const handleRename = async (id, name) => {
    setError("");
    try {
      await datasetService.renameDataset(id, name);
      await refreshDatasets();
    } catch (err) {
      setError(extractErrorMessage(err, "Rename failed."));
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await datasetService.deleteDataset(id);
      if (inspectedId === id) setInspectedId(null);
      await refreshDatasets();
    } catch (err) {
      setError(extractErrorMessage(err, "Delete failed."));
    }
  };

  const handleDownload = async (id, filename) => {
    setError("");
    try {
      await datasetService.downloadOriginal(id, filename);
    } catch (err) {
      setError(extractErrorMessage(err, "Download failed."));
    }
  };

  if (loadingDatasets && datasets.length === 0) {
    return <Loader text="Loading your datasets..." />;
  }

  if (datasets.length === 0) {
    return (
      <EmptyState
        title="No datasets uploaded yet"
        description="Upload a CSV or Excel business file, or load the synthetic DEMO DATA to explore LiveBoard AI."
        actionLabel="Upload Dataset"
        onAction={() => navigate("/upload")}
        secondaryLabel="Load Demo Data"
        onSecondaryAction={() => loadDemoDataset()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {filteredDatasets.length} dataset{filteredDatasets.length === 1 ? "" : "s"} in your
          workspace
        </p>
        <Button icon={Plus} onClick={() => navigate("/upload")}>
          Upload New Dataset
        </Button>
      </div>

      {error && <ErrorMessage message={error} />}

      <DatasetTable
        datasets={filteredDatasets}
        activeDatasetId={activeDatasetId}
        onSelect={selectDataset}
        onInspect={(id) => {
          setInspectedId(id);
          selectDataset(id);
        }}
        onRename={handleRename}
        onDownload={handleDownload}
        onDelete={handleDelete}
      />

      {inspectedDataset && (
        <div className="space-y-4 border-t border-slate-200 pt-6 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Inspecting: {inspectedDataset.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preview rows, adjust semantic column mappings, or run guided preprocessing.
              </p>
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setInspectTab("preview")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${
                  inspectTab === "preview"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Table2 size={14} /> Preview & Mapping
              </button>
              <button
                type="button"
                onClick={() => setInspectTab("clean")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${
                  inspectTab === "clean"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Wand2 size={14} /> Data Cleaning
              </button>
            </div>
          </div>

          {inspectTab === "preview" ? (
            <DataPreview
              dataset={inspectedDataset}
              onDatasetUpdated={() => refreshDatasets(inspectedDataset.id)}
            />
          ) : (
            <DataCleaningPanel
              dataset={inspectedDataset}
              onCleaned={() => refreshDatasets(inspectedDataset.id)}
            />
          )}
        </div>
      )}
    </div>
  );
}
