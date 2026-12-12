// AI enrichment for the guided Career Intelligence flow (steps 1–5).
//
// Hard rules enforced here:
//   1. ALL deterministic numbers (readiness, gaps, matches, tenure, ATS) are
//      produced by utils/* and passed in — the model may never change them.
//   2. Every call has a deterministic fallback. If the model is unavailable or
//      returns a bad shape, the step still completes with honest, rule-based
//      content instead of failing the user's whole flow.
//   3. Validation/coercion happens before anything reaches the database.

const {
  PROMPT_VERSION,
  flowSkillAnalysisSystem,
  flowSkillAnalysisUser,
  flowGapEnrichSystem,
  flowGapEnrichUser,
  flowCompanyEnrichSystem,
  flowCompanyEnrichUser,
  flowQaBankSystem,
  flowQaBankUser,
  flowPrepEnrichSystem,
  flowPrepEnrichUser,
} = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");
const { asNumber, asStringArray, truncateText } = require("../../utils/safeJson");

const EMPTY_USAGE = { promptTokens: 0, completionTokens: 0 };

const str = (v, max = 800) => String(v || "").trim().slice(0, max);

// ---------------------------------------------------------------------------
// Step 1 — Current Skill Analyzer (resume)
// ---------------------------------------------------------------------------
const fallbackSkillAnalysis = (parsed) => {
  const top = (parsed.skills || []).slice(0, 6);
  const weak = (parsed.ats?.checks || []).filter((c) => c.status !== "pass").map((c) => c.detail);

  return {
    summary: parsed.empty
      ? "We could not read enough text from this resume to analyse it."
      : `${parsed.name || "This candidate"}${parsed.headline ? ` — ${parsed.headline}` : ""} with about ${parsed.years} year(s) of experience (${parsed.seniority}). The resume evidences ${parsed.skills.length} recognised skills across ${parsed.categories.length} categories, with an ATS hygiene score of ${parsed.ats.score}/100.`,
    standoutSkills: top.map((s) => s.name),
    improvementAreas: weak.slice(0, 5),
    careerTrajectory: parsed.experience?.length
      ? `Current trajectory: ${parsed.experience[0]?.role || "—"} → next step should add ownership of larger systems and measurable outcomes.`
      : "No work history detected — projects and internships should carry the profile.",
    suggestedRoles: (parsed.categories || [])
      .slice(0, 1)
      .map((c) => `${c.name} Specialist`)
      .concat(parsed.headline ? [parsed.headline] : []),
    skillDepth: (parsed.skills || []).slice(0, 10).map((s) => ({
      name: s.name,
      level: s.inExperience && s.inProjects ? "strong" : s.inExperience ? "working" : "exposure",
      reason: s.evidence,
    })),
    missingSignals: (parsed.ats?.checks || [])
      .filter((c) => c.status === "fail")
      .map((c) => c.label),
    aiEnriched: false,
  };
};

const validateSkillAnalysis = (data, parsed) => {
  if (!data || typeof data !== "object") throw new Error("Skill analysis returned no object");
  const fallback = fallbackSkillAnalysis(parsed);
  const levels = ["exposure", "working", "strong", "expert"];

  return {
    summary: str(data.summary, 1200) || fallback.summary,
    standoutSkills: asStringArray(data.standoutSkills, { max: 8, maxLen: 80 }).length
      ? asStringArray(data.standoutSkills, { max: 8, maxLen: 80 })
      : fallback.standoutSkills,
    improvementAreas: asStringArray(data.improvementAreas, { max: 8, maxLen: 300 }),
    careerTrajectory: str(data.careerTrajectory, 800) || fallback.careerTrajectory,
    suggestedRoles: asStringArray(data.suggestedRoles, { max: 6, maxLen: 80 }),
    skillDepth: (Array.isArray(data.skillDepth) ? data.skillDepth : [])
      .filter((s) => s && s.name)
      .map((s) => ({
        name: str(s.name, 80),
        level: levels.includes(s.level) ? s.level : "working",
        reason: str(s.reason, 300),
      }))
      .slice(0, 20),
    missingSignals: asStringArray(data.missingSignals, { max: 8, maxLen: 200 }),
    aiEnriched: true,
  };
};

