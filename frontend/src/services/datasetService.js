import api from "./api";

export const datasetService = {
  async uploadDataset(file, onUploadProgress) {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post("/datasets/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    });
    return data.data;
  },
  async loadDemoDataset() {
    const { data } = await api.post("/datasets/demo");
    return data.data;
  },
  async listDatasets() {
    const { data } = await api.get("/datasets");
    return data.data;
  },
  async getDataset(datasetId) {
    const { data } = await api.get(`/datasets/${datasetId}`);
    return data.data;
  },
  async getPreview(datasetId, limit = 50, version = "active") {
    const { data } = await api.get(`/datasets/${datasetId}/preview`, {
      params: { limit, version },
    });
    return data.data;
  },
  async renameDataset(datasetId, name) {
    const { data } = await api.patch(`/datasets/${datasetId}`, { name });
    return data.data;
  },
  async updateMapping(datasetId, mapping) {
    const { data } = await api.patch(`/datasets/${datasetId}/mapping`, mapping);
    return data.data;
  },
  async cleanDataset(datasetId, options) {
    const { data } = await api.post(`/datasets/${datasetId}/clean`, options);
    return data.data;
  },
  async deleteDataset(datasetId) {
    const { data } = await api.delete(`/datasets/${datasetId}`);
    return data;
  },
  async downloadOriginal(datasetId, filename) {
    const response = await api.get(`/datasets/${datasetId}/download`, {
      responseType: "blob",
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename || "dataset.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
