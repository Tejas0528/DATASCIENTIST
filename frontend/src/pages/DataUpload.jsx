import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Database, Sparkles } from "lucide-react";
import { useDataset } from "../hooks/useDataset";
import { datasetService } from "../services/datasetService";
import { extractErrorMessage } from "../services/api";
import Button from "../components/common/Button";
import DataPreview from "../components/data/DataPreview";
import FileUploader from "../components/data/FileUploader";

export default function DataUpload() {
  const navigate = useNavigate();
  const { refreshDatasets, loadDemoDataset } = useDataset();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedDataset, setUploadedDataset] = useState(null);
  const [error, setError] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);

  const handleUpload = async (file) => {
    setUploading(true);
    setProgress(0);
    setError("");
    setUploadedDataset(null);
    try {
      const ds = await datasetService.uploadDataset(file, (evt) => {
        if (evt.total) {
          setProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      });
      await refreshDatasets(ds.id);
      setUploadedDataset(ds);
    } catch (err) {
      setError(extractErrorMessage(err, "Upload failed."));
    } finally {
      setUploading(false);
    }
  };

  const handleDemo = async () => {
    setDemoBusy(true);
    setError("");
    try {
      const demo = await loadDemoDataset();
      setUploadedDataset(demo);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load demo dataset."));
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <FileUploader
          onUpload={handleUpload}
          uploading={uploading}
          progress={progress}
          uploadedDataset={uploadedDataset}
          error={error}
        />

        <aside className="space-y-4">
          <div className="glass-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-amber-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Explore Demo Mode
              </h3>
            </div>
            <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
              Load our synthetic Retail & SaaS dataset containing Order ID, Order Date, Product,
              Category, Quantity, Unit Price, Revenue, Customer ID, Region, and Inventory. Clearly
              labeled as <span className="font-bold">DEMO DATA</span>.
            </p>
            <Button
              variant="secondary"
              loading={demoBusy}
              onClick={handleDemo}
              icon={Database}
              className="mt-4 w-full"
            >
              Load Synthetic Demo Dataset
            </Button>
          </div>

          {uploadedDataset && (
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Next Steps</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Your dataset is active. Jump directly to the Executive Dashboard or inspect & clean
                rows.
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Button icon={ArrowRight} onClick={() => navigate("/dashboard")}>
                  Open Dashboard
                </Button>
                <Button variant="secondary" onClick={() => navigate("/datasets")}>
                  Manage & Clean Dataset
                </Button>
              </div>
            </div>
          )}
        </aside>
      </div>

      {uploadedDataset && (
        <DataPreview
          dataset={uploadedDataset}
          onDatasetUpdated={(updated) => {
            setUploadedDataset(updated);
            refreshDatasets(updated.id);
          }}
        />
      )}
    </div>
  );
}
