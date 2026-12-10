// Unit tests — JD complexity scoring + LLM JSON hardening.

const test = require("node:test");
const assert = require("node:assert/strict");

const { parseYears, computeComplexity } = require("../utils/jdScoring");
const { safeJsonParse, truncateText, asStringArray, asNumber } = require("../utils/safeJson");

test("parseYears handles ranges, plus and plain mentions", () => {
  assert.equal(parseYears("3-5 years of experience"), 4);
  assert.equal(parseYears("5+ years"), 5);
  assert.equal(parseYears("2 years"), 2);
  assert.equal(parseYears("freshers"), 0);
  assert.equal(parseYears(""), 0);
});

test("complexity score grows with role demands and is always explainable", () => {
  const small = computeComplexity({
    requiredSkills: ["JavaScript"],
    preferredSkills: [],
    responsibilities: ["Build features"],
    experienceRequirement: "1 year",
  });
  const big = computeComplexity({
    requiredSkills: Array.from({ length: 12 }, (_, i) => `Skill${i}`),
    preferredSkills: Array.from({ length: 8 }, (_, i) => `Pref${i}`),
    responsibilities: Array.from({ length: 10 }, (_, i) => `Resp${i}`),
    experienceRequirement: "8+ years",
    certifications: ["AWS SA", "K8s"],
    education: ["Master's degree required"],
  });

  assert.ok(small.score < 35, `small score ${small.score} should be Standard`);
  assert.equal(small.level, "Standard");
  assert.ok(big.score > 85, `big score ${big.score} should be Intense`);
  assert.equal(big.level, "Intense");
  assert.ok(big.explanation.includes("Complexity"));
  assert.equal(big.factors.length, 6);
});

test("complexity is deterministic", () => {
  const input = { requiredSkills: ["A", "B"], responsibilities: ["X"], experienceRequirement: "3 years" };
  assert.deepEqual(computeComplexity(input), computeComplexity(input));
});

test("safeJsonParse handles fences, prose and trailing commas", () => {
  assert.deepEqual(safeJsonParse('```json\n{"a": 1}\n```'), { a: 1 });
  assert.deepEqual(safeJsonParse('Here is your JSON:\n{"a": 1,}'), { a: 1 });
  assert.deepEqual(safeJsonParse('{"a": [1, 2,], "b": {"c": 3,},}'), { a: [1, 2], b: { c: 3 } });
  assert.throws(() => safeJsonParse("not json at all"));
});

test("truncateText and coercion helpers", () => {
  assert.equal(truncateText("abc", 10), "abc");
  assert.ok(truncateText("x".repeat(50), 10).includes("truncated"));
  assert.deepEqual(asStringArray(["a", 3, { name: "b" }, "", null]), ["a", "b"]);
  assert.deepEqual(asStringArray("nope"), []);
  assert.equal(asNumber("7", 0, 5, 0), 5);
  assert.equal(asNumber("junk", 0, 5, 2), 2);
  assert.equal(asNumber(3.7, 0, 5, 0), 3.7);
});
