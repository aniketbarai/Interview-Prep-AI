// Career Intelligence Suite controllers.
// Conventions follow the existing app: protect middleware sets req.user /
// req.userId, responses use { success, ... }, every query is scoped to the
// authenticated user so cross-user access is impossible.

const crypto = require("crypto");
const mongoose = require("mongoose");

const JobAnalysis = require("../models/JobAnalysis");
const SkillAssessment = require("../models/SkillAssessment");
const CompanyResearch = require("../models/CompanyResearch");
const PreparationRoadmap = require("../models/PreparationRoadmap");
const CareerReport = require("../models/CareerReport");

const { decodeJobDescription } = require("../services/careerIntelligence/jdDecoderService");
const {
  assessSkills,
  recomputeWithSelfAssessments,
} = require("../services/careerIntelligence/skillGapService");
const { researchCompany } = require("../services/careerIntelligence/companyResearchService");
const {
  buildPlanSkeleton,
  enrichPlan,
  recomputeProgress,
} = require("../services/careerIntelligence/roadmapService");
const {
  buildReportData,
  exportMarkdown,
  exportHtml,
} = require("../services/careerIntelligence/careerReportService");
const { parseResumeToText } = require("../services/careerAssistantService");
const { fetchTextFromUrl } = require("../utils/ssrfGuard");
const { truncateText } = require("../utils/safeJson");

const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

const requireId = (res, id) => {
  if (!mongoose.isValidObjectId(id)) {
    fail(res, 400, "Invalid id");
    return false;
  }
  return true;
};

// ---------------------------------------------------------------------------
// JD Decoder
// ---------------------------------------------------------------------------

const analyzeJd = async (req, res) => {
  try {
    const {
      jdText,
      jobTitle = "",
      companyName = "",
      inputSource = "paste",
      inputReference = {},
    } = req.body || {};

    const text = String(jdText || "").trim();
    if (text.length < 40) {
      return fail(res, 400, "Job description is too short to analyze (min 40 characters)");
    }

    // Duplicate protection: identical analysis by the same user within 2 minutes
    // returns the existing document instead of re-billing the AI call.
    const hash = crypto.createHash("sha256").update(`${jobTitle}|${companyName}|${text}`).digest("hex");
    const recent = await JobAnalysis.findOne({
      user: req.userId,
      "inputReference.hash": hash,
      createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) },
    }).sort({ createdAt: -1 });
    if (recent) {
      return res.status(200).json({ success: true, analysis: recent, cached: true });
    }

    const { extraction, complexity, usage, promptVersion } = await decodeJobDescription({
      jobTitle,
      companyName,
      jdText: text,
    });

    const analysis = await JobAnalysis.create({
      user: req.userId,
      ...extraction,
      jobTitle: extraction.jobTitle || jobTitle,
      companyName: extraction.companyName || companyName,
      rawJobDescription: truncateText(text, 60000),
      inputSource: ["paste", "upload", "url", "manual"].includes(inputSource) ? inputSource : "paste",
      inputReference: {
        filename: String(inputReference.filename || "").slice(0, 200),
        url: String(inputReference.url || "").slice(0, 500),
        hash,
      },
      complexityScore: complexity,
      promptVersion,
      usage,
    });

    return res.status(201).json({ success: true, analysis, cached: false });
  } catch (error) {
    console.error(`[career] analyzeJd failed:`, error?.message || error);
    return fail(res, error.status || 500, error.ai ? "AI analysis failed — please retry" : error.message);
  }
};

const extractJdFile = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return fail(res, 400, "A PDF or DOCX file is required");
    }
    const text = await parseResumeToText(req.file.buffer, req.file.originalname);
    if (!text || !text.trim()) {
      return fail(res, 400, "Could not extract text from the file");
    }
    return res.status(200).json({
      success: true,
      text: truncateText(text, 60000),
      filename: req.file.originalname,
    });
  } catch (error) {
    return fail(res, error.status || 500, error.message || "File extraction failed");
  }
};

const importJdUrl = async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return fail(res, 400, "url is required");
    const page = await fetchTextFromUrl(url);
    if (!page.text || page.text.trim().length < 40) {
      return fail(res, 422, "The page did not contain enough readable text");
    }
    return res.status(200).json({
      success: true,
      text: truncateText(page.text, 60000),
      title: page.title,
      url: page.url,
    });
  } catch (error) {
    return fail(res, error.status || 500, error.message || "URL import failed");
  }
};

