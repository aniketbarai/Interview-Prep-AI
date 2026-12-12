// Unit tests — deterministic JD ↔ resume skill matching (steps 1–3 numbers).
// Run: node --test tests/   (from backend/)

const test = require("node:test");
const assert = require("node:assert/strict");

const { parseResumeText } = require("../utils/resumeParser");
const {
  compareJdToResume,
  matchSkill,
  mentionsIn,
  resumeEvidenceFor,
  nameMatchStrength,
  tokenVariants,
  parseYears,
  assessEducation,
} = require("../utils/skillMatch");

const RESUME = `ANIKET BARAI
Full Stack Developer | aniket.barai@example.com
github.com/aniketbarai

Skills
JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, PostgreSQL, Docker, AWS, Git

Experience
Software Engineer | Acme Technologies | Jan 2022 - Present
- Built a production React dashboard used by 12,000 users, reducing load time by 40%.
- Led migration of the REST API to Node.js microservices, cutting p95 latency by 30%.
Junior Developer | Beta Labs | Jun 2020 - Dec 2021
- Developed internal tools with Python and Flask.

Projects
Interview Prep AI
- Built an AI interview platform with 500+ active users in production.

Education
B.Tech in Computer Science, Mumbai University, 2020
`;

const JD = {
  jobTitle: "Senior Backend Engineer",
  companyName: "Acme Corp",
  experienceRequirement: "4-6 years",
  requiredSkills: [
    { name: "Node.js", category: "Backend Development", requiredProficiency: 4 },
    { name: "PostgreSQL", category: "Databases", requiredProficiency: 4 },
    { name: "Kubernetes", category: "Cloud and DevOps", requiredProficiency: 3 },
    { name: "GraphQL", category: "Backend Development", requiredProficiency: 3 },
    { name: "React", category: "Frontend Development", requiredProficiency: 3 },
  ],
  preferredSkills: [{ name: "Redis", category: "Databases", requiredProficiency: 3 }],
  education: ["Bachelor's degree in Computer Science"],
};

const parsed = parseResumeText(RESUME);
const comparison = compareJdToResume({ jobAnalysis: JD, parsed, resumeText: RESUME });

test("matches skills that are evidenced in the resume", () => {
  const names = comparison.matched.map((s) => s.name);
  assert.ok(names.includes("Node.js"));
  assert.ok(names.includes("PostgreSQL"));
  assert.ok(names.includes("React"));
});

test("reports skills with no resume evidence as missing", () => {
  const missing = comparison.missing.map((s) => s.name);
  assert.ok(missing.includes("Kubernetes"), "Kubernetes is not in the resume");
  assert.ok(missing.includes("GraphQL"));
  assert.ok(missing.includes("Redis"), "preferred skill with no evidence is still a gap");
});

test("missing skills have zero proficiency and full gap", () => {
  const k8s = comparison.skills.find((s) => s.name === "Kubernetes");
  assert.equal(k8s.currentProficiency, 0);
  assert.equal(k8s.gap, 3);
  assert.equal(k8s.evidenceSource, "none");
});

test("a mention alone never implies mastery", () => {
  const react = comparison.skills.find((s) => s.name === "React");
  // React appears in skills + experience + a production bullet → strong but capped.
  assert.ok(react.currentProficiency >= 2 && react.currentProficiency <= 4);
  assert.equal(react.verified, false, "resume evidence is an estimate, not verified");
});

test("skills-listing-only entries cap at basic exposure", () => {
  const listingOnly = parseResumeText("Skills\nKubernetes, Terraform, Ansible\n");
  const skill = matchSkill({
    skill: { name: "Kubernetes", category: "Cloud and DevOps", requiredProficiency: 5 },
    parsed: listingOnly,
    resumeText: "Kubernetes, Terraform, Ansible",
  });
  assert.ok(skill.currentProficiency <= 2);
  assert.equal(skill.matched, true);
  assert.ok(skill.gap >= 3);
});

test("coverage numbers add up", () => {
  const { coverage, skills } = comparison;
  assert.equal(coverage.total, skills.length);
  assert.equal(coverage.matched + coverage.missing, coverage.total);
  assert.ok(coverage.matchRate >= 0 && coverage.matchRate <= 100);
  assert.equal(coverage.requiredMatched, skills.filter((s) => s.isCore && s.matched).length);
});

