// Deterministic preparation-plan builder (Step 5).
//
// Takes the *computed* outputs of steps 1–4 (skill comparison, company
// research, target date) and produces an explainable day-by-day plan.
// AI only polishes task descriptions afterwards — it never decides priorities.

const { clamp } = require("./skillMath");

const PHASE_DEFS = [
  {
    key: "foundation",
    label: "Foundation",
    detail: "Close the highest-impact knowledge gaps and rebuild weak fundamentals.",
    morning: "Learn",
    evening: "Practice",
  },
  {
    key: "build",
    label: "Build & apply",
    detail: "Apply everything through projects, system-design prompts and company-specific topics.",
    morning: "Build",
    evening: "Practice",
  },
  {
    key: "interview",
    label: "Interview simulation",
    detail: "Mock interviews, timed drills and answer polish for your weakest areas.",
    morning: "Mock",
    evening: "Review",
  },
  {
    // Added only when a target interview date is known, so the eve recap day
    // is grouped with the rest instead of becoming an orphan in the UI.
    key: "eve",
    label: "Interview eve",
    detail: "A short recap and logistics check the day before — no cramming.",
    morning: "Recap",
    evening: "Rest",
  },
];

const TYPE_LABEL = {
  learn: "Learn",
  practice: "Practice",
  project: "Build",
  mock: "Mock",
  review: "Review",
  research: "Research",
};

const estimateMinutes = (hoursPerDay, share) =>
  Math.max(20, Math.round(hoursPerDay * 60 * share));

/**
 * Build the plan.
 * @param {object} opts
 * @param {object} opts.comparison     - output of compareJdToResume()
 * @param {Object} opts.jobAnalysis    - decoded JD (for topic buckets)
 * @param {object} [opts.research]     - company research doc (may be null)
 * @param {number} opts.days           - 7 | 14 | 30
 * @param {number} opts.hoursPerDay    - 0.5 … 12
 * @param {string} [opts.targetInterviewDate] - ISO date
 * @param {string} [opts.startDate]    - ISO date (defaults to today)
 */
