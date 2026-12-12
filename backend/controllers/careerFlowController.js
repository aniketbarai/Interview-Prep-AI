// Guided Career Intelligence flow — controller.
//
//   1. Current Skill Analyzer  (resume in → deterministic parse + AI narrative)
//   2. JD Decoder              (job description → structured requirements)
//   3. Skill Gap Radar         (resume ↔ JD → deterministic gaps)
//   4. Company Details         (JD + online presence + web research)
//   5. Preparation Details     (plan + question bank from steps 1–4)
//
// Every step persists into the user's CareerFlow document so the UI can resume
// anywhere. All numbers are computed by utils/* (tested); AI adds narrative,
// recommendations and questions only — with deterministic fallbacks so the
// flow never dead-ends on an AI failure.

const crypto = require("crypto");
const mongoose = require("mongoose");

const ResumeProfile = require("../models/ResumeProfile");
const CareerFlow = require("../models/CareerFlow");
const JobAnalysis = require("../models/JobAnalysis");
const CompanyResearch = require("../models/CompanyResearch");

const { parseResumeText } = require("../utils/resumeParser");
const { compareJdToResume, matchSkill } = require("../utils/skillMatch");
const { computeLearningPriority } = require("../utils/skillMath");
const { buildPreparationPlan, buildFallbackQuestions } = require("../utils/preparationPlan");
const { truncateText } = require("../utils/safeJson");
const { decodeJobDescription } = require("../services/careerIntelligence/jdDecoderService");
const { collectSources } = require("../services/careerIntelligence/companyResearchService");
const { parseResumeToText } = require("../services/careerAssistantService");
const {
  analyzeResumeProfile,
  enrichGapAnalysis,
  enrichCompany,
  buildQuestionBank,
  enrichPreparationPlan,
} = require("../services/careerIntelligence/flowAiService");
const { fetchTextFromUrl } = require("../utils/ssrfGuard");

const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

const requireId = (res, id) => {
  if (!mongoose.isValidObjectId(id)) {
    fail(res, 400, "Invalid id");
    return false;
  }
  return true;
};

const MAX_RESUME_CHARS = 40000;

const loadFlow = async (req, res, id) => {
  if (!requireId(res, id)) return null;
  const flow = await CareerFlow.findOne({ _id: id, user: req.userId });
  if (!flow) {
    fail(res, 404, "Career flow not found");
    return null;
  }
  return flow;
};

const loadResume = async (req, res, resumeId) => {
  if (!requireId(res, resumeId)) return null;
  const resume = await ResumeProfile.findOne({ _id: resumeId, user: req.userId });
  if (!resume) {
    fail(res, 404, "Resume profile not found — upload your resume again.");
    return null;
  }
  return resume;
};

const markStep = (flow, step) => {
  const set = new Set(flow.completedSteps || []);
  set.add(step);
  flow.completedSteps = [...set].sort((a, b) => a - b);
  flow.currentStep = Math.max(flow.currentStep || 1, Math.min(5, step + 1));
  flow.lastActivityAt = new Date();
  return flow;
};

const invalidateFrom = async (flow, fromStep) => {
  // Downstream artifacts built on changed inputs are flagged, never deleted.
  if (fromStep <= 2) flow.stale = true;
  await flow.save();
  return flow;
};

// ---------------------------------------------------------------------------
// Flow lifecycle
// ---------------------------------------------------------------------------