const analyzeResumeProfile = async ({ parsed, resumeText }) => {
  try {
    const { data, usage } = await completeJson({
      system: flowSkillAnalysisSystem(),
      user: `${flowSkillAnalysisUser({ parsed })}${truncateText(resumeText, 18000)}`,
      maxTokens: 1800,
      retries: 1,
      validate: (d) => validateSkillAnalysis(d, parsed),
    });
    return { analysis: data, usage, promptVersion: PROMPT_VERSION.FLOW_SKILL_ANALYSIS };
  } catch (error) {
    console.warn("[flow] step-1 AI skipped:", error?.message || error);
    return {
      analysis: fallbackSkillAnalysis(parsed),
      usage: EMPTY_USAGE,
      promptVersion: PROMPT_VERSION.FLOW_SKILL_ANALYSIS,
      aiUnavailable: true,
      aiError: error?.message || "AI unavailable",
    };
  }
};

// ---------------------------------------------------------------------------
// Step 3 — Skill Gap enrichment (never changes numbers)
// ---------------------------------------------------------------------------
const fallbackGapEnrichment = (comparison, parsed) => {
  const buildFor = (skill) => {
    const topics = [
      `${skill.name} fundamentals`,
      `Core patterns and trade-offs in ${skill.name}`,
      `${skill.name} in production systems`,
      `Common mistakes and debugging ${skill.name}`,
    ];
    return {
      whyItMatters: skill.isCore
        ? `${skill.name} is an explicit requirement of this role at ${skill.requiredProficiency}/5 proficiency.`
        : `${skill.name} is listed as a preferred skill and strengthens your application.`,
      whatYouLack: skill.matched
        ? `Resume evidence suggests ${skill.currentProficiency}/5 against a requirement of ${skill.requiredProficiency}/5 — a gap of ${skill.gap}.`
        : `No evidence of ${skill.name} in the resume; the role expects ${skill.requiredProficiency}/5.`,
      topics,
      exercises: [
        `Write a small program or configuration that uses ${skill.name} and explain each decision.`,
        `Reproduce one common ${skill.name} failure mode and fix it.`,
        `Summarise ${skill.name} in 5 bullet points you could say out loud in an interview.`,
      ],
      miniProject: `Build a small end-to-end feature that uses ${skill.name}, with a README explaining the trade-offs you chose.`,
      interviewQuestions: [
        `Explain ${skill.name} and where it breaks down.`,
        `How would you debug a production issue involving ${skill.name}?`,
        `Compare ${skill.name} with one realistic alternative.`,
        `Describe a design decision you would make with ${skill.name} and why.`,
      ],
      estimatedHours: Math.max(3, Math.round(skill.gap * 6)),
      milestones: [
        `Day 1: explain ${skill.name} without notes`,
        `Midpoint: complete the exercises`,
        `End: ship the mini-project and rehearse the questions`,
      ],
    };
  };

  return {
    summary: `You currently evidence ${comparison.coverage.matched} of ${comparison.coverage.total} required skills (${comparison.coverage.matchRate}% coverage, readiness ${comparison.readiness.value}%). Focus first on ${(comparison.mustLearn || []).slice(0, 3).map((s) => s.name).join(", ") || "the top gaps"}.`,
    skills: (comparison.gaps || []).map((skill) => ({ name: skill.name, ...buildFor(skill) })),
    aiEnriched: false,
  };
};

const validateGapEnrichment = (data, comparison) => {
  if (!data || typeof data !== "object") throw new Error("Gap enrichment returned no object");
  const fallback = fallbackGapEnrichment(comparison);
  const byName = new Map(
    (Array.isArray(data.skills) ? data.skills : [])
      .filter((s) => s && s.name)
      .map((s) => [String(s.name).toLowerCase(), s])
  );

  return {
    summary: str(data.summary, 1200) || fallback.summary,
    skills: (fallback.skills || []).map((base) => {
      const ai = byName.get(base.name.toLowerCase());
      if (!ai) return base;
      return {
        name: base.name,
        whyItMatters: str(ai.whyItMatters, 600) || base.whyItMatters,
        whatYouLack: str(ai.whatYouLack, 600) || base.whatYouLack,
        topics: asStringArray(ai.topics, { max: 8, maxLen: 160 }).length
          ? asStringArray(ai.topics, { max: 8, maxLen: 160 })
          : base.topics,
        exercises: asStringArray(ai.exercises, { max: 6, maxLen: 200 }).length
          ? asStringArray(ai.exercises, { max: 6, maxLen: 200 })
          : base.exercises,
        miniProject: str(ai.miniProject, 500) || base.miniProject,
        interviewQuestions: asStringArray(ai.interviewQuestions, { max: 8, maxLen: 220 }).length
          ? asStringArray(ai.interviewQuestions, { max: 8, maxLen: 220 })
          : base.interviewQuestions,
        estimatedHours: asNumber(ai.estimatedHours, 1, 200, base.estimatedHours),
        milestones: asStringArray(ai.milestones, { max: 5, maxLen: 200 }).length
          ? asStringArray(ai.milestones, { max: 5, maxLen: 200 })
          : base.milestones,
      };
    }),
    aiEnriched: true,
  };
};

