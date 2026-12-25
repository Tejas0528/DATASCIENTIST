const SUPPORTED_CURRENCIES = new Set(["USD", "EUR", "GBP", "INR"]);
let activeCurrency =
  (typeof window !== "undefined" && localStorage.getItem("liveboard_currency")) || "USD";
if (!SUPPORTED_CURRENCIES.has(activeCurrency)) activeCurrency = "USD";

export function getActiveCurrency() {
  return activeCurrency;
}

export function setActiveCurrency(currency) {
  const next = SUPPORTED_CURRENCIES.has(currency) ? currency : "USD";
  activeCurrency = next;
  if (typeof window !== "undefined") {
    localStorage.setItem("liveboard_currency", next);
  }
}

export function formatCurrency(value, currency = getActiveCurrency()) {
  const resolvedCurrency = SUPPORTED_CURRENCIES.has(currency) ? currency : "USD";
  const num =
    value === null || value === undefined || Number.isNaN(Number(value)) ? 0 : Number(value);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: resolvedCurrency,
    maximumFractionDigits: Math.abs(num) >= 1000 ? 0 : 2,
  }).format(num);
}

export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "0";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: decimals,
  }).format(Number(value));
}

export function formatCompactNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value));
}

export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  const num = Number(value);
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(1)}%`;
}

export function formatDate(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString);
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
