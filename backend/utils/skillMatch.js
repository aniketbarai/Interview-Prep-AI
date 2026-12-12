// Deterministic skill matching between one decoded JD and one parsed resume.
//
// Powers Step 1 (Current Skill Analyzer), Step 2 (JD Decoder context) and the
// Step 3 (Skill Gap Radar) numbers. The AI layer may explain or enrich text,
// but every number produced here is reproducible and unit-tested.
//
// Matching rules (deliberately conservative — accuracy over optimism):
//   - exact / alias name match                        → strong  (1.00)
//   - one name contains the other (Node.js ⊂ Node)    → strong  (0.9)
//   - token / abbreviation match (JS, REST, k8s)      → partial (0.6)
//   - resume mentions something the JD never asks for → "extra skill", not a gap
//   - no match at all                                 → gap
//
// Proficiency (0–5) is derived from *evidence strength*, never from the mere
// presence of a word:
//   base 0 (absent) · base 2 (mentioned) · +1 (used in a project) ·
//   +0.5 (used in a job role) · +0.5 (3+ mentions or seniority wording),
//   capped at the JD's own requirement + 1 unless the user self-assesses.

const { clamp } = require("./skillMath");
const { SKILL_TAXONOMY } = require("./resumeParser");

const ALIASES = {
  "node.js": ["node", "nodejs", "node js"],
  "next.js": ["nextjs", "next js"],
  "express.js": ["express", "expressjs"],
  "vue.js": ["vue", "vuejs"],
  "react": ["reactjs", "react.js"],
  "rest apis": ["rest", "restful", "rest api", "api design"],
  "ci/cd": ["cicd", "ci cd", "continuous integration", "github actions", "jenkins"],
  "postgresql": ["postgres", "psql"],
  "mongodb": ["mongo"],
  "kubernetes": ["k8s"],
  "javascript": ["js"],
  "typescript": ["ts"],
  "machine learning": ["ml"],
  "nlp": ["natural language processing", "llm", "large language model", "langchain"],
  "gcp": ["google cloud", "google cloud platform"],
  "go": ["golang"],
  ".net": ["dotnet", "asp.net", "net core"],
  "unit testing": ["jest", "pytest", "junit", "vitest", "mocha"],
  "e2e testing": ["cypress", "playwright", "selenium"],
  "system design": ["distributed systems", "scalability", "high availability"],
  "data structures": ["dsa", "data structure"],
  "algorithms": ["dsa", "algorithm"],
  "communication": ["stakeholder communication", "presentation"],
  "leadership": ["team lead", "mentoring", "people management"],
  "problem solving": ["analytical thinking", "critical thinking"],
  "collaboration": ["teamwork", "cross-functional"],
  "product management": ["product owner", "prd", "roadmapping"],
  "data visualization": ["tableau", "power bi", "looker", "charts"],
  "analytics": ["google analytics", "mixpanel", "amplitude"],
  "security": ["oauth", "jwt", "owasp", "authentication", "authorization"],
  "performance optimization": ["caching", "profiling", "lighthouse"],
  "microservices": ["microservice architecture", "service oriented"],
};

const CONTEXT_STRENGTH = [
  // Wording that signals real, senior-level usage rather than a name-drop.
  {
    regex: /\b(led|architected|designed|owned|spearheaded|migrated|scaled|mentored)\b/i,
    boost: 0.5,
    label: "leadership/ownership wording",
  },
  {
    regex: /\b(production|deployed|shipped|launched|in prod)\b/i,
    boost: 0.5,
    label: "production usage",
  },
  {
    regex: /\b(optimized|improved|reduced|increased)\b[^.]{0,40}\d/i,
    boost: 0.5,
    label: "measurable impact",
  },
];

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalize = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenVariants = (name) => {
  const key = normalize(name);
  const variants = new Set([key]);
  for (const extra of ALIASES[key] || []) variants.add(normalize(extra));
  // Base token without a version-ish suffix: "next.js" → "next", but keep
  // "react native" intact (dropping "native" would wrongly equal "react").
  const tokens = key.split(/[.\s]+/).filter(Boolean);
  const suffix = tokens.slice(1);
  const versionish = suffix.every((t) => ["js", "ts", "toolkit", "core", "jsx", "tsx"].includes(t));
  if (tokens.length === 2 && versionish && tokens[0].length >= 3) variants.add(tokens[0]);
  return [...variants].filter(Boolean);
};

