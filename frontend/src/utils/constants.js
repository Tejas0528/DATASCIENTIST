export const APP_NAME = import.meta.env.VITE_APP_NAME || "LiveBoard AI";
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const CHART_COLORS = [
  "#4F46E5", // Primary Indigo
  "#06B6D4", // Accent Cyan
  "#6366F1", // Secondary Indigo
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EC4899", // Pink
  "#8B5CF6", // Violet
  "#14B8A6", // Teal
];

export const DATE_RANGE_OPTIONS = [
  { value: "all", label: "All Time" },
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "12m", label: "Last 12 Months" },
  { value: "custom", label: "Custom Range" },
];

export const REPORT_TYPES = [
  { value: "business_performance", label: "Business Performance Report" },
  { value: "sales", label: "Sales Report" },
  { value: "revenue", label: "Revenue Report" },
  { value: "product_analysis", label: "Product Analysis Report" },
  { value: "customer_analysis", label: "Customer Analysis Report" },
  { value: "ai_insights", label: "AI Insights Report" },
  { value: "forecast", label: "Forecast Report" },
];

export const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: "LayoutDashboard" },
  { label: "Data Upload", path: "/upload", icon: "UploadCloud" },
  { label: "Datasets", path: "/datasets", icon: "Database" },
  { label: "Analytics", path: "/analytics", icon: "BarChart3" },
  { label: "AI Insights", path: "/insights", icon: "Sparkles" },
  { label: "Recommendations", path: "/recommendations", icon: "Lightbulb" },
  { label: "Forecasting", path: "/forecasting", icon: "TrendingUp" },
  { label: "AI Assistant", path: "/chat", icon: "MessageSquareText" },
  { label: "Reports", path: "/reports", icon: "FileSpreadsheet" },
  { label: "Settings", path: "/settings", icon: "Settings" },
];

export const MAX_UPLOAD_MB = 25;
export const ALLOWED_FILE_EXTENSIONS = [".csv", ".xlsx", ".xls"];
