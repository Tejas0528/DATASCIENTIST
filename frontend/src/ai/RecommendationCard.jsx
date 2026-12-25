import React, { useState } from "react";
import { CheckCircle2, Clock, Lightbulb, XCircle } from "lucide-react";

const STATUS_CONFIG = {
  Pending: {
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    Icon: Clock,
  },
  Applied: {
    cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  Dismissed: {
    cls: "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    Icon: XCircle,
  },
};

export default function RecommendationCard({ recommendation, onStatusChange }) {
  const [updating, setUpdating] = useState(false);
  const {
    id,
    title,
    description,
    category,
    priority,
    expected_impact,
    evidence,
    suggested_action,
    status = "Pending",
  } = recommendation;

  const st = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
  const StatusIcon = st.Icon;

  const handleUpdate = async (nextStatus) => {
    if (!onStatusChange || nextStatus === status) return;
    setUpdating(true);
    try {
      await onStatusChange(id, nextStatus);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <article
      className={`glass-card flex flex-col justify-between p-5 transition ${
        status === "Dismissed" ? "opacity-70" : "hover:shadow-md"
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Lightbulb size={18} />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {category}
              </span>
              <p className="text-[11px] font-semibold text-slate-400">{priority} Priority</p>
            </div>
          </div>

          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${st.cls}`}>
            <StatusIcon size={13} />
            {status}
          </span>
        </div>

        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>

        <div className="mt-4 space-y-2 rounded-xl bg-slate-50/90 p-3.5 text-xs dark:bg-slate-800/60">
          {suggested_action && (
            <p className="text-slate-700 dark:text-slate-200">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">Suggested Action: </span>
              {suggested_action}
            </p>
          )}
          {expected_impact && (
            <p className="text-slate-600 dark:text-slate-300">
              <span className="font-bold">Expected Impact: </span>
              {expected_impact}
            </p>
          )}
          {evidence && (
            <p className="text-slate-500 dark:text-slate-400">
              <span className="font-bold">Evidence: </span>
              {evidence}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        {["Pending", "Applied", "Dismissed"].map((s) => (
          <button
            key={s}
            type="button"
            disabled={updating}
            onClick={() => handleUpdate(s)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              status === s
                ? "bg-indigo-600 text-white"
                : "border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            Mark {s}
          </button>
        ))}
      </div>
    </article>
  );
}
