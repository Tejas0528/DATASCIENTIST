import { beforeEach, describe, expect, it } from "vitest";
import {
  formatBytes,
  formatCurrency,
  formatNumber,
  formatPercent,
  getActiveCurrency,
  setActiveCurrency,
} from "../utils/formatters";
import { isValidEmail, validateDatasetFile, validatePassword } from "../utils/validators";

describe("formatters", () => {
  beforeEach(() => {
    setActiveCurrency("USD");
  });

  it("formats currencies using active currency or explicit override", () => {
    expect(formatCurrency(1250)).toBe("$1,250");
    setActiveCurrency("EUR");
    expect(getActiveCurrency()).toBe("EUR");
    expect(formatCurrency(50)).toBe("€50.00");
    expect(formatCurrency(null)).toBe("€0.00");
    expect(formatCurrency(100, "INR")).toContain("100");
  });

  it("formats numbers, percentages, and byte sizes", () => {
    expect(formatNumber(12345.67, 1)).toBe("12,345.7");
    expect(formatPercent(12.34)).toBe("+12.3%");
    expect(formatPercent(-5.2)).toBe("-5.2%");
    expect(formatPercent(null)).toBe("—");
    expect(formatBytes(2048)).toBe("2 KB");
  });
});

describe("validators", () => {
  it("validates email and password strength", () => {
    expect(isValidEmail("analyst@company.com")).toBe(true);
    expect(isValidEmail("invalid-email")).toBe(false);
    expect(validatePassword("short1")).toBeTruthy();
    expect(validatePassword("allletters")).toBeTruthy();
    expect(validatePassword("12345678")).toBeTruthy();
    expect(validatePassword("SecurePass1")).toBe("");
  });

  it("validates dataset file extensions and empty files", () => {
    const validCsv = new File(["a,b\n1,2"], "sales.csv", { type: "text/csv" });
    const badExe = new File(["MZ"], "malware.exe", { type: "application/octet-stream" });
    const emptyCsv = new File([], "empty.csv", { type: "text/csv" });

    expect(validateDatasetFile(validCsv)).toBe("");
    expect(validateDatasetFile(badExe)).toMatch(/Unsupported file type/i);
    expect(validateDatasetFile(emptyCsv)).toMatch(/empty/i);
  });
});
