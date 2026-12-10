// Module 1 service — JD Decoder.
// AI extracts structure; the complexity score is computed deterministically
// (utils/jdScoring.js). AI output is validated and coerced before it is used.

const {
  PROMPT_VERSION,
  SKILL_CATEGORIES,
  jdDecoderSystem,
  jdDecoderUser,
} = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");
const { computeComplexity } = require("../../utils/jdScoring");
const { asStringArray, asNumber } = require("../../utils/safeJson");

const MAX_JD_CHARS = 28000;

const cleanSkillList = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") {
        return { name: item.trim().slice(0, 120), category: "Tools and Technologies", detail: "", requiredProficiency: 3 };
      }
      if (item && typeof item === "object" && item.name) {
        const category = SKILL_CATEGORIES.includes(item.category)
          ? item.category
          : "Tools and Technologies";
        return {
          name: String(item.name).trim().slice(0, 120),
          category,
          detail: String(item.detail || "").slice(0, 300),
          requiredProficiency: asNumber(item.requiredProficiency, 0, 5, 3),
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 60);
};

const validateExtraction = (data) => {
  if (!data || typeof data !== "object") throw new Error("JD extraction returned no object");
  const str = (v, max = 300) => String(v || "").trim().slice(0, max);

  return {
    jobTitle: str(data.jobTitle, 150),
    companyName: str(data.companyName, 150),
    department: str(data.department, 150),
    experienceRequirement: str(data.experienceRequirement, 150),
    employmentType: str(data.employmentType, 80),
    location: str(data.location, 150),
    workArrangement: str(data.workArrangement, 80),
    requiredSkills: cleanSkillList(data.requiredSkills),
    preferredSkills: cleanSkillList(data.preferredSkills),
    programmingLanguages: asStringArray(data.programmingLanguages),
    frameworks: asStringArray(data.frameworks),
    databases: asStringArray(data.databases),
    cloudDevOps: asStringArray(data.cloudDevOps),
    softSkills: asStringArray(data.softSkills),
    education: asStringArray(data.education),
    certifications: asStringArray(data.certifications),
    responsibilities: asStringArray(data.responsibilities, { max: 30, maxLen: 500 }),
    deliverables: asStringArray(data.deliverables, { max: 30, maxLen: 500 }),
    keywords: asStringArray(data.keywords),
    hiddenRequirements: (Array.isArray(data.hiddenRequirements) ? data.hiddenRequirements : [])
      .filter((h) => h && h.text)
      .map((h) => ({ text: str(h.text, 400), explanation: str(h.explanation, 600) }))
      .slice(0, 15),
    inferredInterviewTopics: asStringArray(data.inferredInterviewTopics),
    roleCategory: {
      name: str(data.roleCategory?.name, 120),
      explanation: str(data.roleCategory?.explanation, 600),
    },
    experienceAssessment: {
      level: str(data.experienceAssessment?.level, 120),
      explanation: str(data.experienceAssessment?.explanation, 600),
    },
    mostImportantRequirements: (
      Array.isArray(data.mostImportantRequirements) ? data.mostImportantRequirements : []
    )
      .filter((r) => r && r.text)
      .map((r) => ({ text: str(r.text, 400), reason: str(r.reason, 600) }))
      .slice(0, 10),
    interviewRounds: (Array.isArray(data.interviewRounds) ? data.interviewRounds : [])
      .filter((r) => r && r.round)
      .map((r) => ({
        round: str(r.round, 120),
        likelihood: ["possible", "reported", "confirmed"].includes(r.likelihood)
          ? r.likelihood
          : "possible",
        rationale: str(r.rationale, 600),
      }))
      .slice(0, 12),
    technicalQuestions: (Array.isArray(data.technicalQuestions) ? data.technicalQuestions : [])
      .filter((q) => q && q.question)
      .map((q) => ({
        question: str(q.question, 600),
        topic: str(q.topic, 120),
        difficulty: ["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium",
      }))
      .slice(0, 25),
    hrQuestions: asStringArray(data.hrQuestions, { max: 15, maxLen: 600 }),
    resumeKeywords: asStringArray(data.resumeKeywords),
  };
};

/**
 * Run the full JD decode: AI extraction + deterministic complexity scoring.
 * @returns {{ extraction: object, complexity: object, usage: object, promptVersion: string }}
 */
const decodeJobDescription = async ({ jobTitle, companyName, jdText }) => {
  const text = String(jdText || "").trim();
  if (text.length < 40) {
    const err = new Error("Job description is too short to analyze (min 40 characters)");
    err.status = 400;
    throw err;
  }
  if (text.length > MAX_JD_CHARS) {
    const err = new Error(`Job description is too long (max ${MAX_JD_CHARS} characters)`);
    err.status = 400;
    throw err;
  }

  const { data, usage } = await completeJson({
    system: jdDecoderSystem(),
    user: jdDecoderUser({ jobTitle, companyName, jdText: text }),
    validate: validateExtraction,
    maxTokens: 3200,
    retries: 2,
  });

  // User-provided identity wins over model guesses when supplied.
  if (jobTitle && !data.jobTitle) data.jobTitle = jobTitle;
  if (companyName && !data.companyName) data.companyName = companyName;

  const complexity = computeComplexity(data);

  return {
    extraction: data,
    complexity,
    usage,
    promptVersion: PROMPT_VERSION.JD_DECODER,
  };
};

module.exports = { decodeJobDescription, validateExtraction, cleanSkillList };
