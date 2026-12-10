// Module 2 service — Skill Gap Radar.
// All numeric scores (gap, priority, readiness, category rollups) are computed
// deterministically in utils/skillMath.js. The AI layer supplies evidence,
// explanations and learning recommendations only — it never sets final scores.

const {
  PROMPT_VERSION,
  skillGapSystem,
  skillGapUser,
} = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");
const {
  computeGap,
  computeImportance,
  computeLearningPriority,
  computeReadiness,
  estimateCurrentProficiency,
  summarizeCategories,
  buildPriorityMatrix,
} = require("../../utils/skillMath");
const { truncateText, asNumber } = require("../../utils/safeJson");

// Signals in resume text that justify bumping the estimate above "bare mention".
const STRONG_CONTEXT = [
  "led ", "architected", "designed and built", "expert", "specialist", "primary",
  "owned ", "mentor", "5+ years", "4+ years", "3+ years", "production",
];
const PROJECT_CONTEXT = ["project", "built", "implemented", "developed", "shipped", "deployed"];

const analyzeResumeForSkill = (resumeText, skillName) => {
  const text = String(resumeText || "").toLowerCase();
  const name = String(skillName || "").toLowerCase().trim();
  if (!text || !name) return { inResume: false, boosts: 0, mentions: 0 };

  // Word-boundary-ish match so "R" does not match every word containing r.
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#.]|$)`, "gi");
  const matches = text.match(re);
  const mentions = matches ? matches.length : 0;
  if (!mentions) return { inResume: false, boosts: 0, mentions: 0 };

  // Context window around the first mention.
  const idx = text.search(re);
  const window = text.slice(Math.max(0, idx - 120), idx + 220);
  let boosts = 0;
  if (mentions >= 3) boosts += 0.5;
  if (mentions >= 2) boosts += 0.5;
  if (STRONG_CONTEXT.some((w) => window.includes(w))) boosts += 1;
  else if (PROJECT_CONTEXT.some((w) => window.includes(w))) boosts += 0.5;

  return { inResume: true, boosts: Math.min(boosts, 2), mentions };
};

/**
 * Build the full skill assessment deterministically, then enrich with AI.
 * @param {object} opts
 * @param {object} opts.jobAnalysis - JobAnalysis document (uses skills + identity)
 * @param {string} [opts.resumeText]
 * @param {object} [opts.selfAssessments] - { skillName: 0-5 }
 * @param {number} [opts.interviewEvidence] - 0-2 from past interview performance
 */
