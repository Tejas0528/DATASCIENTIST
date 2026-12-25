import React, { useRef, useState } from "react";
import { CheckCircle2, FileSpreadsheet, UploadCloud } from "lucide-react";
import { validateDatasetFile } from "../../utils/validators";
import { formatBytes } from "../../utils/formatters";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import { SafeLottie } from "../common/Loader";

export default function FileUploader({ onUpload, uploading = false, progress = 0, uploadedDataset = null, error = "" }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFile = (file) => {
    setLocalError("");
    const validationError = validateDatasetFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    setSelectedFile(file);
    onUpload?.(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const combinedError = localError || error;

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !uploading) {
            inputRef.current?.click();
          }
        }}
        className={`glass-card flex min-h-[320px] cursor-pointer flex-col items-center justify-center border-2 border-dashed p-8 text-center transition ${
          dragOver
            ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30"
            : "border-slate-300 hover:border-indigo-400 dark:border-slate-700 dark:hover:border-indigo-500"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          aria-label="Upload dataset file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = "";
          }}
        />

        {uploading ? (
          <div className="flex flex-col items-center">
            <SafeLottie name="uploading" className="h-24 w-24" />
            <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              Uploading & Profiling Dataset...
            </h3>
            {selectedFile && (
              <p className="mt-1 text-xs text-slate-500">
                {selectedFile.name} ({formatBytes(selectedFile.size)})
              </p>
            )}
            <div className="mt-4 h-2.5 w-64 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full gradient-primary transition-all duration-200"
                style={{ width: `${Math.max(12, progress)}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {progress > 0 ? `${progress}% uploaded` : "Detecting schema and quality..."}
            </p>
          </div>
        ) : uploadedDataset ? (
          <div className="flex flex-col items-center">
            <SafeLottie name="success" loop={false} className="h-20 w-20" />
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={14} /> Upload Complete
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
              {uploadedDataset.name}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {uploadedDataset.row_count?.toLocaleString()} rows ·{" "}
              {uploadedDataset.columns?.length} columns · Quality Score{" "}
              {uploadedDataset.quality_summary?.quality_score ?? "—"}/100
            </p>
            <p className="mt-4 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Click or drop another file here to upload a new dataset
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <UploadCloud size={32} />
            </div>
            <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
              Drag & drop your business dataset
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Supports <span className="font-semibold">.CSV</span>,{" "}
              <span className="font-semibold">.XLSX</span>, and{" "}
              <span className="font-semibold">.XLS</span> files up to 25 MB. Original files are
              always preserved.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <Button variant="primary" icon={FileSpreadsheet}>
                Browse Files
              </Button>
            </div>
          </div>
        )}
      </div>

      {combinedError && <ErrorMessage title="Upload Error" message={combinedError} />}
    </div>
  );
}
