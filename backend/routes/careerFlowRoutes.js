// Guided Career Intelligence flow routes — mounted at /api/career-intelligence/flow.
//
//   1  POST   /resume                     upload/paste resume → parsed profile + skill analysis
//   2  POST   /:id/jd                     decode & save the job description for this flow
//   3  POST   /:id/gap                    deterministic skill-gap radar (resume ↔ JD)
//   4  POST   /:id/company                company details (JD + online presence + web)
//   5  POST   /:id/preparation            day-by-day plan + question bank
//
// Flow lifecycle: GET /, POST /, GET /:id, DELETE /:id.

const express = require("express");
const { protect } = require("../middlewares/authMiddleware");
const { rateLimit } = require("../middlewares/rateLimitMiddleware");
const uploadResume = require("../middlewares/uploadResumeMiddleware");

const {
  listFlows,
  createFlow,
  getFlow,
  deleteFlow,
  analyzeResume,
  attachResume,
  listResumes,
  getResume,
  decodeFlowJd,
  extractFlowJdFile,
  importFlowJdUrl,
  analyzeGap,
  updateSelfAssessment,
  researchFlowCompany,
  companyFromKnowledge,
  generatePreparation,
  updatePrepTask,
  exportPreparation,
} = require("../controllers/careerFlowController");

const router = express.Router();

// Multer errors (bad type / oversized) must surface as 400s, not 500s.
const handleUpload = (mw) => (req, res, next) =>
  mw(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    return next();
  });

// Per-user AI budgets (steps 2–5 each make at most a few model calls).
const aiLimit = rateLimit({ name: "flow-ai", windowMs: 10 * 60 * 1000, max: 20 });
const researchLimit = rateLimit({ name: "flow-research", windowMs: 10 * 60 * 1000, max: 10 });

// --- Step 1: resume → current skill analysis ---
router.get("/resumes", protect, listResumes);
router.get("/resumes/:id", protect, getResume);
router.post("/resume", protect, aiLimit, handleUpload(uploadResume.single("resume")), analyzeResume);

// --- Flow lifecycle ---
router.get("/", protect, listFlows);
router.post("/", protect, createFlow);
router.get("/:id", protect, getFlow);
router.delete("/:id", protect, deleteFlow);
router.post("/:id/resume", protect, attachResume);

// --- Step 2: JD Decoder ---
router.post("/:id/jd", protect, aiLimit, decodeFlowJd);
router.post("/:id/jd/upload", protect, handleUpload(uploadResume.single("file")), extractFlowJdFile);
router.post("/:id/jd/import-url", protect, researchLimit, importFlowJdUrl);

// --- Step 3: Skill Gap Radar ---
router.post("/:id/gap", protect, aiLimit, analyzeGap);
router.patch("/:id/gap/self-assessment", protect, updateSelfAssessment);

// --- Step 4: Company Details ---
router.post("/:id/company", protect, researchLimit, researchFlowCompany);
router.post("/:id/company/knowledge-only", protect, researchLimit, companyFromKnowledge);

// --- Step 5: Preparation Details ---
router.post("/:id/preparation", protect, aiLimit, generatePreparation);
router.patch("/:id/preparation/tasks/:taskId", protect, updatePrepTask);
router.get("/:id/preparation/export", protect, exportPreparation);

module.exports = router;