const assessSkills = async ({ jobAnalysis, resumeText = "", selfAssessments = {}, interviewEvidence = 0 }) => {
  const required = (jobAnalysis.requiredSkills || []).map((s) => ({
    name: s.name,
    category: s.category || "Tools and Technologies",
    kind: "required",
    requiredProficiency: s.requiredProficiency ?? 3,
  }));
  const preferred = (jobAnalysis.preferredSkills || []).map((s) => ({
    name: s.name,
    category: s.category || "Tools and Technologies",
    kind: "preferred",
    requiredProficiency: Math.min(s.requiredProficiency ?? 3, 3),
  }));

  const merged = new Map();
  for (const item of [...required, ...preferred]) {
    const key = item.name.toLowerCase();
    const existing = merged.get(key);
    if (!existing || (item.kind === "required" && existing.kind === "preferred")) {
      merged.set(key, item);
    }
  }

  const skills = [];
  for (const item of merged.values()) {
    const selfRaw = selfAssessments[item.name] ?? selfAssessments[item.name.toLowerCase()];
    const selfLevel =
      selfRaw === undefined || selfRaw === null || selfRaw === ""
        ? null
        : asNumber(selfRaw, 0, 5, null);

    const resumeSignals = analyzeResumeForSkill(resumeText, item.name);
    const estimate = estimateCurrentProficiency({
      selfLevel,
      inResume: resumeSignals.inResume,
      resumeBoosts: resumeSignals.boosts,
      interviewEvidence,
    });

    const importance = computeImportance({
      kind: item.kind,
      requiredProficiency: item.requiredProficiency,
    });
    const gap = computeGap(item.requiredProficiency, estimate.level);

    const evidenceParts = [estimate.note];
    if (resumeSignals.inResume) {
      evidenceParts.push(`Found in resume (${resumeSignals.mentions} mention${resumeSignals.mentions === 1 ? "" : "s"}).`);
    } else {
      evidenceParts.push("Not found in the provided profile text.");
    }

    skills.push({
      name: item.name,
      category: item.category,
      importance,
      requiredProficiency: item.requiredProficiency,
      currentProficiency: estimate.level,
      gap,
      learningPriority: computeLearningPriority(gap, importance),
      confidence: estimate.confidence,
      evidence: evidenceParts.join(" "),
      evidenceSource: estimate.source,
      verified: estimate.verified,
      recommendation: {
        meaning: "",
        whyRequired: item.kind === "required"
          ? `Explicitly required for the ${jobAnalysis.jobTitle || "target"} role.`
          : "Listed as a preferred (nice-to-have) skill for this role.",
        whatYouLack: gap > 0
          ? `Estimated level ${estimate.level}/5 versus required ${item.requiredProficiency}/5.`
          : "Estimated level already meets the requirement.",
        learningTopics: [],
        exercises: [],
        miniProject: "",
        interviewQuestions: [],
        estimatedHours: 0,
        milestones: [],
      },
    });
  }

  // Deterministic rollups.
  const readinessScore = computeReadiness(skills);
  const categories = summarizeCategories(skills);
  const priorityMatrix = buildPriorityMatrix(skills);
  const sorted = [...skills].sort((a, b) => b.learningPriority - a.learningPriority);
  const strengths = sorted
    .filter((s) => s.gap === 0 && s.currentProficiency > 0)
    .slice(0, 6)
    .map((s) => s.name);
  const weaknesses = sorted.filter((s) => s.gap > 0).slice(0, 8).map((s) => s.name);

  const readiness = {
    value: readinessScore,
    explanation:
      readinessScore >= 80
        ? `Strong match — ${readinessScore}% of the weighted requirement is already covered by evidence.`
        : readinessScore >= 55
          ? `Partial match — ${readinessScore}% covered; the focused gaps below are worth closing before the interview.`
          : `Early stage — ${readinessScore}% covered. Prioritise the high-importance gaps first.`,
    factors: categories.map((c) => ({ label: c.name, value: c.gapAvg })),
  };

  // AI enrichment (evidence polish + recommendations). Failure degrades gracefully.
  let usage = { promptTokens: 0, completionTokens: 0 };
  try {
    const { data, usage: aiUsage } = await completeJson({
      system: skillGapSystem(),
      user: skillGapUser({
        jobTitle: jobAnalysis.jobTitle,
        companyName: jobAnalysis.companyName,
        skills: skills.map((s) => ({
          name: s.name,
          category: s.category,
          requiredProficiency: s.requiredProficiency,
          importance: s.importance,
        })),
        resumeText,
        selfAssessments,
      }),
      maxTokens: 3200,
      retries: 1,
      validate: (d) => {
        if (!d || !Array.isArray(d.skillInsights)) throw new Error("skillInsights missing");
        return d;
      },
    });
    usage = aiUsage;

    const insights = new Map(
      data.skillInsights.map((i) => [String(i.name || "").toLowerCase(), i])
    );
    for (const skill of skills) {
      const insight = insights.get(skill.name.toLowerCase());
      if (!insight) continue;

      // Only accept the AI's suggested level when our estimate is unverified
      // and evidence is thin — deterministic numbers stay authoritative.
      if (!skill.verified && skill.confidence < 45) {
        const suggested = asNumber(insight.suggestedCurrentProficiency, 0, 5, skill.currentProficiency);
        if (Number.isFinite(suggested)) {
          skill.currentProficiency = Math.round(suggested);
          skill.gap = computeGap(skill.requiredProficiency, skill.currentProficiency);
          skill.learningPriority = computeLearningPriority(skill.gap, skill.importance);
          skill.evidenceSource = "aiEstimated";
          skill.confidence = asNumber(insight.confidence, 0, 100, skill.confidence);
        }
      }
      if (insight.evidence) {
        skill.evidence = `${skill.evidence} ${String(insight.evidence).slice(0, 600)}`;
      }
      const rec = insight.recommendation || {};
      skill.recommendation = {
        meaning: String(rec.meaning || "").slice(0, 600),
        whyRequired: String(rec.whyRequired || skill.recommendation.whyRequired).slice(0, 600),
        whatYouLack: String(rec.whatYouLack || skill.recommendation.whatYouLack).slice(0, 600),
        learningTopics: (rec.learningTopics || []).slice(0, 10).map(String),
        exercises: (rec.exercises || []).slice(0, 8).map(String),
        miniProject: String(rec.miniProject || "").slice(0, 600),
        interviewQuestions: (rec.interviewQuestions || []).slice(0, 8).map(String),
        estimatedHours: asNumber(rec.estimatedHours, 0, 500, 0),
        milestones: (rec.milestones || []).slice(0, 8).map(String),
      };
    }
  } catch (error) {
    // Graceful fallback: deterministic numbers and template text remain valid.
    console.error("[skill-gap] AI enrichment skipped:", error?.message || error);
    for (const skill of skills) {
      if (!skill.recommendation.meaning) {
        skill.recommendation.meaning = `${skill.name} — core ${skill.category.toLowerCase()} skill for this role.`;
      }
    }
  }

  // Re-sort after any enrichment changes and refresh deterministic rollups.
  sorted.length = 0;
  sorted.push(...[...skills].sort((a, b) => b.learningPriority - a.learningPriority));
  const finalReadiness = computeReadiness(sorted);
  readiness.value = finalReadiness;
  readiness.explanation =
    finalReadiness >= 80
      ? `Strong match — ${finalReadiness}% of the weighted requirement is already covered by evidence.`
      : finalReadiness >= 55
        ? `Partial match — ${finalReadiness}% covered; the focused gaps below are worth closing before the interview.`
        : `Early stage — ${finalReadiness}% covered. Prioritise the high-importance gaps first.`;

  return {
    skills: sorted,
    categories: summarizeCategories(sorted),
    readinessScore: readiness,
    strengths,
    weaknesses,
    priorityMatrix: buildPriorityMatrix(sorted),
    resumeProvided: !!resumeText,
    resumeExcerpt: truncateText(resumeText, 1500),
    promptVersion: PROMPT_VERSION.SKILL_GAP,
    usage,
  };
};