const buildPreparationPlan = ({
  comparison = {},
  jobAnalysis = {},
  research = null,
  days = 7,
  hoursPerDay = 2,
  targetInterviewDate = null,
  startDate = null,
}) => {
  const totalDays = clamp(Math.round(Number(days) || 7), 1, 30);
  const hours = clamp(Number(hoursPerDay) || 2, 0.5, 12);

  const start = startDate ? new Date(startDate) : new Date();
  start.setHours(0, 0, 0, 0);

  // If an interview date is set, the plan ends the day BEFORE the interview and
  // is compressed when there is less time than the requested duration.
  let effectiveDays = totalDays;
  let compressed = false;
  if (targetInterviewDate) {
    const target = new Date(targetInterviewDate);
    target.setHours(0, 0, 0, 0);
    const available = Math.floor((target - start) / (24 * 60 * 60 * 1000));
    if (Number.isFinite(available) && available > 0 && available < totalDays) {
      effectiveDays = available;
      compressed = true;
    }
  }

  // Ordered work queue: gaps by priority, then company/interview topics.
  const gaps = (comparison.gaps || []).length
    ? comparison.gaps
    : comparison.missing || [];
  const sortedGaps = [...gaps].sort(
    (a, b) =>
      b.gap * (b.isCore ? 2 : 1) - a.gap * (a.isCore ? 2 : 1) ||
      b.requiredProficiency - a.requiredProficiency
  );

  const solid = [
    ...(comparison.strengths || []),
    ...(comparison.matched || []).filter((s) => s.gap === 0),
  ];
  const uniqueSolid = [...new Map(solid.map((s) => [s.name, s])).values()];

  const researchTopics = [
    ...(research?.likelyTechnicalTopics || []),
    ...(jobAnalysis.inferredInterviewTopics || []),
  ].filter(Boolean);
  const rounds = (research?.potentialRounds || jobAnalysis.interviewRounds || []).map((r) => r.round);
  const hrQuestions = (research?.generatedQuestions?.hr || jobAnalysis.hrQuestions || []).slice(0, 12);
  const technicalQuestions = (research?.generatedQuestions?.technical || []).slice(0, 20);

  const phaseFor = (dayIndex) => {
    const ratio = dayIndex / Math.max(1, effectiveDays);
    if (ratio < 0.4) return PHASE_DEFS[0];
    if (ratio < 0.75) return PHASE_DEFS[1];
    return PHASE_DEFS[2];
  };

  const planDays = [];
  let gapCursor = 0;
  let topicCursor = 0;
  let solidCursor = 0;

  for (let d = 0; d < effectiveDays; d++) {
    const phase = phaseFor(d);
    const tasks = [];
    const addTask = (task) => {
      tasks.push({
        title: task.title,
        description: task.description,
        type: task.type,
        skill: task.skill || "",
        estimatedMinutes: task.estimatedMinutes,
        resourceHint: task.resourceHint || "",
      });
    };

    const isReviewDay = (d + 1) % 7 === 0;
    const isLastDay = d === effectiveDays - 1;

    if (isReviewDay && !isLastDay) {
      addTask({
        title: "Weekly consolidation review",
        description:
          "Revisit everything from this week: redo the exercises you struggled with, update your notes and list the open questions you still cannot answer.",
        type: "review",
        estimatedMinutes: estimateMinutes(hours, 0.5),
      });
    }

    // Morning: a skill gap (learn / build) or a mock in the final phase.
    if (phase.key === "interview" || isLastDay) {
      const focus = sortedGaps[gapCursor % Math.max(1, sortedGaps.length)] || uniqueSolid[0];
      addTask({
        title: focus ? `Mock interview drill — ${focus.name}` : "Full mock interview",
        description: focus
          ? `Answer ${Math.min(5, Math.max(3, Math.ceil(focus.gap) * 2))} interview questions on ${focus.name} out loud, under time pressure. Record yourself, then compare against a model answer and note one improvement.`
          : "Run a full 45-minute mock interview covering the JD topics, then review your answers for structure (situation → action → result).",
        type: "mock",
        skill: focus ? focus.name : "",
        estimatedMinutes: estimateMinutes(hours, 0.55),
      });
      if (sortedGaps.length) gapCursor++;
    } else if (sortedGaps.length && gapCursor < sortedGaps.length) {
      const gapSkill = sortedGaps[gapCursor];
      const shares = gapSkill.learningPriority ?? clamp(gapSkill.gap * (gapSkill.isCore ? 20 : 12), 0, 100);
      const isBig = (gapSkill.gap || 0) >= 2 || (gapSkill.isCore && (gapSkill.gap || 0) >= 1);
      addTask({
        title: `${isBig ? "Learn" : "Refresh"} ${gapSkill.name}`,
        description: `Close the ${gapSkill.gap}-level gap in ${gapSkill.name} (JD wants ${gapSkill.requiredProficiency}/5, resume evidences ${gapSkill.currentProficiency}/5). Cover the core concepts, then write a short note explaining it in your own words.${gapSkill.isCore ? " This is a core requirement — treat it as non-negotiable." : ""}`,
        type: "learn",
        skill: gapSkill.name,
        estimatedMinutes: estimateMinutes(hours, isBig ? 0.55 : 0.4),
        resourceHint: `Priority score ${shares}/100`,
      });
      gapCursor++;
      if (gapCursor >= sortedGaps.length) gapCursor = 0;
    } else {
      const solidSkill = uniqueSolid[solidCursor % Math.max(1, uniqueSolid.length)];
      addTask({
        title: solidSkill ? `Deepen ${solidSkill.name}` : "Revise core fundamentals",
        description: solidSkill
          ? `${solidSkill.name} is already at the required level — practise advanced interview questions so you can defend it confidently.`
          : "Revise data structures, complexity analysis and one system-design case relevant to the role.",
        type: "practice",
        skill: solidSkill ? solidSkill.name : "",
        estimatedMinutes: estimateMinutes(hours, 0.5),
      });
      solidCursor++;
    }

    // Midday: company / role research or technical topics.
    if (phase.key === "build" || phase.key === "interview" || research) {
      const topic = researchTopics[topicCursor % Math.max(1, researchTopics.length)];
      if (topic) {
        addTask({
          title: `Company/role topic: ${topic}`,
          description: research
            ? `Prepare 3 talking points on ${topic} and connect them to ${research.companyName || "the company"}'s products. This topic came from the company research and the JD's implied interview topics.`
            : `Prepare 3 talking points on ${topic} — it is implied by the job description.`,
          type: "research",
          estimatedMinutes: estimateMinutes(hours, 0.25),
          resourceHint: research ? "Company research" : "JD topics",
        });
        topicCursor++;
      }
    }

    // Evening: practice / review of the day's work.
    if (phase.key === "interview") {
      addTask({
        title: "Answer polish & STAR stories",
        description:
          "Turn 3 project bullets from your resume into STAR answers (Situation, Task, Action, Result). Rehearse the numbers out loud — quantified results are what interviewers remember.",
        type: "review",
        estimatedMinutes: estimateMinutes(hours, 0.3),
      });
    } else {
      addTask({
        title: phase.key === "foundation" ? "Practice problems & self-check" : "Applied exercise",
        description:
          phase.key === "foundation"
            ? "Solve 3–5 practice problems on today's topic and explain each solution out loud. If you cannot explain it simply, revisit the material."
            : "Build a small feature or design a mini-system that uses today's topic, then write a 5-line summary of trade-offs.",
        type: "practice",
        estimatedMinutes: estimateMinutes(hours, 0.3),
      });
    }

    planDays.push({
      day: d + 1,
      date: new Date(start.getTime() + d * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      phase: phase.key,
      phaseLabel: phase.label,
      focus: tasks[0]?.skill || (phase.key === "interview" ? "Interview simulation" : phase.label),
      tasks,
      totalMinutes: tasks.reduce((s, t) => s + t.estimatedMinutes, 0),
      completed: false,
      progress: 0,
    });
  }

  // Interview-eve recap when a target date is known.
  if (targetInterviewDate) {
    const target = new Date(targetInterviewDate);
    const eveDate = new Date(target.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    planDays.push({
      day: effectiveDays + 1,
      date: eveDate,
      phase: "eve",
      phaseLabel: "Interview eve",
      focus: "Light recap — no cramming",
      tasks: [
        {
          title: "Light recap and logistics",
          description:
            "Skim your notes for 45 minutes only. Confirm the interview time, platform, contact person and your questions to ask. Prepare your setup (camera, mic, quiet room) and sleep early.",
          type: "review",
          skill: "",
          estimatedMinutes: Math.min(45, Math.round(hours * 60)),
          resourceHint: "",
        },
      ],
      totalMinutes: Math.min(45, Math.round(hours * 60)),
      completed: false,
      progress: 0,
    });
  }

  const totalMinutes = planDays.reduce((s, d) => s + d.totalMinutes, 0);
  const phases = PHASE_DEFS.map((p) => ({
    key: p.key,
    label: p.label,
    detail: p.detail,
    days: planDays.filter((d) => d.phase === p.key).map((d) => d.day),
  })).filter((p) => p.days.length);

  return {
    days: effectiveDays,
    requestedDays: totalDays,
    hoursPerDay: hours,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    startDate: start.toISOString().slice(0, 10),
    targetInterviewDate: targetInterviewDate || null,
    compressed,
    compressionNote: compressed
      ? `Only ${effectiveDays} day(s) remain before your interview, so the ${totalDays}-day plan was compressed.`
      : "",
    phases,
    plan: planDays,
    coverage: {
      gapsPlanned: [...new Set(planDays.flatMap((d) => d.tasks.map((t) => t.skill)).filter(Boolean))],
      roundsToExpect: rounds.slice(0, 6),
      hrQuestionsCount: hrQuestions.length,
      technicalQuestionsCount: technicalQuestions.length,
    },
    typeLabels: TYPE_LABEL,
  };
};

// Deterministic fallback question bank (used when AI enrichment is unavailable).
const buildFallbackQuestions = ({ comparison, jobAnalysis = {}, research = null }) => {
  const core = (comparison.mustLearn || []).map((s) => s.name);
  const strengths = (comparison.strengths || []).slice(0, 5).map((s) => s.name);
  const rounds = (research?.potentialRounds || jobAnalysis.interviewRounds || []).map((r) => r.round);

  return {
    technical: [
      ...core.slice(0, 6).map((s) => `Explain ${s} and describe a trade-off you would consider when using it in production.`),
      "Walk me through the architecture of a system you built end-to-end. What would you change today?",
      "How do you debug a production issue with incomplete information?",
      ...(jobAnalysis.inferredInterviewTopics || []).slice(0, 4).map((t) => `How would you approach ${t} in a real project?`),
    ].slice(0, 15),
    hr: [
      "Tell me about yourself and why this role.",
      "Describe a project you are most proud of and your specific contribution.",
      "Tell me about a disagreement with a teammate and how you resolved it.",
      "Where do you see yourself in three years?",
      "Why are you leaving your current role?",
      ...(jobAnalysis.hrQuestions || []).slice(0, 5),
    ].slice(0, 12),
    company: [
      ...(research?.overview?.products || []).slice(0, 3).map((p) => `How does ${p} fit into the company's business, and where would you add value?`),
      "What do you know about our mission and values?",
      "Which of our products do you use, and what would you improve?",
    ],
    basedOnResume: strengths.map((s) => `Your resume mentions ${s} — tell me about the hardest problem you solved with it.`),
    systemDesign: [
      "Design a URL shortener that handles 10k requests per second.",
      "How would you design a notification service for millions of users?",
      "Design the backend for a job board with search and recommendations.",
    ],
    toAskInterviewer: [
      "What does success look like in this role in the first 90 days?",
      "How does the team handle on-call and production incidents?",
      "What is the biggest technical challenge the team is facing right now?",
      "How are engineering decisions made and reviewed?",
      ...(rounds.length ? [`What does the ${rounds[0]} round focus on?`] : []),
    ],
    behaviourNotes: [
      "Structure answers with STAR: Situation, Task, Action, Result.",
      "Quantify results wherever possible (%, time, users, cost).",
      "Keep answers to 90–120 seconds unless asked to go deeper.",
    ],
  };
};

module.exports = { buildPreparationPlan, buildFallbackQuestions, TYPE_LABEL, PHASE_DEFS };