// GET /flow — list the user's flows (history rail) + the active one.
const listFlows = async (req, res) => {
  try {
    const items = await CareerFlow.find({ user: req.userId })
      .sort({ lastActivityAt: -1, updatedAt: -1 })
      .limit(25)
      .select(
        "title status currentStep completedSteps jd.jobTitle jd.companyName gapAnalysis.readiness preparation.completionPercentage lastActivityAt createdAt"
      );
    const active = await CareerFlow.findOne({ user: req.userId, status: "in_progress" })
      .sort({ lastActivityAt: -1 })
      .select("_id title currentStep completedSteps jd.jobTitle jd.companyName lastActivityAt");
    return res.status(200).json({ success: true, items, active });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// POST /flow — start a guided flow (optionally reusing a saved resume).
const createFlow = async (req, res) => {
  try {
    const { title = "", resumeProfileId = null } = req.body || {};
    let resumeRef = null;

    if (resumeProfileId) {
      const resume = await loadResume(req, res, resumeProfileId);
      if (!resume) return undefined;
      resumeRef = resume._id;
    }

    const flow = await CareerFlow.create({
      user: req.userId,
      title: String(title || "Career preparation").slice(0, 120),
      resumeProfile: resumeRef,
      currentStep: resumeRef ? 2 : 1,
      completedSteps: [],
      status: "in_progress",
    });

    // Existing in-progress flows are archived so "resume where I left off" is
    // unambiguous — history stays readable in the list.
    await CareerFlow.updateMany(
      { user: req.userId, _id: { $ne: flow._id }, status: "in_progress" },
      { $set: { status: "archived" } }
    );

    return res.status(201).json({ success: true, flow });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// GET /flow/:id — full flow document for the stepper.
const getFlow = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    const resume = flow.resumeProfile
      ? await ResumeProfile.findOne({ _id: flow.resumeProfile, user: req.userId })
      : null;
    return res.status(200).json({ success: true, flow, resume });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const deleteFlow = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    await flow.deleteOne();
    return res.status(200).json({ success: true, message: "Career flow deleted" });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Step 1 — Current Skill Analyzer
// ---------------------------------------------------------------------------

// POST /flow/resume  (multipart: resume file  OR  JSON { resumeText })
const analyzeResume = async (req, res) => {
  try {
    let text = String((req.body || {}).resumeText || "").trim();
    let fileName = "";
    let source = "paste";

    if (req.file && req.file.buffer) {
      text = await parseResumeToText(req.file.buffer, req.file.originalname);
      fileName = req.file.originalname || "resume";
      source = "upload";
    }

    if (!text || text.trim().split(/\s+/).filter(Boolean).length < 20) {
      return fail(
        res,
        400,
        "We could not read enough text from that resume. Upload a text-based PDF/DOCX (not a scanned image) or paste the text."
      );
    }

    const cleanText = truncateText(text, MAX_RESUME_CHARS);
    const parsed = parseResumeText(cleanText);

    if (parsed.empty) {
      return fail(res, 422, "The resume text did not contain readable content.");
    }

    // Persist the parsed profile (replace previous analyses of the same text).
    const resume = await ResumeProfile.create({
      user: req.userId,
      fileName,
      source,
      text: cleanText,
      wordCount: parsed.wordCount,
      profile: {
        name: parsed.name,
        headline: parsed.headline,
        email: parsed.contact.email,
        phone: parsed.contact.phone,
        linkedin: parsed.contact.linkedin,
        github: parsed.contact.github,
        portfolio: parsed.contact.portfolio,
        years: parsed.years,
        yearsFromDates: parsed.yearsFromDates,
        seniority: parsed.seniority,
        skills: parsed.skills.map((s) => ({
          name: s.name,
          category: s.category,
          mentions: s.mentions,
          inSkillsSection: s.inSkillsSection,
          inExperience: s.inExperience,
          inProjects: s.inProjects,
          evidence: s.evidence,
        })),
        categories: parsed.categories,
        experience: parsed.experience,
        education: parsed.education,
        certifications: parsed.certifications,
        projects: parsed.projects,
        achievements: parsed.achievements,
        languages: parsed.languages,
        keywords: parsed.keywords,
        sectionsPresent: parsed.sectionsPresent,
      },
      ats: {
        score: parsed.ats.score,
        passed: parsed.ats.passed,
        warnings: parsed.ats.warnings,
        failed: parsed.ats.failed,
        checks: parsed.ats.checks,
        actions: parsed.ats.actions,
      },
      profileStrength: parsed.profileStrength,
    });

    // AI narrative (deterministic fallback inside the service).
    const { analysis, usage, aiUnavailable } = await analyzeResumeProfile({
      parsed,
      resumeText: cleanText,
    });

    const flow = await CareerFlow.create({
      user: req.userId,
      title: `${parsed.headline || parsed.name || "My"} preparation`.slice(0, 120),
      resumeProfile: resume._id,
      currentStep: 2,
      completedSteps: [1],
      stale: false,
      usage: { step1: usage },
      skillAnalysis: {
        readiness: parsed.profileStrength.value,
        summary: analysis.summary,
        standoutSkills: analysis.standoutSkills,
        improvementAreas: analysis.improvementAreas,
        careerTrajectory: analysis.careerTrajectory,
        atsScore: parsed.ats.score,
        atsActions: parsed.ats.actions,
        suggestedRoles: analysis.suggestedRoles,
        profileStrength: parsed.profileStrength.value,
        analysedAt: new Date(),
        aiEnriched: !aiUnavailable,
      },
    });

    await CareerFlow.updateMany(
      { user: req.userId, _id: { $ne: flow._id }, status: "in_progress" },
      { $set: { status: "archived" } }
    );

    return res.status(201).json({
      success: true,
      flow,
      resume,
      // Skill depth is returned for display but not persisted separately.
      skillDepth: analysis.skillDepth || [],
      missingSignals: analysis.missingSignals || [],
      aiUnavailable: !!aiUnavailable,
      promptVersion: usage,
    });
  } catch (error) {
    console.error("[flow] analyzeResume failed:", error?.message || error);
    return fail(res, error.status || 500, error.message || "Resume analysis failed");
  }
};

// POST /flow/:id/resume — attach an existing parsed resume to the flow.
const attachResume = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    const { resumeProfileId } = req.body || {};
    const resume = await loadResume(req, res, resumeProfileId);
    if (!resume) return undefined;

    flow.resumeProfile = resume._id;
    markStep(flow, 1);
    flow.skillAnalysis = {
      ...(flow.skillAnalysis || {}),
      readiness: resume.profileStrength?.value || 0,
      atsScore: resume.ats?.score || 0,
      atsActions: resume.ats?.actions || [],
      profileStrength: resume.profileStrength?.value || 0,
      analysedAt: new Date(),
    };
    await invalidateFrom(flow, 1);
    return res.status(200).json({ success: true, flow, resume });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// GET /flow/resumes — previously uploaded resumes (reuse without re-upload).
const listResumes = async (req, res) => {
  try {
    const items = await ResumeProfile.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("fileName source profile.name profile.headline profile.years ats.score profileStrength.value createdAt");
    return res.status(200).json({ success: true, items });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

const getResume = async (req, res) => {
  try {
    if (!requireId(res, req.params.id)) return undefined;
    const resume = await ResumeProfile.findOne({ _id: req.params.id, user: req.userId });
    if (!resume) return fail(res, 404, "Resume profile not found");
    return res.status(200).json({ success: true, resume });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Step 2 — JD Decoder (inside the flow)
// ---------------------------------------------------------------------------

const MAX_JD_CHARS = 28000;

const decodeFlowJd = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;

    const {
      jdText,
      jobTitle = "",
      companyName = "",
      location = "",
      inputSource = "paste",
      inputReference = {},
    } = req.body || {};

    const text = String(jdText || "").trim();
    if (text.length < 40) {
      return fail(res, 400, "The job description is too short to analyse (min 40 characters).");
    }
    if (text.length > MAX_JD_CHARS) {
      return fail(res, 400, `The job description is too long (max ${MAX_JD_CHARS} characters).`);
    }

    // Deduplicate identical analyses for this user within 2 minutes.
    const hash = crypto
      .createHash("sha256")
      .update(`${jobTitle}|${companyName}|${text}`)
      .digest("hex");
    let analysis = await JobAnalysis.findOne({
      user: req.userId,
      "inputReference.hash": hash,
      createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) },
    });

    let usage = { promptTokens: 0, completionTokens: 0 };
    let cached = true;

    if (!analysis) {
      cached = false;
      const decoded = await decodeJobDescription({ jobTitle, companyName, jdText: text });
      analysis = await JobAnalysis.create({
        user: req.userId,
        ...decoded.extraction,
        jobTitle: decoded.extraction.jobTitle || jobTitle,
        companyName: decoded.extraction.companyName || companyName,
        location: decoded.extraction.location || location,
        rawJobDescription: text,
        inputSource: ["paste", "upload", "url", "manual"].includes(inputSource) ? inputSource : "paste",
        inputReference: {
          filename: String(inputReference.filename || "").slice(0, 200),
          url: String(inputReference.url || "").slice(0, 500),
          hash,
        },
        complexityScore: decoded.complexity,
        promptVersion: decoded.promptVersion,
        usage: decoded.usage,
      });
      usage = decoded.usage || usage;
    }

    flow.jd = {
      jobAnalysis: analysis._id,
      jobTitle: analysis.jobTitle || jobTitle,
      companyName: analysis.companyName || companyName,
      location: analysis.location || location,
      experienceRequirement: analysis.experienceRequirement || "",
      workArrangement: analysis.workArrangement || "",
      employmentType: analysis.employmentType || "",
      complexityScore: analysis.complexityScore?.score || 0,
      requiredCount: (analysis.requiredSkills || []).length,
      preferredCount: (analysis.preferredSkills || []).length,
      keyRequirements: (analysis.mostImportantRequirements || []).map((r) => r.text).slice(0, 8),
      hiddenRequirements: (analysis.hiddenRequirements || []).slice(0, 6),
      decodedAt: new Date(),
    };
    flow.usage = { ...(flow.usage || {}), step2: usage };
    markStep(flow, 2);
    flow.title = `${analysis.jobTitle || "Role"} @ ${analysis.companyName || "Company"}`.slice(0, 120);
    // Re-decoding a different JD invalidates the downstream comparison.
    flow.stale = true;
    await flow.save();

    return res.status(cached ? 200 : 201).json({ success: true, flow, analysis, cached });
  } catch (error) {
    console.error("[flow] decodeFlowJd failed:", error?.message || error);
    return fail(res, error.status || 500, error.ai ? "AI analysis failed — please retry." : error.message);
  }
};

// POST /flow/:id/jd/upload — extract text from a PDF/DOCX (does not decode yet).
const extractFlowJdFile = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) return fail(res, 400, "A PDF or DOCX file is required.");
    const text = await parseResumeToText(req.file.buffer, req.file.originalname);
    if (!text || !text.trim()) return fail(res, 400, "Could not extract text from that file.");
    return res.status(200).json({
      success: true,
      text: truncateText(text, MAX_JD_CHARS),
      filename: req.file.originalname,
    });
  } catch (error) {
    return fail(res, error.status || 500, error.message || "File extraction failed");
  }
};

// POST /flow/:id/jd/import-url — SSRF-guarded job posting import.
const importFlowJdUrl = async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return fail(res, 400, "url is required");
    const page = await fetchTextFromUrl(url);
    if (!page.text || page.text.trim().length < 40) {
      return fail(res, 422, "That page did not contain enough readable text.");
    }
    return res.status(200).json({
      success: true,
      text: truncateText(page.text, MAX_JD_CHARS),
      title: page.title,
      url: page.url,
    });
  } catch (error) {
    return fail(res, error.status || 500, error.message || "URL import failed");
  }
};

