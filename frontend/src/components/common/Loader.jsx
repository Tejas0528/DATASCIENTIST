import React from "react";
import Lottie from "lottie-react";
import loadingAnim from "../../animations/loading.json";
import uploadingAnim from "../../animations/uploading.json";
import aiThinkingAnim from "../../animations/ai-thinking.json";
import dashboardLoadingAnim from "../../animations/dashboard-loading.json";
import successAnim from "../../animations/success.json";
import chatbotAnim from "../../animations/chatbot.json";

const ANIMATIONS = {
  loading: loadingAnim,
  uploading: uploadingAnim,
  "ai-thinking": aiThinkingAnim,
  "dashboard-loading": dashboardLoadingAnim,
  success: successAnim,
  chatbot: chatbotAnim,
};

class LottieErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function SafeLottie({ name = "loading", className = "h-20 w-20", loop = true }) {
  const data = ANIMATIONS[name] || loadingAnim;
  const cssFallback = (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600 dark:border-indigo-950 dark:border-t-indigo-400" />
    </div>
  );

  // jsdom lacks canvas 2d context unless mocked; render crisp CSS fallback in tests
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "")) {
    return cssFallback;
  }

  return (
    <LottieErrorBoundary fallback={cssFallback}>
      <Lottie animationData={data} loop={loop} className={className} />
    </LottieErrorBoundary>
  );
}

export default function Loader({
  text = "Loading...",
  subtext = "",
  variant = "loading",
  size = "md",
  fullScreen = false,
}) {
  const sizeCls = size === "sm" ? "h-12 w-12" : size === "lg" ? "h-28 w-28" : "h-20 w-20";

  const content = (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <SafeLottie name={variant} className={sizeCls} />
      {text && (
        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{text}</p>
      )}
      {subtext && (
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{subtext}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950">
        {content}
      </div>
    );
  }
  return content;
}
