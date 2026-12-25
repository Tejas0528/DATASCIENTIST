import api from "./api";

export const reportService = {
  async generateReport(payload) {
    const { data } = await api.post("/reports/generate", payload);
    return data.data;
  },
  async listReports() {
    const { data } = await api.get("/reports");
    return data.data;
  },
  async downloadReport(reportId, filename) {
    const response = await api.get(`/reports/${reportId}/download`, {
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || "liveboard_report.pdf");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
