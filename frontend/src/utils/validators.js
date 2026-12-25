import { ALLOWED_FILE_EXTENSIONS, MAX_UPLOAD_MB } from "./constants";

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

export function validatePassword(password) {
  const val = String(password || "");
  if (val.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Za-z]/.test(val) || !/\d/.test(val)) {
    return "Password must include at least one letter and one number.";
  }
  return "";
}

export function validateDatasetFile(file) {
  if (!file) return "Please select a file to upload.";
  const lowerName = file.name.toLowerCase();
  const validExt = ALLOWED_FILE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!validExt) {
    return "Unsupported file type. Please upload a .csv, .xlsx, or .xls file.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `File exceeds the ${MAX_UPLOAD_MB} MB size limit.`;
  }
  return "";
}