// ---------------------------------------------------------------------------
// Step 3 — Skill Gap Radar (deterministic comparison + AI resources)
// ---------------------------------------------------------------------------

const buildGapDoc = ({ comparison, jobAnalysis }) => {
  const sortedByGap = [...comparison.skills].sort(
    (a, b) =>
      b.gap * (b.isCore ? 2 : 1) - a.gap * (a.isCore ? 2 : 1) ||
      b.requiredProficiency - a.requiredProficiency
  );

  return {
    readiness: comparison.readiness.value,
    matchRate: comparison.coverage.matchRate,
    coverage: {
      total: comparison.coverage.total,
      matched: comparison.coverage.matched,
      missing: comparison.coverage.missing,
      requiredTotal: comparison.coverage.requiredTotal,
      requiredMatched: comparison.coverage.requiredMatched,
    },
    experienceFit: comparison.experienceFit,
    educationFit: comparison.educationFit,
    skills: sortedByGap.map((s) => ({
      name: s.name,
      category: s.category,
      isCore: s.isCore,
      requiredProficiency: s.requiredProficiency,
      currentProficiency: s.currentProficiency,
      gap: s.gap,
      matched: s.matched,
      confidence: s.confidence,
      evidenceSource: s.evidenceSource,
      verified: s.verified,
      learningPriority: computeLearningPriority(s.gap, s.isCore ? 5 : 3),
      note: s.evidence?.note || "",
    })),
    mustLearn: (comparison.mustLearn || []).map((s) => s.name),
    quickWins: (comparison.quickWins || []).map((s) => s.name),
    strengths: (comparison.strengths || []).map((s) => s.name).slice(0, 10),
    extras: (comparison.extras || []).map((s) => s.name).slice(0, 15),
    categories: comparison.categories.map((c) => ({
      name: c.name,
      currentAvg: c.currentAvg,
      requiredAvg: c.requiredAvg,
      gapAvg: c.gapAvg,
      skillCount: c.skillCount,
    })),
    summary: comparison.readiness.explanation,
    analysedAt: new Date(),
    aiEnriched: false,
  };
};

