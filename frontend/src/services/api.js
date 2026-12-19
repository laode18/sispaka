import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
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
// VISITOR API (PUBLIK)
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

  submitReview: (payload) => {
    const session_token = getSessionToken();
    if (!session_token) throw new Error("Tidak ada sesi kunjungan aktif");

    const dataToSend = {
      session_token: payload.session_token || session_token,
      rating: payload.rating,
      comments: payload.comments,
      destination_id: payload.destination_id,
    };

    return api.post("/api/v1/visitors/check-out", dataToSend);
  },

  getDestinations: () => api.get("/api/v1/destinations/"),
  getDestinationGalleries: (id) =>
    api.get(`/api/v1/destinations/${id}/galleries`),
  getDestinationDetail: (id) => api.get(`/api/v1/destinations/${id}`),
  getDestinationReviews: (id) => api.get(`/api/v1/destinations/${id}/reviews`),
  getTopRecommendations: () => api.get("/api/v1/destinations/recommendations"),

  submitContact: (data) => api.post("/api/v1/contact/", data),
  getContactInfo: () => api.get("/api/v1/contact/info"),

  getCurrentWeather: () => api.get("/api/v1/weather/current"),

  getSiteContents: () => api.get("/api/v1/content/"),
  getFacilities: () => api.get("/api/v1/facilities/"),

  getGuidelines: (type, destId) => {
    let url = "/api/v1/site-guidelines/public?";
    const params = [];
    if (type) params.push(`guideline_type=${type}`);
    if (destId) params.push(`destination_id=${destId}`);
    return api.get(url + params.join("&"));
  },
};

// ==========================================
// ADMIN API (TERPROTEKSI)
// ==========================================
export const adminAPI = {
  // 1. ANALYTICS & AI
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
  getModelMetrics: () => api.get("/api/v1/analytics/model-metrics"),

  // 2. FACILITIES MANAGEMENT (Dual Delete)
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

  // 4. DESTINATIONS MANAGEMENT (Dual Delete)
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
  closeDestination: (id) => api.patch(`/api/v1/destinations/${id}/close`),
  deleteDestination: (id) => api.delete(`/api/v1/destinations/${id}`),
  getDestinationGalleries: (id) =>
    api.get(`/api/v1/destinations/${id}/galleries`),
  deleteDestinationGallery: (id) =>
    api.delete(`/api/v1/destinations/gallery/${id}`),

  // 5. QR CODE MANAGEMENT
  getQRCodes: (params) => api.get("/api/v1/qrcodes/", { params }),
  createQRCode: (data) => api.post("/api/v1/qrcodes/", data),
  downloadQRCode: (id) =>
    api.get(`/api/v1/qrcodes/${id}/download`, { responseType: "blob" }),
  toggleQRStatus: (id) => api.patch(`/api/v1/qrcodes/${id}/toggle`),
  deleteQRCode: (id) => api.delete(`/api/v1/qrcodes/${id}`),

  // 6. VISIT & MONITORING
  getVisits: (status) =>
    api.get("/api/v1/visitors/visits", { params: { status } }),
  getVisitDetail: (id) => api.get(`/api/v1/visitors/${id}/activities`),
  getActiveSessions: () => api.get("/api/v1/visitors/active-sessions"),
  getSessionDetail: (sessionId) =>
    api.get(`/api/v1/visitors/sessions/${sessionId}/detail`),

  // 7. CONTENT & GUIDELINES
  getSiteContents: () => api.get("/api/v1/content/"),
  updateSiteContent: (id, data) => api.put(`/api/v1/content/${id}`, data),
  getGuidelines: () => api.get("/api/v1/site-guidelines/admin"),
  createGuideline: (formData) =>
    api.post("/api/v1/site-guidelines/admin", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  updateGuideline: (id, formData) =>
    api.put(`/api/v1/site-guidelines/admin/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  deleteGuideline: (id) => api.delete(`/api/v1/site-guidelines/admin/${id}`),

  // 8. REPORTS & EXPORT
  exportMessages: (params) =>
    api.get("/api/v1/admin/contact/export", { params, responseType: "blob" }),
  exportVisits: () =>
    api.get("/api/v1/visitors/export-visits", { responseType: "blob" }),
  getDownloadHistory: () => api.get("/api/v1/reports/download-history"),
  logDownload: (data) => api.post("/api/v1/reports/log-download", data),

  // 9. SETTINGS & AUTH
  getSettings: (category) => api.get(`/api/v1/settings/${category}`),
  getAllSettings: () => api.get("/api/v1/settings/"),
  updateSettings: (data) => api.put("/api/v1/settings/batch", data),
  retrainAI: () => api.post("/api/v1/settings/ai/retrain"),
  updateMyProfile: (data) => api.put("/api/auth/me", data),
};

export default api;
