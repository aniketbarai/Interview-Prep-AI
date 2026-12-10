// Unit tests — deterministic skill-gap mathematics.
// Run: node --test tests/   (from backend/)

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  clamp,
  proficiencyLabel,
  computeGap,
  computeImportance,
  computeLearningPriority,
  computeReadiness,
  estimateCurrentProficiency,
  summarizeCategories,
  buildPriorityMatrix,
} = require("../utils/skillMath");

test("computeGap clamps to [0, 5]", () => {
  assert.equal(computeGap(3, 2), 1);
  assert.equal(computeGap(5, 0), 5);
  assert.equal(computeGap(2, 4), 0); // overqualified → 0, never negative
  assert.equal(computeGap(9, -2), 5); // garbage input clamped
  assert.equal(computeGap(0, 0), 0);
});

test("importance favors required skills and higher proficiency", () => {
  assert.equal(computeImportance({ kind: "required", requiredProficiency: 4 }), 5);
  assert.equal(computeImportance({ kind: "preferred", requiredProficiency: 3 }), 3);
  assert.equal(computeImportance({ kind: "required", requiredProficiency: 1 }), 4);
});

test("learning priority is gap×importance normalised to 0-100", () => {
  assert.equal(computeLearningPriority(5, 5), 100);
  assert.equal(computeLearningPriority(0, 5), 0);
  assert.equal(computeLearningPriority(2, 5), 40);
  assert.equal(computeLearningPriority(3, 2), 24);
});

test("readiness is importance-weighted coverage", () => {
  const perfect = [
    { requiredProficiency: 4, currentProficiency: 4, importance: 5 },
    { requiredProficiency: 2, currentProficiency: 2, importance: 3 },
  ];
  assert.equal(computeReadiness(perfect), 100);

  const half = [{ requiredProficiency: 4, currentProficiency: 2, importance: 5 }];
  assert.equal(computeReadiness(half), 50);

  const mixed = [
    { requiredProficiency: 5, currentProficiency: 5, importance: 5 }, // full
    { requiredProficiency: 4, currentProficiency: 0, importance: 1 }, // 0/4 of 4 pts
  ];
  // earned = 5*5 + 1*0 = 25, possible = 5*5 + 1*4 = 29 → 86
  assert.equal(computeReadiness(mixed), 86);

  // empty / zero-required edge cases
  assert.equal(computeReadiness([]), 100);
  assert.equal(computeReadiness([{ requiredProficiency: 0 }]), 100);
});

test("resume mention alone never implies mastery", () => {
  const bare = estimateCurrentProficiency({ inResume: true, resumeBoosts: 0 });
  assert.equal(bare.level, 2); // Basic at most for a bare mention
  assert.equal(bare.verified, false);

  const boosted = estimateCurrentProficiency({ inResume: true, resumeBoosts: 2 });
  assert.equal(boosted.level, 4); // Advanced only with strong context
  assert.ok(boosted.confidence < 85);

  const unknown = estimateCurrentProficiency({});
  assert.equal(unknown.level, 0);
  assert.equal(unknown.source, "none");
});

test("self-assessment is authoritative and verified", () => {
  const est = estimateCurrentProficiency({ selfLevel: 4, inResume: false });
  assert.equal(est.level, 4);
  assert.equal(est.verified, true);
  assert.equal(est.source, "selfAssessed");
  assert.equal(est.confidence, 85);

  const clamped = estimateCurrentProficiency({ selfLevel: 99 });
  assert.equal(clamped.level, 5);
});

test("category summaries average per category", () => {
  const cats = summarizeCategories([
    { name: "JS", category: "Programming Languages", currentProficiency: 3, requiredProficiency: 4, gap: 1 },
    { name: "PY", category: "Programming Languages", currentProficiency: 5, requiredProficiency: 5, gap: 0 },
    { name: "React", category: "Frontend Development", currentProficiency: 2, requiredProficiency: 4, gap: 2 },
  ]);
  const langs = cats.find((c) => c.name === "Programming Languages");
  assert.equal(langs.skillCount, 2);
  assert.equal(langs.currentAvg, 4);
  assert.equal(langs.gapAvg, 0.5);
});

test("priority matrix quadrants", () => {
  const matrix = buildPriorityMatrix([
    { name: "A", importance: 5, gap: 3 },
    { name: "B", importance: 5, gap: 0 },
    { name: "C", importance: 2, gap: 3 },
    { name: "D", importance: 2, gap: 0 },
  ]);
  const byName = Object.fromEntries(matrix.map((m) => [m.skill, m.quadrant]));
  assert.equal(byName.A, "Focus Now");
  assert.equal(byName.B, "Maintain");
  assert.equal(byName.C, "Quick Wins Later");
  assert.equal(byName.D, "Low Priority");
});

test("proficiency labels and clamp", () => {
  assert.equal(proficiencyLabel(0), "Unknown");
  assert.equal(proficiencyLabel(3), "Intermediate");
  assert.equal(proficiencyLabel(5), "Expert");
  assert.equal(proficiencyLabel(7), "Expert");
  assert.equal(clamp(10, 0, 5), 5);
  assert.equal(clamp(-1, 0, 5), 0);
});