const enrichGapAnalysis = async ({ comparison, jobTitle, companyName, days, hoursPerDay, parsed }) => {
  try {
    const { data, usage } = await completeJson({
      system: flowGapEnrichSystem(),
      user: flowGapEnrichUser({
        jobTitle,
        companyName,
        days,
        hoursPerDay,
        gapSkills: (comparison.gaps || []).slice(0, 12).map((s) => ({
          name: s.name,
          isCore: s.isCore,
          requiredProficiency: s.requiredProficiency,
          currentProficiency: s.currentProficiency,
          gap: s.gap,
          note: s.evidence?.note || "",
        })),
      }),
      maxTokens: 3200,
      retries: 1,
      validate: (d) => validateGapEnrichment(d, comparison),
    });
    return { enrichment: data, usage, promptVersion: PROMPT_VERSION.FLOW_GAP_ENRICH };
  } catch (error) {
    console.warn("[flow] step-3 AI skipped:", error?.message || error);
    return {
      enrichment: fallbackGapEnrichment(comparison, parsed),
      usage: EMPTY_USAGE,
      promptVersion: PROMPT_VERSION.FLOW_GAP_ENRICH,
      aiUnavailable: true,
    };
  }
};

// ---------------------------------------------------------------------------
// Step 4 — Company enrichment (source-grounded)
// ---------------------------------------------------------------------------
const fallbackCompanyEnrichment = ({ companyName, jobTitle, jobAnalysis }) => ({
  overview: `${companyName} — no reliable public sources could be retrieved, so the overview below is deliberately limited. Prepare from the job description and verify details on the company's official careers page.`,
  mission: "",
  products: [],
  values: [],
  cultureSignals: [],
  techStack: (jobAnalysis.requiredSkills || [])
    .filter((s) => ["Backend Development", "Frontend Development", "Cloud and DevOps", "Databases", "Programming Languages"].includes(s.category))
    .slice(0, 10)
    .map((s) => ({
      name: s.name,
      evidence: `Required by the ${jobTitle || "target"} job description — not confirmed as company-wide.`,
      verified: false,
    })),
  recentSignals: [],
  interviewProcess: (jobAnalysis.interviewRounds || []).map((r) => ({
    round: r.round,
    likelihood: r.likelihood === "reported" ? "reported" : "possible",
    rationale: r.rationale || "Inferred from the job description's scope and seniority.",
  })),
  likelyTopics: [
    ...(jobAnalysis.inferredInterviewTopics || []),
    ...(jobAnalysis.requiredSkills || []).slice(0, 6).map((s) => s.name),
  ].slice(0, 12),
  whyThisCompany: `Connect your ${(jobAnalysis.requiredSkills || []).slice(0, 3).map((s) => s.name).join(", ") || "relevant"} experience to the role's responsibilities in the posting.`,
  questionsToAsk: [
    "What does success look like in this role in the first 90 days?",
    "How does the team balance new features with reliability work?",
    "What is the biggest technical challenge the team faces right now?",
  ],
  researchStatus: "aiOnly",
  aiEnriched: false,
});