test("readiness is importance-weighted and bounded", () => {
  const { readiness } = comparison;
  assert.ok(readiness.value >= 0 && readiness.value <= 100);
  assert.ok(readiness.explanation.length > 10);
  // A resume that matches nothing should score 0.
  const none = compareJdToResume({ jobAnalysis: JD, parsed: parseResumeText(""), resumeText: "" });
  assert.equal(none.readiness.value, 0);
  assert.equal(none.coverage.matched, 0);
});

test("missing core skills are ranked above preferred gaps", () => {
  const must = comparison.mustLearn.map((s) => s.name);
  assert.ok(must.includes("Kubernetes"));
  assert.ok(comparison.quickWins.every((s) => !s.isCore));
});

test("experience fit compares JD years with parsed tenure", () => {
  const { experienceFit } = comparison;
  assert.equal(experienceFit.requiredYears, 5); // "4-6" → midpoint
  assert.ok(experienceFit.candidateYears >= 4.5);
  assert.equal(experienceFit.met, true);
  const junior = compareJdToResume({
    jobAnalysis: { ...JD, experienceRequirement: "10+ years" },
    parsed,
    resumeText: RESUME,
  });
  assert.equal(junior.experienceFit.met, false);
});

test("education fit is comparable across degree labels", () => {
  const fit = comparison.educationFit;
  assert.equal(fit.met, true);
  const tooHigh = assessEducation(["Master's degree required"], parsed.education);
  assert.equal(tooHigh.met, false);
  const noneStated = assessEducation([], parsed.education);
  assert.equal(noneStated.met, null);
});

test("extras include resume skills the JD never asked for", () => {
  const extras = comparison.extras.map((e) => e.name);
  assert.ok(extras.includes("Python"));
  assert.ok(!extras.includes("Node.js"));
});

test("self-assessments override computed levels", () => {
  const withSelf = compareJdToResume({
    jobAnalysis: JD,
    parsed,
    resumeText: RESUME,
    selfAssessments: { Kubernetes: 4, React: 1 },
  });
  const k8s = withSelf.skills.find((s) => s.name === "Kubernetes");
  assert.equal(k8s.currentProficiency, 4);
  assert.equal(k8s.gap, 0); // 3 required, 4 assessed
  assert.equal(k8s.verified, true);
  const react = withSelf.skills.find((s) => s.name === "React");
  assert.equal(react.currentProficiency, 1);
  assert.equal(react.gap, 2);
});

test("name matching is conservative", () => {
  assert.equal(nameMatchStrength("React", "React"), 1);
  assert.equal(nameMatchStrength("Node", "Node.js"), 1); // alias table
  assert.ok(nameMatchStrength("REST", "REST APIs") >= 0.9);
  assert.ok(nameMatchStrength("React Native", "React") < 1, "partial token overlap only");
  assert.equal(nameMatchStrength("Kubernetes", "Excel"), 0);
  assert.ok(tokenVariants("Next.js").includes("nextjs"));
});

test("parseYears handles ranges, plus and plain", () => {
  assert.equal(parseYears("3-5 years"), 4);
  assert.equal(parseYears("5+ years of experience"), 5);
  assert.equal(parseYears("2 years"), 2);
  assert.equal(parseYears("no requirement"), 0);
});

test("empty JD produces a safe, non-crashing comparison", () => {
  const empty = compareJdToResume({
    jobAnalysis: { requiredSkills: [], preferredSkills: [] },
    parsed,
    resumeText: RESUME,
  });
  assert.equal(empty.coverage.total, 0);
  assert.equal(empty.readiness.value, 100);
  assert.ok(Array.isArray(empty.skills));
});