const analyzeGap = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;

    if (!flow.resumeProfile) {
      return fail(res, 400, "Step 1 is incomplete — upload your resume first.");
    }
    if (!flow.jd?.jobAnalysis) {
      return fail(res, 400, "Step 2 is incomplete — decode a job description first.");
    }

    const [resume, jobAnalysis] = await Promise.all([
      ResumeProfile.findOne({ _id: flow.resumeProfile, user: req.userId }),
      JobAnalysis.findOne({ _id: flow.jd.jobAnalysis, user: req.userId }),
    ]);
    if (!resume) return fail(res, 404, "Resume profile is missing — re-upload your resume.");
    if (!jobAnalysis) return fail(res, 404, "Job analysis is missing — decode the JD again.");

    let selfAssessments = (req.body || {}).selfAssessments;
    if (typeof selfAssessments === "string") {
      try {
        selfAssessments = JSON.parse(selfAssessments);
      } catch {
        selfAssessments = {};
      }
    }
    if (!selfAssessments || typeof selfAssessments !== "object") selfAssessments = {};

    // Rebuild the parsed shape from the stored profile where possible so the
    // evidence windows still work with the original resume text.
    const parsed = parseResumeText(resume.text);
    const comparison = compareJdToResume({
      jobAnalysis,
      parsed,
      resumeText: resume.text,
      selfAssessments,
    });

    const doc = buildGapDoc({ comparison, jobAnalysis });

    // AI enrichment: learning resources per gap (numbers untouched).
    const { enrichment, usage } = await enrichGapAnalysis({
      comparison,
      jobTitle: jobAnalysis.jobTitle,
      companyName: jobAnalysis.companyName,
      days: Number(req.body?.days) || 7,
      hoursPerDay: Number(req.body?.hoursPerDay) || 2,
      parsed,
    });

    const enrichBySkill = new Map(
      (enrichment.skills || []).map((s) => [String(s.name).toLowerCase(), s])
    );
    doc.skills = doc.skills.map((skill) => {
      const extra = enrichBySkill.get(skill.name.toLowerCase());
      return {
        ...skill,
        resourcePlan: extra
          ? {
              topics: extra.topics || [],
              exercises: extra.exercises || [],
              miniProject: extra.miniProject || "",
              interviewQuestions: extra.interviewQuestions || [],
              estimatedHours: extra.estimatedHours || 0,
              milestones: extra.milestones || [],
            }
          : { topics: [], exercises: [], miniProject: "", interviewQuestions: [], estimatedHours: 0, milestones: [] },
        whyItMatters: extra?.whyItMatters || "",
        whatYouLack: extra?.whatYouLack || skill.note,
      };
    });
    doc.summary = enrichment.summary || doc.summary;
    doc.aiEnriched = !!enrichment.aiEnriched;

    flow.gapAnalysis = doc;
    flow.usage = { ...(flow.usage || {}), step3: usage };
    markStep(flow, 3);
    flow.stale = fromStepStale(3);
    await flow.save();

    return res.status(200).json({
      success: true,
      flow,
      gapAnalysis: flow.gapAnalysis,
      comparison: {
        topStrengths: (comparison.topStrengths || []).map((s) => s.name),
        topGaps: (comparison.topGaps || []).map((s) => ({
          name: s.name,
          gap: s.gap,
          isCore: s.isCore,
          current: s.currentProficiency,
          required: s.requiredProficiency,
        })),
      },
      aiUnavailable: !!enrichment.aiUnavailable || undefined,
    });
  } catch (error) {
    console.error("[flow] analyzeGap failed:", error?.message || error);
    return fail(res, error.status || 500, error.message || "Skill gap analysis failed");
  }
};

// Changing steps 1–3 invalidates only the downstream prep plan.
const fromStepStale = (step) => (step <= 3 ? true : false);