/**
 * Recompute deterministic numbers after a user edits self-assessments.
 * (No AI call — numbers only.)
 */
const recomputeWithSelfAssessments = (assessment, selfAssessments) => {
  const map = new Map(
    Object.entries(selfAssessments || {}).map(([k, v]) => [k.toLowerCase(), v])
  );

  for (const skill of assessment.skills) {
    const selfRaw = map.get(skill.name.toLowerCase());
    if (selfRaw === undefined || selfRaw === null || selfRaw === "") continue;
    const level = asNumber(selfRaw, 0, 5, skill.currentProficiency);
    skill.currentProficiency = Math.round(level);
    skill.verified = true;
    skill.evidenceSource = "selfAssessed";
    skill.confidence = 85;
    skill.gap = computeGap(skill.requiredProficiency, skill.currentProficiency);
    skill.learningPriority = computeLearningPriority(skill.gap, skill.importance);
    skill.evidence = `Self-assessed at ${skill.currentProficiency}/5 by the user. ${skill.evidence}`;
    if (skill.gap === 0) {
      skill.recommendation.whatYouLack = "Self-assessed level meets the requirement.";
    }
  }

  const sorted = [...assessment.skills].sort((a, b) => b.learningPriority - a.learningPriority);
  assessment.skills = sorted;
  assessment.categories = summarizeCategories(sorted);
  const readinessScore = computeReadiness(sorted);
  assessment.readinessScore = {
    value: readinessScore,
    explanation: `Updated after your self-assessment: ${readinessScore}% of the weighted requirement is covered.`,
    factors: assessment.readinessScore?.factors || [],
  };
  assessment.priorityMatrix = buildPriorityMatrix(sorted);
  assessment.strengths = sorted
    .filter((s) => s.gap === 0 && s.currentProficiency > 0)
    .slice(0, 6)
    .map((s) => s.name);
  assessment.weaknesses = sorted.filter((s) => s.gap > 0).slice(0, 8).map((s) => s.name);
  return assessment;
};

module.exports = { assessSkills, recomputeWithSelfAssessments, analyzeResumeForSkill };
