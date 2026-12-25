import React from "react";
import Lottie from "lottie-react";
import { Database } from "lucide-react";
import emptyAnim from "../../animations/empty.json";
import Button from "./Button";

export default function EmptyState({
  title = "No dataset selected",
  description = "Upload a CSV or Excel dataset, or load our synthetic DEMO DATA to explore LiveBoard AI.",
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  icon: Icon = Database,
}) {
  const isJsdom = typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "");

  return (
    <div className="glass-card flex min-h-[280px] flex-col items-center justify-center p-8 text-center">
      {!isJsdom ? (
        <div className="h-28 w-28">
          <Lottie animationData={emptyAnim} loop />
        </div>
      ) : (
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <Icon size={28} />
        </div>
      )}
      <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <Button onClick={onAction} variant="primary">
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button onClick={onSecondaryAction} variant="secondary">
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