// PATCH /flow/:id/gap/self-assessment — user overrides, deterministic recompute.
const updateSelfAssessment = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    const incoming = (req.body || {}).selfAssessments;
    if (!incoming || typeof incoming !== "object") {
      return fail(res, 400, "selfAssessments object is required");
    }
    if (!flow.gapAnalysis?.skills?.length) {
      return fail(res, 400, "Run the skill gap analysis before self-assessing.");
    }

    for (const [name, raw] of Object.entries(incoming)) {
      const skill = flow.gapAnalysis.skills.find(
        (s) => s.name.toLowerCase() === String(name).toLowerCase()
      );
      if (!skill) continue;
      const level = Math.min(5, Math.max(0, Math.round(Number(raw) || 0)));
      skill.currentProficiency = level;
      skill.gap = Math.max(0, skill.requiredProficiency - level);
      skill.verified = true;
      skill.evidenceSource = "selfAssessed";
      skill.confidence = 90;
      skill.learningPriority = computeLearningPriority(skill.gap, skill.isCore ? 5 : 3);
      skill.note = `Self-assessed at ${level}/5 (overrides resume estimate).`;
    }

    // Recompute readiness with the same weighting used everywhere else.
    const items = flow.gapAnalysis.skills.filter((s) => s.requiredProficiency > 0);
    const earned = items.reduce(
      (sum, s) => sum + (s.isCore ? 5 : 3) * Math.min(s.currentProficiency, s.requiredProficiency),
      0
    );
    const possible = items.reduce((sum, s) => sum + (s.isCore ? 5 : 3) * s.requiredProficiency, 0);
    flow.gapAnalysis.readiness = possible ? Math.round((earned / possible) * 100) : 100;
    flow.gapAnalysis.mustLearn = flow.gapAnalysis.skills
      .filter((s) => s.isCore && s.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 6)
      .map((s) => s.name);
    flow.gapAnalysis.aiEnriched = flow.gapAnalysis.aiEnriched;
    flow.stale = true;
    flow.lastActivityAt = new Date();
    await flow.save();

    return res.status(200).json({ success: true, gapAnalysis: flow.gapAnalysis, flow });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Step 4 — Company Details (JD + online presence + web research)
// ---------------------------------------------------------------------------

const normalizeWebsite = (raw) => {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s.replace(/^\/+/, "")}`;
};

const guessWebsiteFromEmail = (email) => {
  const domain = String(email || "").split("@")[1];
  if (!domain) return "";
  if (/gmail|yahoo|outlook|hotmail|icloud|proton|rediff/i.test(domain)) return "";
  return `https://${domain}`;
};

const researchFlowCompany = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;

    const jobAnalysis = flow.jd?.jobAnalysis
      ? await JobAnalysis.findOne({ _id: flow.jd.jobAnalysis, user: req.userId })
      : null;

    const resume = flow.resumeProfile
      ? await ResumeProfile.findOne({ _id: flow.resumeProfile, user: req.userId })
      : null;

    const body = req.body || {};
    const companyName = String(
      body.companyName || flow.jd?.companyName || jobAnalysis?.companyName || ""
    ).trim();
    if (!companyName) {
      return fail(res, 400, "Company name is required — decode a JD or enter it manually.");
    }

    const website = normalizeWebsite(
      body.website || guessWebsiteFromEmail(resume?.profile?.email)
    );
    const jobTitle = String(body.jobTitle || flow.jd?.jobTitle || jobAnalysis?.jobTitle || "");
    const location = String(body.location || flow.jd?.location || jobAnalysis?.location || "");
    const targetInterviewDate = body.targetInterviewDate
      ? new Date(body.targetInterviewDate)
      : flow.preparation?.targetInterviewDate || null;

    // Fetch official pages (SSRF-guarded inside collectSources).
    const pages = website ? await collectSources(website) : [];
    const sources = pages.map((p) => ({
      title: p.title,
      url: p.url,
      type: p.type,
      fetchedAt: p.fetchedAt,
    }));

    const { enrichment, usage } = await enrichCompany({
      companyName,
      website,
      jobTitle,
      location,
      jobAnalysis: jobAnalysis || {},
      sources: pages,
    });

    // Apply the candidate's own skill gaps to each predicted interview round:
    // "what they will probe" is mapped onto "what you are weak at".
    const gapSkills = flow.gapAnalysis?.skills || [];
    const weakSkills = gapSkills
      .filter((s) => s.gap > 0)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 8);

    const qaPreparation = (enrichment.interviewProcess || []).map((round) => {
      const relevant = weakSkills
        .filter((s) => (enrichment.likelyTopics || []).some((t) => t.toLowerCase().includes(s.name.toLowerCase())))
        .slice(0, 3);
      return {
        round: round.round,
        likelihood: round.likelihood,
        rationale: round.rationale,
        focusSkills: relevant.length ? relevant.map((s) => s.name) : weakSkills.slice(0, 2).map((s) => s.name),
        prepNotes: relevant.map((s) => `${s.name}: you are at ${s.currentProficiency}/5, the role wants ${s.requiredProficiency}/5.`),
      };
    });

    flow.company = {
      research: null,
      companyName,
      website,
      researchStatus: enrichment.researchStatus,
      overview: enrichment.overview,
      mission: enrichment.mission,
      products: enrichment.products,
      values: enrichment.values,
      techStack: enrichment.techStack,
      cultureSignals: enrichment.cultureSignals,
      recentSignals: enrichment.recentSignals,
      interviewProcess: enrichment.interviewProcess,
      likelyTopics: enrichment.likelyTopics,
      sources,
      qaPreparation,
      targetInterviewDate: targetInterviewDate || null,
      researchedAt: new Date(),
      aiEnriched: !!enrichment.aiEnriched,
    };

    // Also save a CompanyResearch document so the legacy Company Intelligence
    // page and Saved Reports see this work.
    const research = await CompanyResearch.create({
      user: req.userId,
      jobAnalysis: jobAnalysis ? jobAnalysis._id : null,
      companyName,
      companyWebsite: website,
      jobTitle,
      location,
      targetInterviewDate: targetInterviewDate || null,
      overview: {
        industry: "",
        businessModel: "",
        products: enrichment.products,
        mission: enrichment.mission,
        values: enrichment.values,
        summary: enrichment.overview,
      },
      roleExpectations: (jobAnalysis?.responsibilities || []).slice(0, 10),
      likelyTechnicalTopics: enrichment.likelyTopics,
      techStack: enrichment.techStack,
      findings: enrichment.recentSignals,
      sources,
      potentialRounds: enrichment.interviewProcess,
      generatedQuestions: {
        technical: [],
        hr: [],
        company: enrichment.questionsToAsk,
        resumeBased: [],
        projectBased: [],
        toAsk: enrichment.questionsToAsk,
      },
      scorecard: { overall: 0, explanation: "", items: [] },
      researchStatus: enrichment.researchStatus,
      disclaimer:
        enrichment.researchStatus === "aiOnly"
          ? "No reliable public sources could be retrieved. Everything here is AI-generated preparation material, not confirmed company fact."
          : "Predictions are preparation aids. Only findings marked verified are traceable to the listed sources.",
      researchDate: new Date(),
      promptVersion: usage && Object.keys(usage).length ? "flow-company-enrich-v1" : "",
      usage: usage && usage.promptTokens !== undefined ? usage : { promptTokens: 0, completionTokens: 0 },
    });
    flow.company.research = research._id;

    flow.usage = { ...(flow.usage || {}), step4: usage };
    markStep(flow, 4);
    flow.lastActivityAt = new Date();
    await flow.save();

    return res.status(200).json({ success: true, flow, company: flow.company, companyResearchId: research._id });
  } catch (error) {
    console.error("[flow] researchFlowCompany failed:", error?.message || error);
    return fail(res, error.status || 500, error.message || "Company research failed");
  }
};

