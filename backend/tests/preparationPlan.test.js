// Unit tests — deterministic preparation plan (Step 5).
// Run: node --test tests/   (from backend/)

const test = require("node:test");
const assert = require("node:assert/strict");

const { buildPreparationPlan, buildFallbackQuestions } = require("../utils/preparationPlan");

const comparison = {
  skills: [
    { name: "Kubernetes", category: "Cloud and DevOps", isCore: true, requiredProficiency: 4, currentProficiency: 0, gap: 4, matched: false, learningPriority: 100 },
    { name: "GraphQL", category: "Backend Development", isCore: true, requiredProficiency: 3, currentProficiency: 1, gap: 2, matched: true, learningPriority: 50 },
    { name: "Redis", category: "Databases", isCore: false, requiredProficiency: 3, currentProficiency: 1, gap: 2, matched: true, learningPriority: 20 },
    { name: "React", category: "Frontend Development", isCore: true, requiredProficiency: 3, currentProficiency: 3, gap: 0, matched: true, learningPriority: 0 },
  ],
  gaps: [],
  missing: [],
  mustLearn: [],
  strengths: [],
};
comparison.gaps = comparison.skills.filter((s) => s.gap > 0);
comparison.missing = comparison.skills.filter((s) => !s.matched);
comparison.strengths = comparison.skills.filter((s) => s.matched && s.gap === 0);
comparison.mustLearn = comparison.skills.filter((s) => s.isCore && s.gap > 0);
comparison.quickWins = comparison.skills.filter((s) => !s.isCore && s.gap > 0);

const jobAnalysis = {
  jobTitle: "Backend Engineer",
  inferredInterviewTopics: ["system design", "caching"],
  interviewRounds: [{ round: "Technical screen" }, { round: "System design" }],
  hrQuestions: ["Why this role?"],
};

test("builds exactly the requested number of days", () => {
  for (const days of [7, 14, 30]) {
    const plan = buildPreparationPlan({ comparison, days, hoursPerDay: 2, startDate: "2026-01-01" });
    assert.equal(plan.days, days);
    assert.equal(plan.plan.length, days);
    assert.equal(plan.plan[0].day, 1);
    assert.equal(plan.plan[days - 1].day, days);
  }
});

test("every day has tasks that fit the daily time budget", () => {
  const plan = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  for (const day of plan.plan) {
    assert.ok(day.tasks.length > 0, `day ${day.day} has no tasks`);
    assert.ok(day.totalMinutes > 0);
    // Allow a small rounding tolerance, never a doubling of the budget.
    assert.ok(day.totalMinutes <= 60 * 2 * 1.35, `day ${day.day} over budget: ${day.totalMinutes}`);
    for (const task of day.tasks) {
      assert.ok(task.title && task.description);
      assert.ok(["learn", "practice", "project", "mock", "review", "research"].includes(task.type));
      assert.ok(task.estimatedMinutes >= 20);
    }
  }
});

test("top gap is scheduled first", () => {
  const plan = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  const firstSkillTasks = plan.plan[0].tasks.filter((t) => t.skill);
  assert.equal(firstSkillTasks[0].skill, "Kubernetes");
});

test("phases move from foundation to interview simulation", () => {
  const plan = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  assert.equal(plan.plan[0].phase, "foundation");
  assert.equal(plan.plan[6].phase, "interview");
  assert.ok(plan.phases.length >= 2);
  assert.ok(plan.phases.every((p) => Array.isArray(p.days) && p.days.length > 0));
});

test("dates are consecutive calendar days", () => {
  const plan = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  assert.equal(plan.plan[0].date, "2026-01-01");
  assert.equal(plan.plan[1].date, "2026-01-02");
  assert.equal(plan.plan[6].date, "2026-01-07");
});

test("target interview date compresses the plan and adds an eve recap", () => {
  const plan = buildPreparationPlan({
    comparison,
    days: 14,
    hoursPerDay: 2,
    startDate: "2026-01-01",
    targetInterviewDate: "2026-01-05",
  });
  assert.equal(plan.compressed, true);
  assert.equal(plan.days, 4);
  assert.match(plan.compressionNote, /4 day/);
  const eve = plan.plan.find((d) => d.phase === "eve");
  assert.ok(eve, "interview-eve recap day must exist");
  assert.equal(eve.date, "2026-01-04");
});

test("hours scale the task durations", () => {
  const light = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 1, startDate: "2026-01-01" });
  const heavy = buildPreparationPlan({ comparison, days: 7, hoursPerDay: 4, startDate: "2026-01-01" });
  assert.ok(light.totalHours < heavy.totalHours);
  assert.ok(light.plan[0].totalMinutes < heavy.plan[0].totalMinutes);
});

test("no gaps → plan still builds with revision tasks", () => {
  const allStrong = {
    skills: [{ name: "React", isCore: true, requiredProficiency: 3, currentProficiency: 3, gap: 0, matched: true }],
    gaps: [],
    missing: [],
    strengths: [{ name: "React" }],
    mustLearn: [],
    quickWins: [],
  };
  const plan = buildPreparationPlan({ comparison: allStrong, days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  assert.equal(plan.plan.length, 7);
  assert.ok(plan.plan.every((d) => d.tasks.length));
});

test("fallback question bank is complete and role-aware", () => {
  const bank = buildFallbackQuestions({ comparison, jobAnalysis });
  for (const key of ["technical", "hr", "company", "basedOnResume", "systemDesign", "toAskInterviewer", "behaviourNotes"]) {
    assert.ok(Array.isArray(bank[key]), `${key} missing`);
  }
  assert.ok(bank.technical.some((q) => /Kubernetes/.test(q)));
  assert.ok(bank.systemDesign.length >= 3);
});

test("invalid inputs are clamped, never crash", () => {
  for (const days of [0, -5, 999, "abc", null]) {
    const plan = buildPreparationPlan({ comparison, days, hoursPerDay: 0, startDate: "2026-01-01" });
    assert.ok(plan.days >= 1 && plan.days <= 30);
    assert.ok(plan.hoursPerDay >= 0.5 && plan.hoursPerDay <= 12);
  }
  const empty = buildPreparationPlan({ days: 7, hoursPerDay: 2, startDate: "2026-01-01" });
  assert.equal(empty.plan.length, 7);
});

test("every plan day belongs to a phase, including the interview-eve recap", () => {
  // Regression: the eve day was pushed after phases were computed, so it was
  // silently absent from `phases` and became an orphan section in the UI.
  const plan = buildPreparationPlan({
    comparison,
    days: 7,
    hoursPerDay: 2,
    startDate: "2026-01-01",
    targetInterviewDate: "2026-02-01",
  });
  const eve = plan.plan.find((d) => d.phase === "eve");
  assert.ok(eve, "an eve recap day should be planned when a date is known");
  const grouped = plan.phases.flatMap((p) => p.days);
  for (const day of plan.plan) {
    assert.ok(grouped.includes(day.day), `day ${day.day} is not grouped into any phase`);
  }
  assert.ok(plan.phases.some((p) => p.key === "eve" && p.days.includes(eve.day)));
});
