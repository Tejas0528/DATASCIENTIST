import api from "./api";

export const analyticsService = {
  async getOverview(datasetId, params = {}) {
    const { data } = await api.get(`/analytics/${datasetId}/overview`, { params });
    return data.data;
  },
  async getStatistics(datasetId) {
    const { data } = await api.get(`/analytics/${datasetId}/statistics`);
    return data.data;
  },
  async getTrends(datasetId, granularity = "auto") {
    const { data } = await api.get(`/analytics/${datasetId}/trends`, {
      params: { granularity },
    });
    return data.data;
  },
  async getCorrelations(datasetId) {
    const { data } = await api.get(`/analytics/${datasetId}/correlations`);
    return data.data;
  },
  async getQuality(datasetId) {
    const { data } = await api.get(`/analytics/${datasetId}/quality`);
    return data.data;
  },
};