test("duplicate skills across required and preferred are merged", () => {
  const dup = compareJdToResume({
    jobAnalysis: {
      requiredSkills: [{ name: "Docker", category: "Cloud and DevOps", requiredProficiency: 4 }],
      preferredSkills: [{ name: "docker", category: "Cloud and DevOps", requiredProficiency: 2 }],
    },
    parsed,
    resumeText: RESUME,
  });
  assert.equal(dup.skills.length, 1);
  assert.equal(dup.skills[0].requiredProficiency, 4, "required entry wins");
  assert.equal(dup.skills[0].isCore, true);
});

test("role bullet points count as work-experience evidence", () => {
  // Regression: skills were only credited from role header lines, so evidence
  // living in achievement bullets was invisible.
  const resume = `Skills
Node.js, PostgreSQL

Experience
Senior Backend Engineer | Acme | Jan 2022 - Present
- Built a production Node.js API serving 12,000 users, cutting p95 latency by 40%.
- Designed the PostgreSQL schema and query layer.

Education
B.Tech, 2021`;
  const parsed = parseResumeText(resume);
  assert.ok((parsed.experience[0].bullets || []).length >= 2, "bullets captured on the role entry");

  const result = compareJdToResume({
    jobAnalysis: {
      requiredSkills: [{ name: "Node.js", category: "Backend Development", requiredProficiency: 4 }],
      preferredSkills: [],
    },
    parsed,
    resumeText: resume,
  });
  const node = result.skills[0];
  assert.equal(node.matched, true);
  assert.ok(node.currentProficiency >= 3, `expected 3+, got ${node.currentProficiency}`);
  assert.equal(node.evidence.inExperience, true);
});

test("context boost looks at every mention, not just the first", () => {
  const resume = `Skills
Docker

Experience
Engineer | Acme | Jan 2022 - Present
- Used Docker locally for development.
- Led the production Docker migration and cut deploy time by 60%.`;
  const parsed = parseResumeText(resume);
  const result = compareJdToResume({
    jobAnalysis: {
      requiredSkills: [{ name: "Docker", category: "Cloud and DevOps", requiredProficiency: 5 }],
      preferredSkills: [],
    },
    parsed,
    resumeText: resume,
  });
  // "Led" + "production" appear on the SECOND mention only.
  assert.ok(result.skills[0].currentProficiency >= 3, `got ${result.skills[0].currentProficiency}`);
  assert.ok(result.skills[0].confidence >= 45);
});

// --- boundary matching regressions ------------------------------------------
// These were real production bugs: a skill at the end of a sentence, and an
// alias that follows another word, were silently not counted.

test("a skill ending a sentence is still counted", () => {
  assert.equal(mentionsIn("I deployed Kubernetes.", "Kubernetes"), true);
  assert.equal(mentionsIn("Kubernetes.", "Kubernetes"), true);
  assert.equal(mentionsIn("Node.js.", "Node.js"), true);
});

test("an alias preceded by other words is still counted", () => {
  // The old regex consumed the trailing space, so the next alias could not match.
  assert.equal(mentionsIn("skills: python and kubernetes.", "python"), true);
  assert.equal(mentionsIn("skills: python and kubernetes.", "kubernetes"), true);
});

test("plain aliases with punctuation stay literal", () => {
  assert.equal(mentionsIn("We use .NET Core.", ".NET"), true);
  assert.equal(mentionsIn("Strong C++ skills.", "C++"), true);
  assert.equal(mentionsIn("Built with C#.", "C#"), true);
  assert.equal(mentionsIn("Used MongoDB.", "Go"), false);
  assert.equal(mentionsIn("Google Analytics.", "Go"), false);
  assert.equal(mentionsIn("internal tooling", "intern"), false);
});

test("Go experience written as Golang is credited", () => {
  const parsed = {
    skills: [], projects: [], achievements: [], certifications: [], headline: "",
    experience: [{ role: "Engineer", company: "X", rawLine: "", bullets: ["Wrote Golang services."] }],
  };
  const evidence = resumeEvidenceFor("Go", parsed);
  assert.equal(evidence.inResume, true);
  assert.equal(evidence.inExperience, true);
  // A MongoDB mention must never be read as Go.
  const mongoOnly = { ...parsed, experience: [{ ...parsed.experience[0], bullets: ["Used MongoDB daily."] }] };
  assert.equal(resumeEvidenceFor("Go", mongoOnly).inResume, false);
});