const nameMatchStrength = (a, b) => {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const ax = tokenVariants(a);
  const by = tokenVariants(b);
  if (ax.some((v) => by.includes(v))) return 1;
  // Containment with a meaningful-length guard ("REST" ⊂ "REST APIs").
  // Only treat it as containment when the shorter name is a whole-word prefix,
  // so "React Native" vs "React" falls through to partial token overlap.
  const shorter = x.length <= y.length ? x : y;
  const longer = shorter === x ? y : x;
  if (
    longer.startsWith(shorter) &&
    shorter.length >= 4 &&
    /^[\s./-]/.test(longer.slice(shorter.length))
  ) {
    return 0.9;
  }
  // Token overlap: "React Native" vs "React" is NOT a full match.
  const ta = new Set(x.split(/[\s./-]+/).filter((t) => t.length > 1));
  const tb = new Set(y.split(/[\s./-]+/).filter((t) => t.length > 1));
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  if (!shared) return 0;
  return 0.6;
};

// Word-boundary matcher: "go" must never match inside "mongodb", "r" inside
// "react". Variants may contain regex metacharacters (C++, C#, .NET).
// Word-boundary match for one skill variant.
//
// Lookarounds rather than consuming delimiters: "Kubernetes." at the end of a
// sentence must match, and the char before ".NET"/"C++"/"C#" must still be
// treated as part of the token. Variants that are themselves regexes (the
// taxonomy stores forms like `node(?:\\.js|js)?`) are kept as-is; plain names
// like "C++" get escaped.
const lookaroundSafe = (variant) => {
  const raw = String(variant).trim();
  if (!raw) return null;
  // A bare word/name needs escaping so "C++" and ".NET" stay literal.
  const isLiteral = /^[a-z0-9][a-z0-9 +#.-]*$/i.test(raw);
  return isLiteral ? raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : raw;
};

const mentionsIn = (haystack, variant) => {
  if (!haystack) return false;
  const pattern = lookaroundSafe(variant);
  if (!pattern) return false;
  return new RegExp(`(?<![a-z0-9+#.])${pattern}(?![a-z0-9+#])`, "i").test(String(haystack));
};

// Find where a skill appears in the parsed resume and how strongly.
const resumeEvidenceFor = (skillName, parsed) => {
  const variants = tokenVariants(skillName);
  const haystacks = {
    skills: (parsed.skills || []).map((s) => s.name.toLowerCase()),
    experience: (parsed.experience || []).map(
      (e) => `${e.role || ""} ${e.company || ""} ${e.rawLine || ""} ${(e.bullets || []).join(" ")}`.toLowerCase()
    ),
    projects: (parsed.projects || []).map((p) => `${p.title} ${p.summary}`.toLowerCase()),
    achievements: (parsed.achievements?.items || []).map((a) => a.toLowerCase()),
    certifications: (parsed.certifications || []).map((c) => c.toLowerCase()),
    headline: [String(parsed.headline || "").toLowerCase()],
  };

  const matchedResumeSkills = (parsed.skills || []).filter(
    (s) => nameMatchStrength(s.name, skillName) >= 0.6
  );

  const anyMatch = (list) => list.some((line) => variants.some((v) => mentionsIn(line, v)));

  const inSkills = anyMatch(haystacks.skills) || matchedResumeSkills.length > 0;
  const inExperience = anyMatch(haystacks.experience);
  const inProjects = anyMatch(haystacks.projects);
  const inAchievements = anyMatch(haystacks.achievements);
  const inCertifications = anyMatch(haystacks.certifications);
  const inHeadline = anyMatch(haystacks.headline);

  return {
    inResume: inSkills || inExperience || inProjects || inAchievements || inCertifications || inHeadline,
    inSkills,
    inExperience,
    inProjects,
    inAchievements,
    inCertifications,
    mentions: matchedResumeSkills.reduce((sum, s) => sum + (s.mentions || 1), 0) || (inSkills ? 1 : 0),
    raw: matchedResumeSkills,
  };
};

const findContextBoost = (skillName, resumeText) => {
  const text = String(resumeText || "");
  if (!text) return { boost: 0, labels: [] };
  const variants = tokenVariants(skillName);
  let boost = 0;
  const labels = [];
  const lower = text.toLowerCase();
  for (const rule of CONTEXT_STRENGTH) {
    // Look at the sentence window around EVERY mention of the skill.
    let matched = false;
    for (const variant of variants) {
      let from = 0;
      while (!matched) {
        const idx = lower.indexOf(variant, from);
        if (idx === -1) break;
        // Ignore matches that are inside a longer word ("go" in "mongodb").
        const before = idx === 0 ? "" : lower[idx - 1];
        const after = lower[idx + variant.length] || "";
        const isWordChar = (c) => /[a-z0-9+#.]/.test(c);
        if (isWordChar(before) || isWordChar(after)) {
          from = idx + variant.length;
          continue;
        }
        const window = text.slice(Math.max(0, idx - 160), idx + 220);
        if (rule.regex.test(window)) {
          boost += rule.boost;
          labels.push(rule.label);
          matched = true;
          break;
        }
        from = idx + variant.length;
      }
      if (matched) break;
    }
  }
  return { boost: Math.min(boost, 1), labels };
};

/**
 * Estimate proficiency for one JD skill from resume evidence.
 * Returns { level, confidence, evidenceSource, note, directness }
 */
const estimateProficiency = ({ skillName, requiredProficiency, evidence, resumeText, selfLevel = null }) => {
  if (selfLevel !== null && selfLevel !== undefined && selfLevel !== "") {
    return {
      level: clamp(Math.round(Number(selfLevel) || 0), 0, 5),
      confidence: 90,
      evidenceSource: "selfAssessed",
      verified: true,
      directness: "exact",
      note: `Self-assessed at ${clamp(Math.round(Number(selfLevel) || 0), 0, 5)}/5.`,
    };
  }

  if (!evidence.inResume) {
    return {
      level: 0,
      confidence: 20,
      evidenceSource: "none",
      verified: false,
      directness: "none",
      note: "Not found in the resume.",
    };
  }

  let level = 2; // mentioned at all → basic exposure, never mastery
  const reasons = ["mentioned in the resume"];

  if (evidence.inProjects) {
    level += 1;
    reasons.push("used in a project");
  }
  if (evidence.inExperience) {
    level += 0.5;
    reasons.push("used in a job role");
  }
  if (evidence.mentions >= 3) {
    level += 0.5;
    reasons.push("multiple mentions");
  }
  if (evidence.inCertifications) {
    level += 0.5;
    reasons.push("certification evidence");
  }

  const context = findContextBoost(skillName, resumeText);
  if (context.boost) {
    level += context.boost;
    reasons.push(...context.labels);
  }

  // Mentions in a dedicated skills list only = exposure, not depth.
  if (evidence.inSkills && !evidence.inExperience && !evidence.inProjects) {
    level = Math.min(level, 2);
    reasons.push("listed in skills only");
  }

  // Never claim more than one level above what this JD asks for — resumes
  // rarely over-qualify for a specific posting and this prevents inflation.
  const cap = clamp((Number(requiredProficiency) || 3) + 1, 2, 5);
  level = clamp(Math.round(level), 1, cap);

  const confidence = clamp(
    35 + (evidence.inExperience ? 25 : 0) + (evidence.inProjects ? 15 : 0) + (evidence.mentions >= 3 ? 10 : 0) + (context.boost ? 10 : 0),
    25,
    80
  );

  return {
    level,
    confidence,
    evidenceSource: evidence.inExperience || evidence.inProjects ? "resume" : "resume",
    verified: false,
    directness: "exact",
    note: `Estimated ${level}/5 from resume: ${[...new Set(reasons)].join(", ")}.`,
  };
};

/**
 * Match a JD skill against the resume.
 * @param {object} skill - { name, category, requiredProficiency, kind }
 */
const matchSkill = ({ skill, parsed, resumeText }) => {
  const evidence = resumeEvidenceFor(skill.name, parsed);
  const requirement = clamp(Number(skill.requiredProficiency) || 3, 0, 5);
  const estimate = estimateProficiency({
    skillName: skill.name,
    requiredProficiency: requirement,
    evidence,
    resumeText,
  });
  const gap = clamp(requirement - estimate.level, 0, 5);

  // Canonical category from the taxonomy when the JD left it generic.
  let category = skill.category || "Tools and Technologies";
  if (category === "Tools and Technologies" || !category) {
    const taxon = SKILL_TAXONOMY.find((t) => nameMatchStrength(t.name, skill.name) >= 0.9);
    if (taxon) category = taxon.category;
  }

  return {
    name: skill.name,
    category,
    kind: skill.kind || "required",
    isCore: (skill.kind || "required") === "required",
    jdMentions: skill.mentions || 1,
    requiredProficiency: requirement,
    currentProficiency: estimate.level,
    gap,
    matched: evidence.inResume,
    confidence: estimate.confidence,
    evidenceSource: estimate.evidenceSource,
    verified: estimate.verified,
    evidence: {
      note: estimate.note,
      inSkillsSection: evidence.inSkills,
      inExperience: evidence.inExperience,
      inProjects: evidence.inProjects,
      inCertifications: evidence.inCertifications,
      mentions: evidence.mentions,
      locations: [
        evidence.inSkills && "skills section",
        evidence.inExperience && "work experience",
        evidence.inProjects && "projects",
        evidence.inAchievements && "achievements",
        evidence.inCertifications && "certifications",
        evidence.inHeadline && "headline",
      ].filter(Boolean),
    },
  };
};

/**
 * Compare a full JD analysis against a parsed resume.
 * @returns complete comparison object used by steps 1–3
 */
const compareJdToResume = ({ jobAnalysis, parsed, resumeText, selfAssessments = {} }) => {
  const required = (jobAnalysis.requiredSkills || []).map((s) => ({ ...s, kind: "required" }));
  const preferred = (jobAnalysis.preferredSkills || []).map((s) => ({ ...s, kind: "preferred" }));

  // Merge duplicates, letting the required entry win.
  const merged = new Map();
  for (const skill of [...required, ...preferred]) {
    const key = normalize(skill.name);
    const existing = merged.get(key);
    if (!existing || (skill.kind === "required" && existing.kind === "preferred")) {
      merged.set(key, skill);
    }
  }

  const allSkills = [...merged.values()].map((skill) => {
    const base = matchSkill({ skill, parsed, resumeText });
    const selfRaw =
      selfAssessments[skill.name] ??
      Object.entries(selfAssessments || {}).find(
        ([k]) => normalize(k) === normalize(skill.name)
      )?.[1];

    if (selfRaw === undefined || selfRaw === null || selfRaw === "") return base;

    // A self-assessment is authoritative: it replaces the AI/rule estimate.
    const level = clamp(Math.round(Number(selfRaw) || 0), 0, 5);
    return {
      ...base,
      currentProficiency: level,
      gap: clamp(base.requiredProficiency - level, 0, 5),
      confidence: 90,
      evidenceSource: "selfAssessed",
      verified: true,
      matched: true,
      evidence: { ...base.evidence, note: `Self-assessed at ${level}/5 (overrides resume estimate).` },
    };
  });

  const sortByPriority = (list) =>
    [...list].sort(
      (a, b) =>
        b.gap * (b.isCore ? 2 : 1) - a.gap * (a.isCore ? 2 : 1) ||
        b.requiredProficiency - a.requiredProficiency ||
        a.name.localeCompare(b.name)
    );

  const matched = allSkills.filter((s) => s.matched);
  const missing = sortByPriority(allSkills.filter((s) => !s.matched));
  const gaps = sortByPriority(allSkills.filter((s) => s.gap > 0));
  const strengths = matched.filter((s) => s.gap === 0).sort((a, b) => b.currentProficiency - a.currentProficiency);

  // Readiness mirrors skillMath.computeReadiness so both suites agree.
  const readiness = computeReadiness(allSkills);

  // Resume skills the JD never mentioned — useful for "extra strengths".
  const jdNames = allSkills.map((s) => s.name);
  const extras = (parsed.skills || [])
    .filter((s) => !jdNames.some((n) => nameMatchStrength(n, s.name) >= 0.6))
    .slice(0, 20)
    .map((s) => ({ name: s.name, category: s.category, mentions: s.mentions }));

  const byCategory = () => {
    const map = new Map();
    for (const skill of allSkills) {
      if (!map.has(skill.category)) map.set(skill.category, []);
      map.get(skill.category).push(skill);
    }
    return [...map.entries()].map(([name, items]) => ({
      name,
      skillCount: items.length,
      matchedCount: items.filter((s) => s.matched).length,
      missingCount: items.filter((s) => !s.matched).length,
      gapAvg: Math.round((items.reduce((sum, s) => sum + s.gap, 0) / items.length) * 10) / 10,
      currentAvg: Math.round((items.reduce((sum, s) => sum + s.currentProficiency, 0) / items.length) * 10) / 10,
      requiredAvg: Math.round((items.reduce((sum, s) => sum + s.requiredProficiency, 0) / items.length) * 10) / 10,
      skills: items.map((s) => s.name),
    }));
  };

  const total = allSkills.length || 0;
  const matchRate = total ? Math.round((matched.length / total) * 100) : 0;

  // Experience fit — deterministic comparison of resume tenure vs JD demand.
  const requiredYears = parseYears(jobAnalysis.experienceRequirement);
  const metYears = (parsed.years || 0) >= requiredYears;
  const experienceFit = {
    requiredYears,
    candidateYears: parsed.years || 0,
    met: requiredYears === 0 ? null : metYears,
    explanation:
      requiredYears === 0
        ? "The JD does not state a numeric experience requirement."
        : metYears
          ? `Your ${parsed.years} year(s) of experience meets the ${requiredYears}-year requirement.`
          : `The JD asks for ${requiredYears} year(s); the resume shows about ${parsed.years} year(s).`,
  };

  const educationFit = assessEducation(jobAnalysis.education, parsed.education);

  return {
    skills: sortByPriority(allSkills),
    matched,
    missing,
    gaps,
    strengths,
    extras,
    categories: byCategory(),
    readiness: {
      value: readiness,
      explanation:
        readiness >= 80
          ? "Strong fit — the resume already evidences most of the weighted requirements."
          : readiness >= 55
            ? "Partial fit — core requirements are partly evidenced; close the priority gaps below."
            : "Early fit — several core requirements have no evidence in the resume yet.",
    },
    coverage: {
      total: total,
      matched: matched.length,
      missing: missing.length,
      matchRate,
      requiredTotal: allSkills.filter((s) => s.isCore).length,
      requiredMatched: allSkills.filter((s) => s.isCore && s.matched).length,
    },
    experienceFit,
    educationFit,
    topStrengths: strengths.slice(0, 6),
    topGaps: gaps.slice(0, 8),
    mustLearn: gaps.filter((s) => s.isCore).slice(0, 6),
    quickWins: gaps.filter((s) => !s.isCore).slice(0, 6),
  };
};

// "3-5 years", "5+ years", "2 years" → number (average for ranges).
const parseYears = (text) => {
  const s = String(text || "");
  const range = s.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years|yrs)/i);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const plus = s.match(/(\d+(?:\.\d+)?)\s*\+\s*(?:years|yrs)/i);
  if (plus) return Number(plus[1]);
  const plain = s.match(/(\d+(?:\.\d+)?)\s*(?:years|yrs)/i);
  if (plain) return Number(plain[1]);
  return 0;
};

