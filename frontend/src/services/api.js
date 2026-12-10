import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

const getSessionToken = () => sessionStorage.getItem("visitor_session_token");

// ==========================================
// REQUEST INTERCEPTOR
// ==========================================
api.interceptors.request.use(
  (config) => {
    const adminToken =
      localStorage.getItem("admin_token") ||
      sessionStorage.getItem("admin_token");

    if (adminToken) {
      config.headers.Authorization = `Bearer ${adminToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ==========================================
// VISITOR API
// ==========================================
export const visitorAPI = {
  checkIn: (data) => api.post("/api/v1/visitors/check-in", data),

  trackActivity: (qr_code_string) => {
    const session_token = getSessionToken();
    if (!session_token) throw new Error("Tidak ada sesi kunjungan aktif");
    return api.post("/api/v1/visitors/track-activity", {
      session_token,
      qr_code_string,
    });
  },

  checkOut: (rating, comments) => {
    const session_token = getSessionToken();
    if (!session_token) throw new Error("Tidak ada sesi kunjungan aktif");
    return api.post("/api/v1/visitors/check-out", {
      session_token,
      rating,
      comments,
    });
  },

  getDestinations: () => api.get("/api/v1/destinations/"),
  getDestinationDetail: (id) => api.get(`/api/v1/destinations/${id}`),
  submitContact: (data) => api.post("/api/v1/contact/", data),
  getContactInfo: () => api.get("/api/v1/contact/info"),
  submitReview: (data) => api.post("/api/v1/visitors/check-out", data),
  getDestinationReviews: (id) => api.get(`/api/v1/destinations/${id}/reviews`),
  getCurrentWeather: () => api.get("/api/v1/weather/current"),
  getTopRecommendations: () => api.get("/api/v1/destinations/recommendations"),

  getSiteContents: () => api.get("/api/v1/content/"),
  getFacilities: () => api.get("/api/v1/facilities/"),
};

// ==========================================
// ADMIN API
// ==========================================
export const adminAPI = {
  // 1. ANALYTICS & AI (REAL DATA)
  getDashboardStats: () => api.get("/api/v1/analytics/dashboard-stats"),
  getAnalyticsTrends: (days = 7) =>
    api.get(`/api/v1/analytics/trends?days=${days}`),
  getDestDistribution: () =>
    api.get("/api/v1/analytics/destination-distribution"),
  getHourlyPattern: () => api.get("/api/v1/analytics/hourly-pattern"),
  getPopularDestinations: () =>
    api.get("/api/v1/analytics/popular-destinations"),
  getSustainabilityMetrics: (periodDays = 30) =>
    api.get(
      `/api/v1/analytics/sustainability-metrics?period_days=${periodDays}`,
    ),
  getPopularRoutes: (limit = 4) =>
    api.get(`/api/v1/analytics/popular-routes?limit=${limit}`),
  getRecommendations: (periodDays = 30) =>
    api.get(`/api/v1/analytics/recommendations?period_days=${periodDays}`),
  getMonthlyVisits: () => api.get("/api/v1/analytics/monthly-visits"),
  getWeatherVisits: () => api.get("/api/v1/analytics/weather-visits"),

  // 2. FACILITIES MANAGEMENT
  getFacilities: () => api.get("/api/v1/facilities/"),
  createFacility: (data) => api.post("/api/v1/facilities/", data),
  updateFacility: (id, data) => api.put(`/api/v1/facilities/${id}`, data),
  deleteFacility: (id) => api.delete(`/api/v1/facilities/${id}`),

  // 3. CONTACT MESSAGES
  getContactMessages: (params) => api.get("/api/v1/admin/contact/", { params }),
  getContactStats: () => api.get("/api/v1/admin/contact/stats"),
  getContactDetail: (id) => api.get(`/api/v1/admin/contact/${id}`),
  replyToMessage: (id, data) =>
    api.post(`/api/v1/admin/contact/${id}/reply`, data),
  deleteMessage: (id) => api.delete(`/api/v1/admin/contact/${id}`),

  // 4. DESTINASI MANAGEMENT
  getDestinations: (includeAll = true) =>
    api.get("/api/v1/destinations/", { params: { include_all: includeAll } }),
  createDestination: (formData) =>
    api.post("/api/v1/destinations/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  addDestinationGallery: (id, formData) =>
    api.post(`/api/v1/destinations/${id}/gallery`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  updateDestination: (id, formData) =>
    api.put(`/api/v1/destinations/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteDestination: (id) => api.delete(`/api/v1/destinations/${id}`),

  // 5. QR CODE MANAGEMENT
  getQRCodes: (params) => api.get("/api/v1/qrcodes/", { params }),
  createQRCode: (data) => api.post("/api/v1/qrcodes/", data),
  downloadQRCode: (id) =>
    api.get(`/api/v1/qrcodes/${id}/download`, { responseType: "blob" }),
  toggleQRStatus: (id) => api.patch(`/api/v1/qrcodes/${id}/toggle`),
  deleteQRCode: (id) => api.delete(`/api/v1/qrcodes/${id}`),

  // 6. VISIT & MONITORING MANAGEMENT
  getVisits: (status) =>
    api.get("/api/v1/visitors/visits", { params: { status } }),
  getVisitDetail: (id) => api.get(`/api/v1/visitors/${id}/activities`),
  getActiveSessions: () => api.get("/api/v1/visitors/active-sessions"),
  getSessionDetail: (sessionId) =>
    api.get(`/api/v1/visitors/sessions/${sessionId}/detail`),

  // 7. CONTENT MANAGEMENT
  getSiteContents: () => api.get("/api/v1/content/"),
  updateSiteContent: (id, data) => api.put(`/api/v1/content/${id}`, data),

  // 8. REPORTS & EXPORT
  exportMessages: (params) =>
    api.get("/api/v1/admin/contact/export", { params, responseType: "blob" }),
  exportVisits: () =>
    api.get("/api/v1/visitors/export-visits", { responseType: "blob" }),
  getDownloadHistory: () => api.get("/api/v1/reports/download-history"),
  logDownload: (data) => api.post("/api/v1/reports/log-download", data),

  // 9. SETTINGS & AUTH MANAGEMENT
  getSettings: (category) => api.get(`/api/v1/settings/${category}`),
  getAllSettings: () => api.get("/api/v1/settings/"),
  updateSettings: (data) => api.put("/api/v1/settings/batch", data),
  retrainAI: () => api.post("/api/v1/settings/ai/retrain"),
  updateMyProfile: (data) => api.put("/api/auth/me", data),

  // 10. AI MODEL METRICS
  getModelMetrics: () => api.get("/api/v1/analytics/model-metrics"),
};

export default api;
