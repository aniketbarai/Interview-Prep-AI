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

// ---------------------------------------------------------------------------
// Guided 5-step Career Intelligence flow
//  1 resume → 2 JD → 3 skill gap → 4 company → 5 preparation
// ---------------------------------------------------------------------------
export const CAREER_FLOW_API = {
  // Step 1 — resume → current skill analysis
  analyzeResume: (payload) => axiosInstance.post("/api/career-intelligence/flow/resume", payload),
  analyzeResumeFile: (formData) =>
    axiosInstance.post("/api/career-intelligence/flow/resume", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  listResumes: () => axiosInstance.get("/api/career-intelligence/flow/resumes"),
  getResume: (id) => axiosInstance.get(`/api/career-intelligence/flow/resumes/${id}`),

  // Flow lifecycle
  listFlows: () => axiosInstance.get("/api/career-intelligence/flow"),
  createFlow: (payload) => axiosInstance.post("/api/career-intelligence/flow", payload || {}),
  getFlow: (id) => axiosInstance.get(`/api/career-intelligence/flow/${id}`),
  deleteFlow: (id) => axiosInstance.delete(`/api/career-intelligence/flow/${id}`),
  attachResume: (id, resumeProfileId) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/resume`, { resumeProfileId }),

  // Step 2 — JD
  decodeJd: (id, payload) => axiosInstance.post(`/api/career-intelligence/flow/${id}/jd`, payload),
  uploadJdFile: (id, formData) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/jd/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  importJdUrl: (id, url) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/jd/import-url`, { url }),

  // Step 3 — skill gap
  analyzeGap: (id, payload) => axiosInstance.post(`/api/career-intelligence/flow/${id}/gap`, payload || {}),
  updateSelfAssessment: (id, selfAssessments) =>
    axiosInstance.patch(`/api/career-intelligence/flow/${id}/gap/self-assessment`, { selfAssessments }),

  // Step 4 — company
  researchCompany: (id, payload) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/company`, payload || {}),
  companyKnowledgeOnly: (id, payload) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/company/knowledge-only`, payload || {}),

  // Step 5 — preparation
  generatePreparation: (id, payload) =>
    axiosInstance.post(`/api/career-intelligence/flow/${id}/preparation`, payload || {}),
  updatePrepTask: (id, taskId, payload) =>
    axiosInstance.patch(`/api/career-intelligence/flow/${id}/preparation/tasks/${taskId}`, payload),
  exportPreparationUrl: (id, format = "md") =>
    `${axiosInstance.defaults.baseURL}/api/career-intelligence/flow/${id}/preparation/export?format=${format}`,
};
