// Career Intelligence Suite routes — mounted at /api/career-intelligence.
// Every route is authenticated (protect) and AI-heavy routes are rate limited.

const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const { rateLimit } = require("../middlewares/rateLimitMiddleware");
const uploadResume = require("../middlewares/uploadResumeMiddleware");

const {
  analyzeJd,
  extractJdFile,
  importJdUrl,
  listJd,
  getJd,
  updateJd,
  deleteJd,
  assessSkillGap,
  listSkillGaps,
  getSkillGap,
  updateSelfAssessments,
  researchCompanyEndpoint,
  listResearch,
  getResearch,
  generateRoadmap,
  listRoadmaps,
  getRoadmap,
  updateTask,
  regenerateRoadmap,
  createReport,
  listReports,
  getReport,
  exportReport,
  overview,
} = require("../controllers/careerIntelligenceController");

const router = express.Router();

// Multer errors (bad type / oversized file) should surface as 400s, not 500s.
const handleUpload = (mw) => (req, res, next) =>
  mw(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    return next();
  });

// AI-heavy limiters (per user).
const aiLimit = rateLimit({ name: "career-ai", windowMs: 10 * 60 * 1000, max: 15 });
const researchLimit = rateLimit({ name: "career-research", windowMs: 10 * 60 * 1000, max: 8 });

// --- JD Decoder ---
router.post("/jd/analyze", protect, aiLimit, analyzeJd);
router.post("/jd/upload", protect, handleUpload(uploadResume.single("file")), extractJdFile);
router.post("/jd/import-url", protect, researchLimit, importJdUrl);
router.get("/jd", protect, listJd);
router.get("/jd/:id", protect, getJd);
router.patch("/jd/:id", protect, updateJd);
router.delete("/jd/:id", protect, deleteJd);

// --- Skill Gap Radar (optional multipart resume file) ---
router.post("/skill-gap", protect, aiLimit, handleUpload(uploadResume.single("resume")), assessSkillGap);
router.get("/skill-gap", protect, listSkillGaps);
router.get("/skill-gap/:id", protect, getSkillGap);
router.patch("/skill-gap/:id", protect, updateSelfAssessments);

// --- Company Interview Intelligence ---
router.post("/company/research", protect, researchLimit, researchCompanyEndpoint);
router.get("/company", protect, listResearch);
router.get("/company/:id", protect, getResearch);

// --- Preparation Roadmap ---
router.post("/roadmap", protect, aiLimit, generateRoadmap);
router.get("/roadmap", protect, listRoadmaps);
router.get("/roadmap/:id", protect, getRoadmap);
router.patch("/roadmap/:id/tasks/:taskId", protect, updateTask);
router.post("/roadmap/:id/regenerate", protect, aiLimit, regenerateRoadmap);

// --- Career Intelligence Report ---
router.post("/report", protect, aiLimit, createReport);
router.get("/report", protect, listReports);
router.get("/report/:id", protect, getReport);
router.get("/report/:id/export", protect, exportReport);

// --- Overview dashboard ---
router.get("/overview", protect, overview);

module.exports = router;
