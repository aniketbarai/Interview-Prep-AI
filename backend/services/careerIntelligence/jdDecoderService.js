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
const { SKILL_TAXONOMY, matchAliasCount } = require("../../utils/resumeParser");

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

// Deterministic requirement extraction used when the model returns no skills
// (or is unavailable). Scans the JD against the same skill taxonomy the resume
// parser uses, so Step 3 can still match like-for-like.
const inferSkillsFromText = (jdText) => {
  const text = String(jdText || "");
  const lower = text.toLowerCase();
  const found = [];
  for (const skill of SKILL_TAXONOMY) {
    let mentions = 0;
    // Reuse the resume parser's boundary matcher so a JD and a resume are read
    // with identical rules (otherwise the two sides can never match up).
    for (const alias of skill.aliases) mentions += matchAliasCount(lower, alias);
    if (mentions) found.push({ ...skill, mentions });
  }
  // "nice to have" / "preferred" / "bonus" sections mark preferred skills.
  const preferredIdx = lower.search(/\b(nice to have|preferred|bonus|good to have|plus a)\b/);

  // Deterministic requirement facts the comparison steps rely on.
  const yearsMatch =
    text.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years|yrs)/i) ||
    text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years|yrs)(?:\s+of)?\s+(?:relevant\s+|professional\s+|hands-on\s+)?experience/i);
  const experienceRequirement = yearsMatch ? yearsMatch[0].replace(/\s+/g, " ").trim() : "";

  const education = [];
  const eduMatch = text.match(/(bachelor'?s?|master'?s?|b\.?tech|m\.?tech|b\.?e\b|mca|bca|ph\.?d)[^.\n]{0,120}/i);
  if (eduMatch) education.push(eduMatch[0].replace(/\s+/g, " ").trim().slice(0, 160));
  // Word boundaries matter here: /intern(ship)?/ would classify any JD that
  // mentions "internal tools" as an internship.
  const workArrangement = /\bhybrid\b/i.test(text)
    ? "Hybrid"
    : /\b(remote|work from home|wfh)\b/i.test(text)
      ? "Remote"
      : /\b(on-?site|in-?office)\b/i.test(text)
        ? "On-site"
        : "";
  const employmentType = /\bfull[- ]?time\b/i.test(text)
    ? "Full-time"
    : /\b(contract|contractor|freelance)\b/i.test(text)
      ? "Contract"
      : /\bintern(ship)?s?\b/i.test(text)
        ? "Internship"
        : "";
  const skills = found
    .map((s) => {
      const firstIdx = lower.indexOf(s.name.toLowerCase());
      return {
        name: s.name,
        category: s.category,
        detail: "",
        // Requirement level is a deterministic default: 4 for core tools,
        // 3 for supporting ones. The AI path overrides this when available.
        requiredProficiency: s.category === "Communication and Soft Skills" ? 2 : 3,
        kind: preferredIdx > 0 && firstIdx > preferredIdx ? "preferred" : "required",
        mentions: s.mentions,
      };
    })
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 40);

  return { skills, experienceRequirement, education, workArrangement, employmentType };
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

  // Accuracy guard: a real posting always names technologies. If the model
  // returned none, derive them deterministically so downstream steps still work.
  if (!data.requiredSkills.length && !data.preferredSkills.length) {
    const { skills: inferred, experienceRequirement, education, workArrangement, employmentType } =
      inferSkillsFromText(text);
    if (experienceRequirement && !data.experienceRequirement) data.experienceRequirement = experienceRequirement;
    if (education.length && !data.education.length) data.education = education;
    if (workArrangement && !data.workArrangement) data.workArrangement = workArrangement;
    if (employmentType && !data.employmentType) data.employmentType = employmentType;
    data.requiredSkills = inferred
      .filter((s) => s.kind === "required")
      .map(({ name, category, detail, requiredProficiency }) => ({ name, category, detail, requiredProficiency }));
    data.preferredSkills = inferred
      .filter((s) => s.kind === "preferred")
      .map(({ name, category, detail, requiredProficiency }) => ({
        name,
        category,
        detail,
        requiredProficiency: Math.min(requiredProficiency, 3),
      }));
    if (!data.programmingLanguages.length && inferred.length) {
      data.programmingLanguages = inferred
        .filter((s) => s.category === "Programming Languages")
        .map((s) => s.name)
        .slice(0, 10);
    }
    // Fallback key requirements: the JD's own bullet lines, stated requirements first.
    if (!data.mostImportantRequirements.length) {
      data.mostImportantRequirements = text
        .split("\n")
        .map((l) => l.replace(/^\s*[-•*\d.]+\s*/, "").trim())
        .filter((l) => l.length > 24 && l.length < 180 && /experience|knowledge|design|build|own|operate|strong|familiar|hand[s ]?on/i.test(l))
        .slice(0, 6)
        .map((line) => ({ text: line, reason: "Stated requirement in the job description." }));
    }
  }

  const complexity = computeComplexity(data);

  return {
    extraction: data,
    complexity,
    usage,
    promptVersion: PROMPT_VERSION.JD_DECODER,
  };
};

module.exports = { decodeJobDescription, validateExtraction, cleanSkillList, inferSkillsFromText };