const EDUCATION_RANK = {
  PhD: 5,
  "M.Tech": 4,
  MBA: 4,
  MCA: 4,
  "M.Sc": 4,
  "M.A": 4,
  "B.Tech": 3,
  "B.E": 3,
  BCA: 3,
  "B.Sc": 3,
  "B.Com": 3,
  Diploma: 2,
  "Higher Secondary": 1,
};

// JD education lines are free text ("Bachelor's degree in CS", "B.E/B.Tech").
// Map the wording onto the same rank scale used for resume degrees.
const JD_EDUCATION_PATTERNS = [
  { regex: /ph\.?d|doctorate/i, label: "PhD" },
  { regex: /master|m\.?tech|mba|mca|m\.?sc|post[- ]?graduate/i, label: "M.Tech" },
  { regex: /bachelor|b\.?tech|b\.?e\b|bca|b\.?sc|under[- ]?graduate|degree in/i, label: "B.Tech" },
  { regex: /diploma|polytechnic/i, label: "Diploma" },
  { regex: /high school|12th|higher secondary|hsc/i, label: "Higher Secondary" },
];

const assessEducation = (jdEducation, resumeEducation) => {
  const requirement = (jdEducation || []).join(" ");
  if (!requirement.trim()) {
    return { required: "", candidate: resumeEducation?.degrees?.[0]?.degree || "", met: null, explanation: "No formal education requirement stated in the JD." };
  }
  const jdRank = Math.max(
    0,
    ...JD_EDUCATION_PATTERNS.filter((p) => p.regex.test(requirement)).map(
      (p) => EDUCATION_RANK[p.label] || 0
    )
  );
  const candidateBest = Math.max(
    0,
    ...(resumeEducation?.degrees || []).map((d) => EDUCATION_RANK[d.degree] || 0)
  );
  const met = jdRank === 0 ? null : candidateBest >= jdRank;
  return {
    required: requirement.slice(0, 240),
    candidate: (resumeEducation?.degrees || []).map((d) => d.degree).join(", "),
    met,
    explanation:
      jdRank === 0
        ? "The JD mentions education but not a comparable degree level."
        : met
          ? `Your ${(resumeEducation?.degrees || []).map((d) => d.degree).join("/") || "qualification"} satisfies the stated education bar.`
          : `The JD asks for a higher qualification than the resume shows (${(resumeEducation?.degrees || []).map((d) => d.degree).join("/") || "none detected"}).`,
  };
};

// Local copy kept to avoid a circular import with skillMath.
function computeReadiness(skills) {
  const items = (skills || []).filter((s) => (Number(s.requiredProficiency) || 0) > 0);
  if (!items.length) return 100;
  let earned = 0;
  let possible = 0;
  for (const s of items) {
    const importance = clamp(Number(s.isCore ? 5 : 3), 1, 5);
    const required = clamp(Number(s.requiredProficiency) || 0, 0, 5);
    const current = clamp(Number(s.currentProficiency) || 0, 0, 5);
    earned += importance * Math.min(current, required);
    possible += importance * required;
  }
  return clamp(Math.round((earned / possible) * 100), 0, 100);
}

module.exports = {
  mentionsIn,
  compareJdToResume,
  matchSkill,
  estimateProficiency,
  resumeEvidenceFor,
  nameMatchStrength,
  tokenVariants,
  parseYears,
  assessEducation,
  computeReadiness,
};
