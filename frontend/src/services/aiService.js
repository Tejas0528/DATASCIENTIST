import api from "./api";

export const aiService = {
  async getInsights(datasetId, refresh = false) {
    const { data } = await api.get(`/ai/insights/${datasetId}`, {
      params: { refresh },
    });
    return data.data;
  },
  async getRecommendations(datasetId, refresh = false) {
    const { data } = await api.get(`/ai/recommendations/${datasetId}`, {
      params: { refresh },
    });
    return data.data;
  },
  async updateRecommendationStatus(recommendationId, status) {
    const { data } = await api.patch(`/ai/recommendations/${recommendationId}`, { status });
    return data.data;
  },
  async runForecast(datasetId, payload) {
    const { data } = await api.post(`/ai/forecast/${datasetId}`, payload);
    return data.data;
  },
  async askChatbot(datasetId, question, dateRange = "all") {
    const { data } = await api.post("/ai/chat", {
      dataset_id: datasetId,
      question,
      date_range: dateRange,
    });
    return data.data;
  },
  async getChatHistory(datasetId) {
    const { data } = await api.get("/ai/chat/history", {
      params: { dataset_id: datasetId },
    });
    return data.data;
  },
  async clearChatHistory(datasetId) {
    const { data } = await api.delete("/ai/chat/history", {
      params: { dataset_id: datasetId },
    });
    return data;
  },
};