// POST /flow/:id/company/self — no web research; build company context from
// the JD only (works offline / when the site is unreachable and the user says so).
const companyFromKnowledge = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    const { companyName = "", website = "" } = req.body || {};
    const jobAnalysis = flow.jd?.jobAnalysis
      ? await JobAnalysis.findOne({ _id: flow.jd.jobAnalysis, user: req.userId })
      : null;

    const name = String(companyName || flow.jd?.companyName || jobAnalysis?.companyName || "").trim();
    if (!name) return fail(res, 400, "Company name is required.");

    const { enrichment, usage } = await enrichCompany({
      companyName: name,
      website: normalizeWebsite(website),
      jobTitle: flow.jd?.jobTitle || jobAnalysis?.jobTitle || "",
      location: flow.jd?.location || jobAnalysis?.location || "",
      jobAnalysis: jobAnalysis || {},
      sources: [],
    });

    flow.company = {
      research: flow.company?.research || null,
      companyName: name,
      website: normalizeWebsite(website),
      researchStatus: "aiOnly",
      overview: enrichment.overview,
      mission: enrichment.mission,
      products: enrichment.products,
      values: enrichment.values,
      techStack: enrichment.techStack,
      cultureSignals: enrichment.cultureSignals,
      recentSignals: enrichment.recentSignals,
      interviewProcess: enrichment.interviewProcess,
      likelyTopics: enrichment.likelyTopics,
      sources: [],
      qaPreparation: [],
      targetInterviewDate: flow.company?.targetInterviewDate || null,
      researchedAt: new Date(),
      aiEnriched: !!enrichment.aiEnriched,
    };
    flow.usage = { ...(flow.usage || {}), step4: usage };
    markStep(flow, 4);
    await flow.save();
    return res.status(200).json({ success: true, flow, company: flow.company });
  } catch (error) {
    return fail(res, error.status || 500, error.message);
  }
};

// ---------------------------------------------------------------------------
// Step 5 — Preparation Details
// ---------------------------------------------------------------------------