const listJd = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const [items, total] = await Promise.all([
      JobAnalysis.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("jobTitle companyName createdAt complexityScore.score inputSource"),
      JobAnalysis.countDocuments({ user: req.userId }),
    ]);
    return res.status(200).json({ success: true, items, total, page, limit });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getJd = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const analysis = await JobAnalysis.findOne({ _id: req.params.id, user: req.userId });
    if (!analysis) return fail(res, 404, "Analysis not found");
    return res.status(200).json({ success: true, analysis });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// Manual edits to extracted information before/after analysis.
const updateJd = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const allowed = [
      "jobTitle", "companyName", "department", "experienceRequirement", "employmentType",
      "location", "workArrangement", "requiredSkills", "preferredSkills", "responsibilities",
      "deliverables", "keywords", "education", "certifications", "softSkills",
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    updates.analysisStatus = "edited";
    const analysis = await JobAnalysis.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!analysis) return fail(res, 404, "Analysis not found");
    return res.status(200).json({ success: true, analysis });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const deleteJd = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const analysis = await JobAnalysis.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!analysis) return fail(res, 404, "Analysis not found");
    // Cascade deletes of dependent records for this user only.
    await Promise.all([
      SkillAssessment.deleteMany({ user: req.userId, jobAnalysis: analysis._id }),
      CompanyResearch.deleteMany({ user: req.userId, jobAnalysis: analysis._id }),
      PreparationRoadmap.deleteMany({ user: req.userId, jobAnalysis: analysis._id }),
      CareerReport.deleteMany({ user: req.userId, jobAnalysis: analysis._id }),
    ]);
    return res.status(200).json({ success: true, message: "Analysis and dependent records deleted" });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Skill Gap Radar
// ---------------------------------------------------------------------------

const assessSkillGap = async (req, res) => {
  try {
    const body = req.body || {};
    const jobAnalysisId = body.jobAnalysisId;
    if (!requireId(res, jobAnalysisId)) return;

    const jobAnalysis = await JobAnalysis.findOne({ _id: jobAnalysisId, user: req.userId });
    if (!jobAnalysis) return fail(res, 404, "Job analysis not found");

    let resumeText = String(body.resumeText || "").trim();
    if (!resumeText && req.file && req.file.buffer) {
      resumeText = await parseResumeToText(req.file.buffer, req.file.originalname);
    }
    if (resumeText.length > 40000) resumeText = resumeText.slice(0, 40000);

    let selfAssessments = body.selfAssessments;
    if (typeof selfAssessments === "string") {
      try {
        selfAssessments = JSON.parse(selfAssessments);
      } catch {
        selfAssessments = {};
      }
    }
    if (!selfAssessments || typeof selfAssessments !== "object") selfAssessments = {};

    const result = await assessSkills({
      jobAnalysis,
      resumeText,
      selfAssessments,
      interviewEvidence: 0,
    });

    const assessment = await SkillAssessment.create({
      user: req.userId,
      jobAnalysis: jobAnalysis._id,
      ...result,
      selfAssessments: new Map(
        Object.entries(selfAssessments).map(([k, v]) => [k, Number(v) || 0])
      ),
    });

    return res.status(201).json({ success: true, assessment });
  } catch (error) {
    console.error(`[career] assessSkillGap failed:`, error?.message || error);
    return fail(res, error.status || 500, error.ai ? "AI assessment failed — please retry" : error.message);
  }
};