const validateCompanyEnrichment = (data, ctx) => {
  if (!data || typeof data !== "object") throw new Error("Company enrichment returned no object");
  const fallback = fallbackCompanyEnrichment(ctx);
  const sourceCount = (ctx.sources || []).length;
  const signals = ["verified", "candidateReported", "aiPredicted"];

  return {
    overview: str(data.overview, 1600) || fallback.overview,
    mission: str(data.mission, 600),
    products: asStringArray(data.products, { max: 12, maxLen: 120 }),
    values: asStringArray(data.values, { max: 10, maxLen: 120 }),
    cultureSignals: asStringArray(data.cultureSignals, { max: 10, maxLen: 300 }),
    // The model only sees the JD context, so its stack suggestions are
    // JD-derived. Keep them, but never allow "verified" without a fetched page,
    // and fall back to the deterministic JD stack when the model returns none.
    techStack: (() => {
      const fromModel = (Array.isArray(data.techStack) ? data.techStack : [])
        .filter((t) => t && t.name)
        .map((t) => ({
          name: str(t.name, 80),
          evidence: str(t.evidence, 400),
          verified: !!t.verified && sourceCount > 0,
        }))
        .slice(0, 20);
      // Merge: model suggestions first, then JD-derived technologies it missed —
      // deduplicated by name so the list stays trustworthy and complete.
      const seen = new Set(fromModel.map((t) => t.name.toLowerCase()));
      const merged = [...fromModel];
      for (const item of fallback.techStack) {
        if (!seen.has(item.name.toLowerCase())) {
          merged.push(item);
          seen.add(item.name.toLowerCase());
        }
      }
      return merged.slice(0, 20);
    })(),
    recentSignals: (Array.isArray(data.recentSignals) ? data.recentSignals : [])
      .filter((s) => s && s.claim)
      .map((s) => {
        const sourceIndex = asNumber(s.sourceIndex, -1, 1000, -1);
        // Provenance enforcement: "verified" requires a real fetched source.
        const sourceType =
          s.sourceType === "verified" && (sourceIndex < 0 || sourceIndex >= sourceCount)
            ? "aiPredicted"
            : signals.includes(s.sourceType)
              ? s.sourceType
              : "aiPredicted";
        return { claim: str(s.claim, 600), sourceType, sourceIndex: sourceType === "verified" ? sourceIndex : -1 };
      })
      .slice(0, 30),
    interviewProcess: (Array.isArray(data.interviewProcess) ? data.interviewProcess : [])
      .filter((r) => r && r.round)
      .map((r) => ({
        round: str(r.round, 120),
        likelihood: r.likelihood === "reported" ? "reported" : "possible",
        rationale: str(r.rationale, 500),
      }))
      .slice(0, 10),
    likelyTopics: asStringArray(data.likelyTopics, { max: 16, maxLen: 120 }),
    whyThisCompany: str(data.whyThisCompany, 900),
    questionsToAsk: asStringArray(data.questionsToAsk, { max: 8, maxLen: 300 }),
    researchStatus: sourceCount >= 2 ? "full" : sourceCount === 1 ? "partial" : "aiOnly",
    aiEnriched: true,
  };
};

const enrichCompany = async ({ companyName, website, jobTitle, location, jobAnalysis, sources }) => {
  const ctx = { companyName, jobTitle, jobAnalysis, sources };
  try {
    const { data, usage } = await completeJson({
      system: flowCompanyEnrichSystem(),
      user: flowCompanyEnrichUser({
        companyName,
        website,
        jobTitle,
        location,
        jobSummary: [
          `Role: ${jobTitle || "—"}`,
          (jobAnalysis.requiredSkills || []).length &&
            `Required: ${(jobAnalysis.requiredSkills || []).map((s) => s.name).join(", ")}`,
          (jobAnalysis.responsibilities || []).length &&
            `Responsibilities: ${(jobAnalysis.responsibilities || []).slice(0, 6).join("; ")}`,
        ]
          .filter(Boolean)
          .join("\n"),
        sources,
        researchDate: new Date().toISOString().slice(0, 10),
      }),
      maxTokens: 2800,
      retries: 1,
      validate: (d) => validateCompanyEnrichment(d, ctx),
    });
    return { enrichment: data, usage, promptVersion: PROMPT_VERSION.FLOW_COMPANY_ENRICH };
  } catch (error) {
    console.warn("[flow] step-4 AI skipped:", error?.message || error);
    return {
      enrichment: fallbackCompanyEnrichment(ctx),
      usage: EMPTY_USAGE,
      promptVersion: PROMPT_VERSION.FLOW_COMPANY_ENRICH,
      aiUnavailable: true,
    };
  }
};

// ---------------------------------------------------------------------------
// Step 5a — Question bank
// ---------------------------------------------------------------------------
const validateQuestionBank = (data) => {
  if (!data || typeof data !== "object") throw new Error("Question bank returned no object");
  const list = (v, max) => asStringArray(v, { max, maxLen: 300 });
  return {
    technical: list(data.technical, 18),
    hr: list(data.hr, 14),
    company: list(data.company, 10),
    basedOnResume: list(data.basedOnResume, 12),
    systemDesign: list(data.systemDesign, 8),
    toAskInterviewer: list(data.toAskInterviewer, 8),
    behaviourNotes: list(data.behaviourNotes, 6),
    answerFrameworks: (Array.isArray(data.answerFrameworks) ? data.answerFrameworks : [])
      .filter((a) => a && a.question)
      .map((a) => ({ question: str(a.question, 300), framework: str(a.framework, 800) }))
      .slice(0, 6),
    aiEnriched: true,
  };
};

