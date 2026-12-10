// Module 2b service — Personalised Preparation Roadmap.
// The schedule itself is deterministic (built from gaps, importance and the
// user's time budget). AI only enriches task descriptions; if it fails the
// plan is still complete and usable.

const { PROMPT_VERSION, roadmapEnrichSystem, roadmapEnrichUser } = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");

const TASK_TYPES = ["learn", "practice", "project", "mock", "review"];

/**
 * Build the deterministic day-by-day plan.
 * @param {object} opts
 * @param {object} opts.assessment - SkillAssessment doc (skills with gaps/priority)
 * @param {number} opts.duration - 7 | 14 | 30
 * @param {number} opts.hoursPerDay
 * @param {Date|null} opts.targetInterviewDate
 */
const buildPlanSkeleton = ({ assessment, duration = 7, hoursPerDay = 2, targetInterviewDate = null }) => {
  const days = Math.min(30, Math.max(7, Number(duration) || 7));
  const hours = Math.min(12, Math.max(0.5, Number(hoursPerDay) || 2));
  const budgetPerDay = Math.round(hours * 60);

  // Gaps sorted by learning priority drive the schedule order.
  const gapped = (assessment.skills || [])
    .filter((s) => s.gap > 0)
    .sort((a, b) => b.learningPriority - a.learningPriority);
  const solid = (assessment.skills || []).filter((s) => s.gap === 0 && s.currentProficiency > 0);

  const start = new Date();
  const plan = [];
  let gapIdx = 0;

  for (let d = 1; d <= days; d++) {
    const date = new Date(start.getTime() + (d - 1) * 24 * 60 * 60 * 1000);
    const tasks = [];
    let used = 0;

    // Final third of the plan shifts toward mock interviews and review.
    const isFinalStretch = d > days * 0.66;
    // Every 7th day is a consolidation day.
    const isReviewDay = d % 7 === 0;

    const addTask = (task) => {
      const remaining = budgetPerDay - used;
      if (remaining < 15) return;
      const minutes = Math.min(task.estimatedMinutes, remaining);
      used += minutes;
      tasks.push({ ...task, estimatedMinutes: minutes, completed: false, completedAt: null, notes: "", userEdited: false });
    };

    if (isReviewDay && plan.length) {
      addTask({
        title: "Weekly consolidation review",
        description: "Revisit this week's weakest topics, redo missed exercises and update your notes.",
        skill: "",
        type: "review",
        estimatedMinutes: Math.round(budgetPerDay * 0.5),
      });
    }

    while (used < budgetPerDay - 15 && (gapIdx < gapped.length || isFinalStretch)) {
      if (isFinalStretch && tasks.length % 2 === 0) {
        // Mock practice late in the plan, weighted to the biggest gaps.
        const target = gapped[gapIdx % Math.max(1, gapped.length)] || solid[0];
        addTask({
          title: `Mock interview drill${target ? `: ${target.name}` : ""}`,
          description: "Answer out loud under time pressure, then compare with a model answer.",
          skill: target ? target.name : "",
          type: "mock",
          estimatedMinutes: Math.round(budgetPerDay * 0.45),
        });
        if (gapIdx < gapped.length) gapIdx++;
        continue;
      }
      if (gapIdx >= gapped.length) break;

      const skill = gapped[gapIdx];
      // Each gap gets learn → practice cycles proportional to its priority.
      const cycles = skill.learningPriority >= 60 ? 3 : skill.learningPriority >= 30 ? 2 : 1;
      const type = TASK_TYPES[Math.min(tasks.length % 2, 1)] === "practice" ? "practice" : "learn";
      addTask({
        title: `${type === "learn" ? "Learn" : "Practice"} ${skill.name}`,
        description: skill.recommendation?.whatYouLack || `Close the ${skill.gap}-level gap in ${skill.name}.`,
        skill: skill.name,
        type,
        estimatedMinutes: Math.round(budgetPerDay / Math.max(1, Math.min(cycles + 1, 3))),
      });
      if (tasks.filter((t) => t.skill === skill.name).length >= cycles) gapIdx++;
    }

    // Mini-project slot mid-plan for the top gap.
    if (d === Math.ceil(days / 2) && gapped.length && budgetPerDay >= 90) {
      const top = gapped[0];
      addTask({
        title: `Mini-project: ${top.name}`,
        description: top.recommendation?.miniProject || `Build a small project that exercises ${top.name}.`,
        skill: top.name,
        type: "project",
        estimatedMinutes: Math.round(budgetPerDay * 0.6),
      });
    }

    if (!tasks.length) {
      addTask({
        title: "Light review and notes",
        description: "Recap what you learned so far and list open questions for tomorrow.",
        skill: "",
        type: "review",
        estimatedMinutes: Math.min(45, budgetPerDay),
      });
    }

    plan.push({
      day: d,
      date: date.toISOString().slice(0, 10),
      focus: isReviewDay
        ? "Consolidation"
        : isFinalStretch
          ? "Interview simulation"
          : gapped[gapIdx]?.name || "Mixed practice",
      tasks,
      progress: 0,
    });
  }

  return {
    duration: days,
    hoursPerDay: hours,
    targetInterviewDate,
    days: plan,
    completionPercentage: 0,
    promptVersion: PROMPT_VERSION.ROADMAP_ENRICH,
  };
};

/** AI enrichment of task descriptions — failure keeps the skeleton intact. */
const enrichPlan = async ({ plan, jobTitle, companyName }) => {
  try {
    const { data } = await completeJson({
      system: roadmapEnrichSystem(),
      user: roadmapEnrichUser({
        jobTitle,
        companyName,
        plan: {
          days: plan.days.map((d) => ({
            day: d.day,
            focus: d.focus,
            tasks: d.tasks.map((t) => ({ title: t.title, description: t.description })),
          })),
        },
      }),
      maxTokens: 3000,
      retries: 1,
      validate: (d) => {
        if (!d || !Array.isArray(d.days)) throw new Error("days missing");
        return d;
      },
    });

    const byDay = new Map(data.days.map((d) => [Number(d.day), d]));
    for (const day of plan.days) {
      const enriched = byDay.get(day.day);
      if (!enriched || !Array.isArray(enriched.tasks)) continue;
      day.tasks.forEach((task, i) => {
        const t = enriched.tasks[i];
        if (t && typeof t.description === "string" && t.description.trim() && !task.userEdited) {
          task.description = t.description.slice(0, 1200);
        }
      });
    }
    plan.promptVersion = PROMPT_VERSION.ROADMAP_ENRICH;
  } catch (error) {
    console.error("[roadmap] AI enrichment skipped:", error?.message || error);
  }
  return plan;
};

const recomputeProgress = (roadmap) => {
  let total = 0;
  let done = 0;
  for (const day of roadmap.days) {
    const dayTotal = day.tasks.length;
    const dayDone = day.tasks.filter((t) => t.completed).length;
    total += dayTotal;
    done += dayDone;
    day.progress = dayTotal ? Math.round((dayDone / dayTotal) * 100) : 0;
  }
  roadmap.completionPercentage = total ? Math.round((done / total) * 100) : 0;
  return roadmap;
};

module.exports = { buildPlanSkeleton, enrichPlan, recomputeProgress };