const listSkillGaps = async (req, res) => {
  try {
    const items = await SkillAssessment.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("jobAnalysis readinessScore.value createdAt resumeProvided skills")
      .populate("jobAnalysis", "jobTitle companyName");
    return res.status(200).json({
      success: true,
      items: items.map((i) => ({
        _id: i._id,
        jobAnalysis: i.jobAnalysis,
        readinessScore: i.readinessScore?.value ?? 0,
        skillCount: i.skills?.length ?? 0,
        resumeProvided: i.resumeProvided,
        createdAt: i.createdAt,
      })),
    });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getSkillGap = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const assessment = await SkillAssessment.findOne({ _id: req.params.id, user: req.userId }).populate(
      "jobAnalysis",
      "jobTitle companyName"
    );
    if (!assessment) return fail(res, 404, "Assessment not found");
    return res.status(200).json({ success: true, assessment });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// User self-assessment updates — deterministic recompute, no AI call.
const updateSelfAssessments = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const assessment = await SkillAssessment.findOne({ _id: req.params.id, user: req.userId });
    if (!assessment) return fail(res, 404, "Assessment not found");

    const incoming = req.body?.selfAssessments;
    if (!incoming || typeof incoming !== "object") {
      return fail(res, 400, "selfAssessments object is required");
    }
    for (const [k, v] of Object.entries(incoming)) {
      assessment.selfAssessments.set(k, Number(v) || 0);
    }
    recomputeWithSelfAssessments(assessment, incoming);
    await assessment.save();

    // Dependents built on old numbers are flagged, never silently trusted.
    await CareerReport.updateMany(
      { user: req.userId, skillAssessment: assessment._id },
      { $set: { stale: true } }
    );

    return res.status(200).json({ success: true, assessment });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Company Interview Intelligence
// ---------------------------------------------------------------------------

const CACHE_DAYS = Number(process.env.COMPANY_RESEARCH_CACHE_DAYS) || 7;

const researchCompanyEndpoint = async (req, res) => {
  try {
    const {
      companyName,
      companyWebsite = "",
      jobTitle = "",
      location = "",
      targetInterviewDate = null,
      jobAnalysisId = null,
      refresh = false,
    } = req.body || {};

    if (!companyName || !String(companyName).trim()) {
      return fail(res, 400, "companyName is required");
    }

    let jobAnalysis = null;
    if (jobAnalysisId) {
      if (!requireId(res, jobAnalysisId)) return;
      jobAnalysis = await JobAnalysis.findOne({ _id: jobAnalysisId, user: req.userId });
      if (!jobAnalysis) return fail(res, 404, "Job analysis not found");
    }

    // Cache: reuse this user's recent research for the same company + role.
    if (!refresh) {
      const cached = await CompanyResearch.findOne({
        user: req.userId,
        companyName: new RegExp(`^${String(companyName).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
        jobTitle: String(jobTitle || ""),
        researchDate: { $gte: new Date(Date.now() - CACHE_DAYS * 24 * 60 * 60 * 1000) },
      }).sort({ researchDate: -1 });
      if (cached) {
        return res.status(200).json({ success: true, research: cached, cached: true });
      }
    }

    const jdSummary = jobAnalysis
      ? [
          jobAnalysis.jobTitle && `Role: ${jobAnalysis.jobTitle}`,
          (jobAnalysis.requiredSkills || []).length &&
            `Required skills: ${jobAnalysis.requiredSkills.map((s) => s.name).join(", ")}`,
          (jobAnalysis.responsibilities || []).length &&
            `Responsibilities: ${jobAnalysis.responsibilities.slice(0, 8).join("; ")}`,
        ]
          .filter(Boolean)
          .join("\n")
      : "";

    const result = await researchCompany({
      companyName: String(companyName).trim(),
      companyWebsite: String(companyWebsite || "").trim(),
      jobTitle: String(jobTitle || (jobAnalysis && jobAnalysis.jobTitle) || ""),
      location: String(location || (jobAnalysis && jobAnalysis.location) || ""),
      jdSummary,
    });

    const research = await CompanyResearch.create({
      user: req.userId,
      jobAnalysis: jobAnalysis ? jobAnalysis._id : null,
      companyName: String(companyName).trim(),
      companyWebsite,
      jobTitle: result.jobTitle || String(jobTitle || ""),
      location,
      targetInterviewDate: targetInterviewDate ? new Date(targetInterviewDate) : null,
      ...result,
    });

    return res.status(201).json({ success: true, research, cached: false });
  } catch (error) {
    console.error(`[career] researchCompany failed:`, error?.message || error);
    return fail(res, error.status || 500, error.ai ? "AI research failed — please retry" : error.message);
  }
};

const listResearch = async (req, res) => {
  try {
    const items = await CompanyResearch.find({ user: req.userId })
      .sort({ researchDate: -1 })
      .limit(50)
      .select("companyName jobTitle researchStatus researchDate sources scorecard.overall");
    return res.status(200).json({ success: true, items });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getResearch = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const research = await CompanyResearch.findOne({ _id: req.params.id, user: req.userId });
    if (!research) return fail(res, 404, "Research not found");
    return res.status(200).json({ success: true, research });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Preparation Roadmap
// ---------------------------------------------------------------------------

const generateRoadmap = async (req, res) => {
  try {
    const {
      jobAnalysisId,
      skillAssessmentId,
      duration = 7,
      hoursPerDay = 2,
      targetInterviewDate = null,
    } = req.body || {};

    if (!requireId(res, jobAnalysisId) || !requireId(res, skillAssessmentId)) return;

    const [jobAnalysis, assessment] = await Promise.all([
      JobAnalysis.findOne({ _id: jobAnalysisId, user: req.userId }),
      SkillAssessment.findOne({ _id: skillAssessmentId, user: req.userId }),
    ]);
    if (!jobAnalysis) return fail(res, 404, "Job analysis not found");
    if (!assessment) return fail(res, 404, "Skill assessment not found");

    const plan = buildPlanSkeleton({
      assessment,
      duration: [7, 14, 30].includes(Number(duration)) ? Number(duration) : 7,
      hoursPerDay,
      targetInterviewDate: targetInterviewDate ? new Date(targetInterviewDate) : null,
    });
    await enrichPlan({ plan, jobTitle: jobAnalysis.jobTitle, companyName: jobAnalysis.companyName });

    const roadmap = await PreparationRoadmap.create({
      user: req.userId,
      jobAnalysis: jobAnalysis._id,
      skillAssessment: assessment._id,
      duration: plan.duration,
      hoursPerDay: plan.hoursPerDay,
      targetInterviewDate: plan.targetInterviewDate,
      days: plan.days,
      completionPercentage: 0,
      promptVersion: plan.promptVersion,
    });

    return res.status(201).json({ success: true, roadmap });
  } catch (error) {
    console.error(`[career] generateRoadmap failed:`, error?.message || error);
    return fail(res, error.status || 500, error.message);
  }
};

const listRoadmaps = async (req, res) => {
  try {
    const items = await PreparationRoadmap.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(30)
      .select("jobAnalysis duration completionPercentage targetInterviewDate createdAt")
      .populate("jobAnalysis", "jobTitle companyName");
    return res.status(200).json({ success: true, items });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getRoadmap = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const roadmap = await PreparationRoadmap.findOne({ _id: req.params.id, user: req.userId }).populate(
      "jobAnalysis",
      "jobTitle companyName"
    );
    if (!roadmap) return fail(res, 404, "Roadmap not found");
    return res.status(200).json({ success: true, roadmap });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// Mark complete / edit / reschedule a single task.
const updateTask = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const roadmap = await PreparationRoadmap.findOne({ _id: req.params.id, user: req.userId });
    if (!roadmap) return fail(res, 404, "Roadmap not found");

    let task = null;
    let taskDay = null;
    for (const day of roadmap.days) {
      const found = day.tasks.id(req.params.taskId);
      if (found) {
        task = found;
        taskDay = day;
        break;
      }
    }
    if (!task) return fail(res, 404, "Task not found");

    const { completed, title, description, notes, moveToDate } = req.body || {};

    if (completed !== undefined) {
      task.completed = !!completed;
      task.completedAt = task.completed ? new Date() : null;
    }
    if (typeof title === "string" && title.trim()) {
      task.title = title.trim().slice(0, 200);
      task.userEdited = true;
    }
    if (typeof description === "string") {
      task.description = description.slice(0, 2000);
      task.userEdited = true;
    }
    if (typeof notes === "string") task.notes = notes.slice(0, 2000);

    if (moveToDate !== undefined && moveToDate !== null) {
      const targetDay = roadmap.days.find((d) => d.date === String(moveToDate));
      if (!targetDay) return fail(res, 400, "moveToDate must match an existing day in the plan");
      task.rescheduledFrom = taskDay.day;
      taskDay.tasks = taskDay.tasks.filter((t) => String(t._id) !== String(task._id));
      targetDay.tasks.push(task);
    }

    recomputeProgress(roadmap);
    await roadmap.save();
    return res.status(200).json({ success: true, roadmap });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const regenerateRoadmap = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const roadmap = await PreparationRoadmap.findOne({ _id: req.params.id, user: req.userId });
    if (!roadmap) return fail(res, 404, "Roadmap not found");
    const [jobAnalysis, assessment] = await Promise.all([
      JobAnalysis.findOne({ _id: roadmap.jobAnalysis, user: req.userId }),
      SkillAssessment.findOne({ _id: roadmap.skillAssessment, user: req.userId }),
    ]);
    if (!jobAnalysis || !assessment) return fail(res, 404, "Linked analysis missing");

    const plan = buildPlanSkeleton({
      assessment,
      duration: roadmap.duration,
      hoursPerDay: roadmap.hoursPerDay,
      targetInterviewDate: roadmap.targetInterviewDate,
    });
    await enrichPlan({ plan, jobTitle: jobAnalysis.jobTitle, companyName: jobAnalysis.companyName });

    roadmap.days = plan.days;
    roadmap.completionPercentage = 0;
    roadmap.regenerateCount = (roadmap.regenerateCount || 0) + 1;
    await roadmap.save();

    return res.status(200).json({ success: true, roadmap });
  } catch (error) {
    return fail(res, error.status || 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Career Intelligence Report
// ---------------------------------------------------------------------------

const createReport = async (req, res) => {
  try {
    const { jobAnalysisId, skillAssessmentId, companyResearchId, roadmapId } = req.body || {};
    if (!requireId(res, jobAnalysisId)) return;

    const jobAnalysis = await JobAnalysis.findOne({ _id: jobAnalysisId, user: req.userId });
    if (!jobAnalysis) return fail(res, 404, "Job analysis not found");

    const [assessment, research, roadmap] = await Promise.all([
      skillAssessmentId && mongoose.isValidObjectId(skillAssessmentId)
        ? SkillAssessment.findOne({ _id: skillAssessmentId, user: req.userId })
        : null,
      companyResearchId && mongoose.isValidObjectId(companyResearchId)
        ? CompanyResearch.findOne({ _id: companyResearchId, user: req.userId })
        : null,
      roadmapId && mongoose.isValidObjectId(roadmapId)
        ? PreparationRoadmap.findOne({ _id: roadmapId, user: req.userId })
        : null,
    ]);

    const { reportData, usage, promptVersion } = await buildReportData({
      jobAnalysis,
      assessment,
      research,
      roadmap,
    });

    // Versioning: every report is preserved; version = previous max + 1.
    const last = await CareerReport.findOne({ user: req.userId, jobAnalysis: jobAnalysis._id }).sort({
      version: -1,
    });
    const version = (last?.version || 0) + 1;

    const report = await CareerReport.create({
      user: req.userId,
      jobAnalysis: jobAnalysis._id,
      skillAssessment: assessment ? assessment._id : null,
      companyResearch: research ? research._id : null,
      roadmap: roadmap ? roadmap._id : null,
      title: `Career Intelligence Report — ${jobAnalysis.jobTitle || "Role"} @ ${jobAnalysis.companyName || "Company"}`,
      version,
      reportData,
      promptVersion,
      usage,
    });

    return res.status(201).json({ success: true, report });
  } catch (error) {
    console.error(`[career] createReport failed:`, error?.message || error);
    return fail(res, error.status || 500, error.message);
  }
};

const listReports = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const [items, total] = await Promise.all([
      CareerReport.find({ user: req.userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("title version createdAt stale jobAnalysis skillAssessment companyResearch roadmap")
        .populate("jobAnalysis", "jobTitle companyName"),
      CareerReport.countDocuments({ user: req.userId }),
    ]);
    return res.status(200).json({ success: true, items, total, page, limit });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getReport = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const report = await CareerReport.findOne({ _id: req.params.id, user: req.userId })
      .populate("jobAnalysis", "jobTitle companyName disclaimer rawJobDescription")
      .populate("skillAssessment")
      .populate("companyResearch");
    if (!report) return fail(res, 404, "Report not found");
    return res.status(200).json({ success: true, report });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const exportReport = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return;
    const format = ["md", "html", "json"].includes(req.query.format) ? req.query.format : "md";
    const report = await CareerReport.findOne({ _id: req.params.id, user: req.userId })
      .populate("jobAnalysis")
      .populate("skillAssessment")
      .populate("companyResearch");
    if (!report) return fail(res, 404, "Report not found");

    const baseName = `intervyoprep-career-report-v${report.version}`;
    const ctx = {
      report,
      jobAnalysis: report.jobAnalysis,
      assessment: report.skillAssessment,
      research: report.companyResearch,
    };

    if (format === "json") {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Content-Disposition", `attachment; filename="${baseName}.json"`);
      return res.send(JSON.stringify(report, null, 2));
    }
    if (format === "html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${baseName}.html"`);
      return res.send(exportHtml(ctx));
    }
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${baseName}.md"`);
    return res.send(exportMarkdown(ctx));
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Overview dashboard — real database values only, never hardcoded.
// ---------------------------------------------------------------------------

const overview = async (req, res) => {
  try {
    const now = new Date();

    const [
      totalJd,
      totalResearch,
      assessments,
      totalRoadmaps,
      totalReports,
      latestRoadmap,
      upcomingResearch,
    ] = await Promise.all([
      JobAnalysis.countDocuments({ user: req.userId }),
      CompanyResearch.countDocuments({ user: req.userId }),
      SkillAssessment.find({ user: req.userId }).select("skills readinessScore.value createdAt").limit(50),
      PreparationRoadmap.countDocuments({ user: req.userId }),
      CareerReport.countDocuments({ user: req.userId }),
      PreparationRoadmap.findOne({ user: req.userId }).sort({ createdAt: -1 }).select("days completionPercentage targetInterviewDate"),
      CompanyResearch.findOne({
        user: req.userId,
        targetInterviewDate: { $gte: now },
      })
        .sort({ targetInterviewDate: 1 })
        .select("companyName jobTitle targetInterviewDate"),
    ]);

    const readinessValues = assessments
      .map((a) => a.readinessScore?.value)
      .filter((v) => typeof v === "number");
    const avgReadiness = readinessValues.length
      ? Math.round(readinessValues.reduce((s, v) => s + v, 0) / readinessValues.length)
      : 0;

    // "Skills improved": skills where evidence says the requirement is met.
    let skillsImproved = 0;
    for (const a of assessments) {
      for (const s of a.skills || []) {
        if (s.gap === 0 && s.currentProficiency > 0) skillsImproved++;
      }
    }

    // Preparation streak: consecutive days (ending today or yesterday) with at
    // least one completed roadmap task or a created analysis.
    const activityDays = new Set();
    if (latestRoadmap) {
      for (const day of latestRoadmap.days) {
        if (day.tasks.some((t) => t.completed && t.completedAt)) {
          for (const t of day.tasks) {
            if (t.completed && t.completedAt) {
              activityDays.add(new Date(t.completedAt).toISOString().slice(0, 10));
            }
          }
        }
      }
    }
    for (const a of assessments) {
      activityDays.add(new Date(a.createdAt).toISOString().slice(0, 10));
    }
    let streak = 0;
    const cursor = new Date(now);
    if (!activityDays.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 1);
    while (activityDays.has(cursor.toISOString().slice(0, 10))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Rule-based recommended next action across the 10-step workflow.
    let nextAction = { step: "Enter a job description", route: "/career-intelligence/jd-decoder", detail: "Start by decoding a JD — every other module builds on it." };
    const hasAssessment = assessments.length > 0;
    const hasResearch = totalResearch > 0;
    const hasRoadmap = totalRoadmaps > 0;
    const hasReport = totalReports > 0;
    if (hasAssessment && !hasResearch) {
      nextAction = { step: "Research the company", route: "/career-intelligence/company", detail: "Your gaps are mapped — now gather company interview intelligence." };
    } else if (hasResearch && !hasRoadmap) {
      nextAction = { step: "Generate a preparation roadmap", route: "/career-intelligence/roadmap", detail: "Turn your gaps into a day-by-day plan." };
    } else if (hasRoadmap && !hasReport) {
      nextAction = { step: "Generate your Career Intelligence Report", route: "/career-intelligence/reports", detail: "Bundle everything into one shareable report." };
    } else if (hasReport) {
      nextAction = { step: "Practice against your gaps", route: "/career-assistant/interview", detail: "Run mock sessions focused on your weakest skills." };
    } else if (totalJd > 0) {
      nextAction = { step: "Run the Skill Gap Radar", route: "/career-intelligence/skill-gap", detail: "Compare your profile against the decoded JD." };
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalJdAnalysed: totalJd,
        companiesResearched: totalResearch,
        averageReadiness: avgReadiness,
        skillsImproved,
        preparationStreak: streak,
        totalRoadmaps,
        totalReports,
        upcomingInterview: upcomingResearch
          ? {
              companyName: upcomingResearch.companyName,
              jobTitle: upcomingResearch.jobTitle,
              date: upcomingResearch.targetInterviewDate,
            }
          : null,
        roadmapProgress: latestRoadmap?.completionPercentage ?? 0,
        recommendedNextAction: nextAction,
      },
    });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

module.exports = {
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
};