const buildQuestionBank = async ({ jobTitle, companyName, comparison, jobAnalysis, research }) => {
  try {
    const { data, usage } = await completeJson({
      system: flowQaBankSystem(),
      user: flowQaBankUser({
        jobTitle,
        companyName,
        mustLearn: (comparison.mustLearn || []).map((s) => s.name),
        strengths: (comparison.strengths || []).slice(0, 8).map((s) => s.name),
        resumeSkills: (comparison.matched || []).slice(0, 15).map((s) => s.name),
        topics: research?.likelyTopics || jobAnalysis.inferredInterviewTopics || [],
        rounds: (research?.interviewProcess || jobAnalysis.interviewRounds || []).map((r) => r.round),
      }),
      maxTokens: 3000,
      retries: 1,
      validate: validateQuestionBank,
    });
    return { questionBank: data, usage, promptVersion: PROMPT_VERSION.FLOW_QA_BANK };
  } catch (error) {
    console.warn("[flow] question bank AI skipped:", error?.message || error);
    return { questionBank: null, usage: EMPTY_USAGE, promptVersion: PROMPT_VERSION.FLOW_QA_BANK, aiUnavailable: true };
  }
};

// ---------------------------------------------------------------------------
// Step 5b — Plan description enrichment (structure is immutable)
// ---------------------------------------------------------------------------
const normalizeTitle = (t) =>
  String(t || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const enrichPreparationPlan = async ({ plan, jobTitle, companyName, targetInterviewDate, hoursPerDay }) => {
  try {
    const { data, usage } = await completeJson({
      system: flowPrepEnrichSystem(),
      user: flowPrepEnrichUser({
        jobTitle,
        companyName,
        targetInterviewDate: targetInterviewDate ? String(targetInterviewDate).slice(0, 10) : "",
        hoursPerDay,
        plan,
      }),
      maxTokens: 3200,
      retries: 1,
      validate: (d) => {
        if (!d || !Array.isArray(d.days)) throw new Error("days missing");
        return d;
      },
    });

    const byDay = new Map(
      data.days.filter((d) => d && Number.isFinite(Number(d.day))).map((d) => [Number(d.day), d])
    );
    let changed = 0;
    for (const day of plan) {
      const enriched = byDay.get(day.day);
      if (!enriched || !Array.isArray(enriched.tasks)) continue;
      // Match by title, never by array position: the model occasionally drops,
      // merges or reorders tasks, and a positional merge silently attaches the
      // wrong description (e.g. a Kubernetes exercise under "Learn GraphQL").
      const byTitle = new Map();
      for (const incoming of enriched.tasks) {
        if (!incoming || typeof incoming.title !== "string") continue;
        const key = normalizeTitle(incoming.title);
        if (key && !byTitle.has(key)) byTitle.set(key, incoming);
      }
      // Only fall back to position for the same day when every title matched.
      const positionalOk = enriched.tasks.length === day.tasks.length;
      day.tasks.forEach((task, i) => {
        const incoming =
          byTitle.get(normalizeTitle(task.title)) || (positionalOk ? enriched.tasks[i] : null);
        if (!incoming || typeof incoming.description !== "string") return;
        // Guard against a description that belongs to a different title.
        if (incoming.title && normalizeTitle(incoming.title) !== normalizeTitle(task.title)) return;
        if (incoming.description.trim().length > 40) {
          task.description = incoming.description.slice(0, 1200);
          changed++;
        }
      });
    }

    return {
      checklist: asStringArray(data.checklist, { max: 14, maxLen: 240 }),
      usage,
      promptVersion: PROMPT_VERSION.FLOW_PREP_ENRICH,
      aiEnriched: changed > 0,
    };
  } catch (error) {
    console.warn("[flow] plan enrichment skipped:", error?.message || error);
    return { checklist: [], usage: EMPTY_USAGE, promptVersion: PROMPT_VERSION.FLOW_PREP_ENRICH, aiEnriched: false, aiUnavailable: true };
  }
};

module.exports = {
  analyzeResumeProfile,
  fallbackSkillAnalysis,
  enrichGapAnalysis,
  fallbackGapEnrichment,
  enrichCompany,
  fallbackCompanyEnrichment,
  buildQuestionBank,
  enrichPreparationPlan,
  validateSkillAnalysis,
  validateGapEnrichment,
  validateCompanyEnrichment,
  validateQuestionBank,
};