const generatePreparation = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;

    if (!flow.gapAnalysis?.skills?.length) {
      return fail(res, 400, "Complete the Skill Gap Radar (step 3) before building a preparation plan.");
    }

    const [jobAnalysis, resume] = await Promise.all([
      flow.jd?.jobAnalysis
        ? JobAnalysis.findOne({ _id: flow.jd.jobAnalysis, user: req.userId })
        : null,
      flow.resumeProfile
        ? ResumeProfile.findOne({ _id: flow.resumeProfile, user: req.userId })
        : null,
    ]);

    const body = req.body || {};
    const days = [7, 14, 30].includes(Number(body.days)) ? Number(body.days) : flow.preparation?.requestsDays || 7;
    const hoursPerDay = Math.min(12, Math.max(0.5, Number(body.hoursPerDay) || flow.preparation?.hoursPerDay || 2));
    const targetInterviewDate =
      body.targetInterviewDate || flow.company?.targetInterviewDate || flow.preparation?.targetInterviewDate || null;

    // Rebuild the comparison from the stored gap analysis (single source of truth).
    const skills = flow.gapAnalysis.skills.map((s) => ({
      name: s.name,
      category: s.category,
      isCore: s.isCore,
      requiredProficiency: s.requiredProficiency,
      currentProficiency: s.currentProficiency,
      gap: s.gap,
      matched: s.matched,
      evidenceSource: s.evidenceSource,
      verified: s.verified,
      learningPriority: s.learningPriority,
    }));

    const comparison = {
      skills,
      gaps: skills.filter((s) => s.gap > 0),
      missing: skills.filter((s) => !s.matched),
      strengths: skills.filter((s) => s.matched && s.gap === 0),
      mustLearn: skills.filter((s) => s.isCore && s.gap > 0),
      quickWins: skills.filter((s) => !s.isCore && s.gap > 0),
    };

    const planResult = buildPreparationPlan({
      comparison,
      jobAnalysis: jobAnalysis || {},
      research: flow.company || null,
      days,
      hoursPerDay,
      targetInterviewDate,
    });

    // AI: question bank + description polish. Both degrade gracefully.
    const [qaResult, planAi] = await Promise.all([
      buildQuestionBank({
        jobTitle: flow.jd?.jobTitle,
        companyName: flow.company?.companyName || flow.jd?.companyName,
        comparison,
        jobAnalysis: jobAnalysis || {},
        research: flow.company || null,
      }),
      enrichPreparationPlan({
        plan: planResult.plan,
        jobTitle: flow.jd?.jobTitle,
        companyName: flow.company?.companyName || flow.jd?.companyName,
        targetInterviewDate,
        hoursPerDay,
      }),
    ]);

    // Carry over what the user already did. Regenerating a plan must not wipe
    // their finished tasks or notes they wrote themselves.
    const previousPlan = flow.preparation?.plan || [];
    const carried = new Map();
    for (const day of previousPlan) {
      for (const task of day.tasks || []) {
        if (!task.userEdited && !task.completed) continue;
        const key = `${String(task.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${task.skill || ""}`;
        carried.set(key, {
          description: task.userEdited ? task.description : "",
          userEdited: !!task.userEdited,
          completed: !!task.completed,
          completedAt: task.completedAt || null,
        });
      }
    }
    let carriedCount = 0;
    for (const day of planResult.plan) {
      for (const task of day.tasks) {
        const key = `${String(task.title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()}|${task.skill || ""}`;
        const prev = carried.get(key);
        if (!prev) continue;
        if (prev.userEdited) {
          task.description = prev.description;
          task.userEdited = true;
        }
        if (prev.completed) {
          task.completed = true;
          task.completedAt = prev.completedAt;
        }
        carriedCount += 1;
      }
    }

    const fallbackBank = buildFallbackQuestions({
      comparison,
      jobAnalysis: jobAnalysis || {},
      research: flow.company || null,
    });

    const questionBank = qaResult.questionBank
      ? {
          technical: qaResult.questionBank.technical.length
            ? qaResult.questionBank.technical
            : fallbackBank.technical,
          hr: qaResult.questionBank.hr.length ? qaResult.questionBank.hr : fallbackBank.hr,
          company: qaResult.questionBank.company.length
            ? qaResult.questionBank.company
            : fallbackBank.company,
          basedOnResume: qaResult.questionBank.basedOnResume.length
            ? qaResult.questionBank.basedOnResume
            : fallbackBank.basedOnResume,
          systemDesign: qaResult.questionBank.systemDesign.length
            ? qaResult.questionBank.systemDesign
            : fallbackBank.systemDesign,
          toAskInterviewer: qaResult.questionBank.toAskInterviewer.length
            ? qaResult.questionBank.toAskInterviewer
            : fallbackBank.toAskInterviewer,
          behaviourNotes: qaResult.questionBank.behaviourNotes.length
            ? qaResult.questionBank.behaviourNotes
            : fallbackBank.behaviourNotes,
          answerFrameworks: qaResult.questionBank.answerFrameworks || [],
        }
      : fallbackBank;

    const checklist = planAi.checklist?.length
      ? planAi.checklist
      : [
          "Re-read the job description and highlight the top 5 requirements.",
          `Review your ${(comparison.mustLearn || []).slice(0, 3).map((s) => s.name).join(", ") || "weakest skills"} notes.`,
          "Rehearse your 90-second self-introduction out loud.",
          "Prepare 3 STAR stories with quantified results.",
          "Research the company's product and recent news.",
          "Prepare 3 questions to ask the interviewer.",
          "Test your interview setup (camera, mic, internet, quiet room).",
          "Plan your route/joining link and join 10 minutes early.",
        ].slice(0, 12);

    const previousCount = flow.preparation?.regeneratedCount || 0;
    flow.preparation = {
      plan: planResult.plan,
      questionBank,
      totalHours: planResult.totalHours,
      requestsDays: planResult.days,
      hoursPerDay: planResult.hoursPerDay,
      targetInterviewDate: targetInterviewDate ? new Date(targetInterviewDate) : null,
      phases: planResult.phases,
      checklist,
      completionPercentage: 0,
      generatedAt: new Date(),
      regeneratedCount: previousCount + (flow.preparation?.generatedAt ? 1 : 0),
      aiEnriched: !!(qaResult.questionBank || planAi.aiEnriched),
      carriedOverTasks: carriedCount,
    };

    flow.usage = {
      ...(flow.usage || {}),
      step5: {
        promptTokens: (qaResult.usage?.promptTokens || 0) + (planAi.usage?.promptTokens || 0),
        completionTokens: (qaResult.usage?.completionTokens || 0) + (planAi.usage?.completionTokens || 0),
      },
    };
    markStep(flow, 5);
    flow.status = "completed";
    flow.stale = false;
    // Recompute progress from the carried-over completions.
    if (typeof flow.recomputeProgress === "function") flow.recomputeProgress();
    await flow.save();

    return res.status(200).json({
      success: true,
      flow,
      preparation: flow.preparation,
      meta: {
        compressed: planResult.compressed,
        compressionNote: planResult.compressionNote,
        totalHours: planResult.totalHours,
        days: planResult.days,
        aiUnavailable: !!(qaResult.aiUnavailable && planAi.aiUnavailable),
      },
    });
  } catch (error) {
    console.error("[flow] generatePreparation failed:", error?.message || error);
    return fail(res, error.status || 500, error.message || "Preparation plan generation failed");
  }
};

