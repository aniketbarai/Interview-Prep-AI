// Deterministic skill-gap mathematics. Every score in the Skill Gap Radar is
// computed here — the AI layer only supplies explanations and estimates.
// Proficiency scale: 0 Unknown · 1 Beginner · 2 Basic · 3 Intermediate
//                    4 Advanced · 5 Expert

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const PROFICIENCY_LABELS = [
  "Unknown",
  "Beginner",
  "Basic",
  "Intermediate",
  "Advanced",
  "Expert",
];

const proficiencyLabel = (level) =>
  PROFICIENCY_LABELS[clamp(Math.round(Number(level) || 0), 0, 5)];

// Skill Gap = Required Proficiency - Current Proficiency, clamped to [0, 5].
const computeGap = (requiredProficiency, currentProficiency) => {
  const required = clamp(Number(requiredProficiency) || 0, 0, 5);
  const current = clamp(Number(currentProficiency) || 0, 0, 5);
  return clamp(required - current, 0, 5);
};

// Importance 1-5: explicit required skills weigh more than preferred ones,
// and roles demanding higher proficiency weigh more.
const computeImportance = ({ kind = "required", requiredProficiency = 3 }) => {
  const base = kind === "required" ? 5 : 3;
  return clamp(base - (requiredProficiency <= 2 ? 1 : 0), 1, 5);
};

// Learning priority 0-100 — gap weighted by importance.
const computeLearningPriority = (gap, importance) =>
  clamp(Math.round(((Number(gap) || 0) * (Number(importance) || 0) / 25) * 100), 0, 100);

// Overall job readiness 0-100:
//   100 * Σ(importance × min(current, required)) / Σ(importance × required)
// Skills with required = 0 are ignored; if nothing is required, score is 100.
const computeReadiness = (skills) => {
  const items = (skills || []).filter(
    (s) => (Number(s.requiredProficiency) || 0) > 0
  );
  if (!items.length) return 100;

  let earned = 0;
  let possible = 0;
  for (const s of items) {
    const importance = clamp(Number(s.importance) || 3, 1, 5);
    const required = clamp(Number(s.requiredProficiency) || 0, 0, 5);
    const current = clamp(Number(s.currentProficiency) || 0, 0, 5);
    earned += importance * Math.min(current, required);
    possible += importance * required;
  }
  return clamp(Math.round((earned / possible) * 100), 0, 100);
};

// Estimate current proficiency from real evidence. A skill is NEVER assumed
// mastered just because it appears on a resume.
// Signals: selfLevel (user override), inResume, resumeBoosts (0-2 for
// seniority wording / multiple mentions / project context), interviewWins.
const estimateCurrentProficiency = ({
  selfLevel = null,
  inResume = false,
  resumeBoosts = 0,
  interviewEvidence = 0,
}) => {
  if (selfLevel !== null && selfLevel !== undefined) {
    return {
      level: clamp(Math.round(Number(selfLevel) || 0), 0, 5),
      confidence: 85,
      source: "selfAssessed",
      verified: true,
      note: "Self-assessed by the user.",
    };
  }
  if (interviewEvidence > 0) {
    return {
      level: clamp(2 + interviewEvidence, 0, 5),
      confidence: 70,
      source: "interviewHistory",
      verified: true,
      note: "Backed by previous interview performance.",
    };
  }
  if (inResume) {
    const level = clamp(2 + Math.round(Number(resumeBoosts) || 0), 2, 4);
    return {
      level,
      confidence: level >= 3 ? 55 : 40,
      source: "resume",
      verified: false,
      note: "Estimated from resume evidence (mention alone is not mastery).",
    };
  }
  return {
    level: 0,
    confidence: 15,
    source: "none",
    verified: false,
    note: "No evidence found — treated as unknown.",
  };
};

// Group skills by their JD-derived category and average the numbers.
const summarizeCategories = (skills) => {
  const byCategory = new Map();
  for (const s of skills || []) {
    const name = s.category || "Tools and Technologies";
    if (!byCategory.has(name)) byCategory.set(name, []);
    byCategory.get(name).push(s);
  }
  return [...byCategory.entries()].map(([name, items]) => {
    const avg = (key) =>
      Math.round((items.reduce((sum, s) => sum + (Number(s[key]) || 0), 0) / items.length) * 10) / 10;
    return {
      name,
      currentAvg: avg("currentProficiency"),
      requiredAvg: avg("requiredProficiency"),
      gapAvg: avg("gap"),
      skillCount: items.length,
    };
  });
};

// Skill priority matrix quadrants from importance (x) and gap (y).
const buildPriorityMatrix = (skills) => {
  return (skills || []).map((s) => {
    const highImportance = (Number(s.importance) || 0) >= 4;
    const highGap = (Number(s.gap) || 0) >= 2;
    let quadrant;
    if (highImportance && highGap) quadrant = "Focus Now";
    else if (highImportance && !highGap) quadrant = "Maintain";
    else if (!highImportance && highGap) quadrant = "Quick Wins Later";
    else quadrant = "Low Priority";
    return {
      skill: s.name,
      importance: s.importance,
      gap: s.gap,
      quadrant,
    };
  });
};

module.exports = {
  clamp,
  proficiencyLabel,
  computeGap,
  computeImportance,
  computeLearningPriority,
  computeReadiness,
  estimateCurrentProficiency,
  summarizeCategories,
  buildPriorityMatrix,
};
