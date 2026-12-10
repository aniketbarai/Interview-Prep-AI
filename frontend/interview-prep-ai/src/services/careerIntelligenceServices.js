import axiosInstance from "../utils/axiosInstance";

// Career Intelligence Suite — thin API wrappers (follows careerAssistantServices.js style).
export const CAREER_INTELLIGENCE_API = {
  // JD Decoder
  analyzeJd: (payload) => axiosInstance.post("/api/career-intelligence/jd/analyze", payload),
  uploadJdFile: (formData) =>
    axiosInstance.post("/api/career-intelligence/jd/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  importJdUrl: (payload) => axiosInstance.post("/api/career-intelligence/jd/import-url", payload),
  listJd: (params) => axiosInstance.get("/api/career-intelligence/jd", { params }),
  getJd: (id) => axiosInstance.get(`/api/career-intelligence/jd/${id}`),
  updateJd: (id, payload) => axiosInstance.patch(`/api/career-intelligence/jd/${id}`, payload),
  deleteJd: (id) => axiosInstance.delete(`/api/career-intelligence/jd/${id}`),

  // Skill Gap Radar
  assessSkillGap: (payload) => axiosInstance.post("/api/career-intelligence/skill-gap", payload),
  assessSkillGapMultipart: (formData) =>
    axiosInstance.post("/api/career-intelligence/skill-gap", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  listSkillGaps: () => axiosInstance.get("/api/career-intelligence/skill-gap"),
  getSkillGap: (id) => axiosInstance.get(`/api/career-intelligence/skill-gap/${id}`),
  updateSelfAssessments: (id, selfAssessments) =>
    axiosInstance.patch(`/api/career-intelligence/skill-gap/${id}`, { selfAssessments }),

  // Company Intelligence
  researchCompany: (payload) =>
    axiosInstance.post("/api/career-intelligence/company/research", payload),
  listResearch: () => axiosInstance.get("/api/career-intelligence/company"),
  getResearch: (id) => axiosInstance.get(`/api/career-intelligence/company/${id}`),

  // Preparation Roadmap
  generateRoadmap: (payload) => axiosInstance.post("/api/career-intelligence/roadmap", payload),
  listRoadmaps: () => axiosInstance.get("/api/career-intelligence/roadmap"),
  getRoadmap: (id) => axiosInstance.get(`/api/career-intelligence/roadmap/${id}`),
  updateTask: (roadmapId, taskId, payload) =>
    axiosInstance.patch(`/api/career-intelligence/roadmap/${roadmapId}/tasks/${taskId}`, payload),
  regenerateRoadmap: (id) => axiosInstance.post(`/api/career-intelligence/roadmap/${id}/regenerate`),

  // Reports
  createReport: (payload) => axiosInstance.post("/api/career-intelligence/report", payload),
  listReports: (params) => axiosInstance.get("/api/career-intelligence/report", { params }),
  getReport: (id) => axiosInstance.get(`/api/career-intelligence/report/${id}`),
  exportReportUrl: (id, format) =>
    `${axiosInstance.defaults.baseURL}/api/career-intelligence/report/${id}/export?format=${format}`,

  // Overview
  getOverview: () => axiosInstance.get("/api/career-intelligence/overview"),
};