// PATCH /flow/:id/prep/tasks/:taskId — tick / edit a preparation task.
const updatePrepTask = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;

    let task = null;
    for (const day of flow.preparation?.plan || []) {
      // Mongoose DocumentArrays expose .id(); plain objects (tests/imports) do not.
      const found =
        typeof day.tasks.id === "function"
          ? day.tasks.id(req.params.taskId)
          : (day.tasks || []).find((t) => String(t._id) === String(req.params.taskId));
      if (found) {
        task = found;
        break;
      }
    }
    if (!task) return fail(res, 404, "Task not found in this plan.");

    const { completed, notes } = req.body || {};
    if (completed !== undefined) {
      task.completed = !!completed;
      task.completedAt = task.completed ? new Date() : null;
    }
    if (typeof notes === "string" && notes.trim()) {
      task.description = notes.slice(0, 1200);
      // Marks the task so AI enrichment/regeneration never clobbers the note.
      task.userEdited = true;
    }

    flow.recomputeProgress();
    flow.lastActivityAt = new Date();
    await flow.save();
    return res.status(200).json({ success: true, flow, preparation: flow.preparation });
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

// GET /flow/:id/prep/export?format=md|txt — download the preparation pack.
const exportPreparation = async (req, res) => {
  try {
    const flow = await loadFlow(req, res, req.params.id);
    if (!flow) return undefined;
    if (!flow.preparation?.generatedAt) {
      return fail(res, 400, "Generate the preparation plan before exporting it.");
    }

    const format = ["md", "txt", "json"].includes(req.query.format) ? req.query.format : "md";
    const baseName = `intervyoprep-preparation-${String(flow.jd?.jobTitle || "role")
      .replace(/[^a-z0-9]+/gi, "-")
      .toLowerCase()}`;

    if (format === "json") {
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Content-Disposition", `attachment; filename="${baseName}.json"`);
      return res.send(JSON.stringify(flow, null, 2));
    }

    const q = flow.preparation.questionBank || {};
    const md = [
      `# Preparation pack — ${flow.jd?.jobTitle || "Role"}${flow.jd?.companyName ? ` @ ${flow.jd.companyName}` : ""}`,
      ``,
      `**Readiness:** ${flow.gapAnalysis?.readiness ?? 0}% · **Match rate:** ${flow.gapAnalysis?.matchRate ?? 0}% · **Plan:** ${flow.preparation.requestsDays} days × ${flow.preparation.hoursPerDay}h (${flow.preparation.totalHours}h total)`,
      flow.preparation.targetInterviewDate
        ? `**Interview date:** ${new Date(flow.preparation.targetInterviewDate).toDateString()}`
        : "",
      ``,
      `## Skill gaps`,
      ...(flow.gapAnalysis?.skills || [])
        .filter((s) => s.gap > 0)
        .map(
          (s) =>
            `- **${s.name}** (${s.isCore ? "required" : "preferred"}) — you ${s.currentProficiency}/5, need ${s.requiredProficiency}/5. ${s.whatYouLack || s.note || ""}`
        ),
      ``,
      `## Company`,
      flow.company?.overview || "_No company research recorded._",
      ``,
      `## Day-by-day plan`,
      ...(flow.preparation.plan || []).flatMap((d) => [
        ``,
        `### Day ${d.day} — ${d.phaseLabel || d.focus} (${d.date})`,
        ...d.tasks.map((t) => `- [${t.completed ? "x" : " "}] **${t.title}** (${t.estimatedMinutes} min) — ${t.description}`),
      ]),
      ``,
      `## Question bank`,
      `### Technical`,
      ...(q.technical || []).map((x) => `- ${x}`),
      `### Behavioural`,
      ...(q.hr || []).map((x) => `- ${x}`),
      `### Company`,
      ...(q.company || []).map((x) => `- ${x}`),
      `### Based on your resume`,
      ...(q.basedOnResume || []).map((x) => `- ${x}`),
      `### System design`,
      ...(q.systemDesign || []).map((x) => `- ${x}`),
      `### Ask the interviewer`,
      ...(q.toAskInterviewer || []).map((x) => `- ${x}`),
      ``,
      `## Checklist`,
      ...(flow.preparation.checklist || []).map((x) => `- [ ] ${x}`),
      ``,
      `> Preparation material generated by IntervyoPrep Career Intelligence. Predictions about interviews are estimates, not company-confirmed facts.`,
    ]
      .filter(Boolean)
      .join("\n");

    res.setHeader("Content-Type", format === "txt" ? "text/plain; charset=utf-8" : "text/markdown; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${baseName}.${format === "txt" ? "txt" : "md"}"`);
    return res.send(format === "txt" ? md.replace(/[#*`]/g, "") : md);
  } catch (error) {
    return fail(res, 500, error.message);
  }
};

module.exports = {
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
  matchSkill,
};
