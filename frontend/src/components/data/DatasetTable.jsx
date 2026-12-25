import React, { useState } from "react";
import {
  Check,
  Database,
  Download,
  Edit3,
  Eye,
  Trash2,
} from "lucide-react";
import { formatBytes, formatDate } from "../../utils/formatters";
import Button from "../common/Button";
import Modal from "../common/Modal";

export default function DatasetTable({
  datasets = [],
  activeDatasetId,
  onSelect,
  onInspect,
  onRename,
  onDownload,
  onDelete,
}) {
  const [renamingId, setRenamingId] = useState(null);
  const [renameText, setRenameText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const startRename = (ds) => {
    setRenamingId(ds.id);
    setRenameText(ds.name);
  };

  const commitRename = async (id) => {
    if (!renameText.trim()) return;
    setBusyId(id);
    try {
      await onRename?.(id, renameText.trim());
      setRenamingId(null);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await onDelete?.(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {datasets.map((d) => {
          const isActive = d.id === activeDatasetId;
          const qScore = d.quality_summary?.quality_score;

          return (
            <div
              key={d.id}
              className={`glass-card flex flex-col justify-between p-5 transition ${
                isActive ? "ring-2 ring-indigo-500" : "hover:shadow-md"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <Database size={20} />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {d.is_demo && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        DEMO DATA
                      </span>
                    )}
                    {d.is_cleaned && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Cleaned
                      </span>
                    )}
                    {isActive && (
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Active
                      </span>
                    )}
                  </div>
                </div>

                {renamingId === d.id ? (
                  <div className="mt-4 flex items-center gap-2">
                    <input
                      value={renameText}
                      onChange={(e) => setRenameText(e.target.value)}
                      className="h-9 flex-1 rounded-xl border border-indigo-400 bg-white px-3 text-sm font-semibold outline-none dark:bg-slate-800"
                      aria-label="Rename dataset"
                    />
                    <Button
                      size="sm"
                      loading={busyId === d.id}
                      icon={Check}
                      onClick={() => commitRename(d.id)}
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <div className="mt-4 flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {d.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => startRename(d)}
                      aria-label={`Rename ${d.name}`}
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                )}

                <p className="mt-1 truncate text-xs text-slate-400">{d.original_filename}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Rows</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                      {d.row_count?.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Columns</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                      {d.columns?.length || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-slate-400">Quality</p>
                    <p className="mt-0.5 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                      {qScore != null ? `${qScore}/100` : "—"}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-slate-400">
                  {d.file_type?.toUpperCase()} · {formatBytes(d.file_size_bytes)} · Uploaded{" "}
                  {formatDate(d.upload_date)}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Button
                  size="sm"
                  variant={isActive ? "secondary" : "primary"}
                  className="flex-1"
                  onClick={() => onSelect?.(d.id)}
                >
                  {isActive ? "Selected" : "Use Dataset"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Eye}
                  onClick={() => onInspect?.(d.id)}
                  title="Preview & clean"
                >
                  Inspect
                </Button>
                <button
                  type="button"
                  onClick={() => onDownload?.(d.id, d.original_filename)}
                  title="Download original file"
                  aria-label={`Download ${d.name}`}
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <Download size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(d)}
                  title="Delete dataset"
                  aria-label={`Delete ${d.name}`}
                  className="rounded-lg border border-slate-200 p-2 text-rose-500 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-950/40"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Dataset"
        subtitle="This removes the dataset and its cached insights, recommendations, and chat history."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyId === deleteTarget?.id}
              onClick={confirmDelete}
            >
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Are you sure you want to delete{" "}
          <span className="font-bold text-slate-900 dark:text-white">
            {deleteTarget?.name}
          </span>
          ?
        </p>
      </Modal>
    </>
  );
}
