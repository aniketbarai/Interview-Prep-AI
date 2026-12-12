// Unit tests — deterministic resume parser (Careers step 1 input).
// Run: node --test tests/   (from backend/)

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  parseResumeText,
  extractDateRanges,
  unionMonths,
  extractSkills,
  splitSections,
  atsChecks,
  detectSeniority,
} = require("../utils/resumeParser");

const RESUME = `ANIKET BARAI
Full Stack Developer | aniket.barai@example.com | +91 98765 43210
linkedin.com/in/aniketbarai | github.com/aniketbarai

Summary
Full stack developer with 3+ years of experience building production web applications.

Skills
JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, PostgreSQL, Redis, Docker, AWS, Git

Experience
Software Engineer | Acme Technologies | Jan 2022 - Present
- Built a React dashboard used by 12,000 users, reducing load time by 40%.
- Led migration of the REST API to Node.js microservices, cutting p95 latency by 30%.
- Mentored 3 junior developers and introduced code review guidelines.
Junior Developer | Beta Labs | Jun 2020 - Dec 2021
- Developed internal tools with Python and Flask.

Projects
Interview Prep AI
- Built an AI interview platform with 500+ active users.
Portfolio Site
- Designed and shipped a Next.js portfolio.

Education
B.Tech in Computer Science, Mumbai University, 2020

Certifications
AWS Certified Developer - Associate

Achievements
Winner, Smart India Hackathon 2019
`;

test("parses contact details", () => {
  const p = parseResumeText(RESUME);
  assert.equal(p.contact.email, "aniket.barai@example.com");
  assert.ok(p.contact.phone.includes("98765"));
  assert.ok(p.contact.linkedin.includes("linkedin.com"));
  assert.ok(p.contact.github.includes("github.com"));
  assert.equal(p.empty, false);
});

test("detects name and headline", () => {
  const p = parseResumeText(RESUME);
  assert.equal(p.name, "ANIKET BARAI");
  assert.match(p.headline, /Full Stack Developer/i);
});

test("extracts technical skills with categories", () => {
  const p = parseResumeText(RESUME);
  const names = p.skills.map((s) => s.name);
  for (const expected of ["React", "Node.js", "MongoDB", "PostgreSQL", "Docker", "AWS", "TypeScript", "Python"]) {
    assert.ok(names.includes(expected), `missing ${expected}`);
  }
  const react = p.skills.find((s) => s.name === "React");
  assert.equal(react.category, "Frontend Development");
  assert.ok(react.inSkillsSection);
  assert.ok(p.skills.every((s) => s.mentions > 0 && s.evidence.length > 0));
});

test("skill aliases do not leak across words", () => {
  const parsed = extractSkills("I use Google Analytics and Grid layout. No backend work.", {});
  const names = parsed.map((s) => s.name);
  assert.ok(!names.includes("Go"), "Go must not match Google");
  assert.ok(!names.includes("R"), "R must not match Grid");
  assert.ok(names.includes("Analytics"));
});

test("computes years of experience from date ranges without double counting", () => {
  const p = parseResumeText(RESUME);
  assert.ok(p.yearsFromDates >= 4.5 && p.yearsFromDates <= 6.5, `got ${p.yearsFromDates}`);
  assert.equal(p.yearsClaimed, 3);
  assert.equal(p.years, p.yearsFromDates); // dated experience wins when larger
});

test("unionMonths merges overlapping ranges", () => {
  const ranges = [
    { start: 2020 * 12, end: 2021 * 12 },
    { start: 2021 * 12, end: 2022 * 12 },
    { start: 2022 * 12, end: 2023 * 12 },
  ];
  assert.equal(unionMonths(ranges), 36);
  assert.equal(unionMonths([]), 0);
});

test("date ranges understand 'Present'", () => {
  const ranges = extractDateRanges("Jan 2023 - Present");
  assert.equal(ranges.length, 1);
  assert.ok(ranges[0].end > 2023 * 12);
  assert.ok(ranges[0].end <= (new Date().getFullYear() + 1) * 12);
});

test("splits standard sections", () => {
  const s = splitSections(RESUME);
  assert.ok((s.skills || []).length > 0);
  assert.ok((s.experience || []).length > 0);
  assert.ok((s.education || []).length > 0);
  assert.ok((s.projects || []).length > 0);
});

test("extracts education, certifications and projects", () => {
  const p = parseResumeText(RESUME);
  assert.ok(p.education.degrees.some((d) => d.degree === "B.Tech"));
  assert.ok(p.education.institution.toLowerCase().includes("mumbai"));
  assert.ok(p.certifications.some((c) => /aws/i.test(c)));
  assert.ok(p.projects.length >= 2);
  assert.ok(p.projects.some((pr) => /Interview Prep AI/i.test(pr.title)));
});

test("counts quantified achievements", () => {
  const p = parseResumeText(RESUME);
  assert.ok(p.achievements.quantifiedCount >= 2);
});

test("ATS checks are explainable and scored", () => {
  const p = parseResumeText(RESUME);
  assert.ok(p.ats.score > 60, `score ${p.ats.score}`);
  assert.ok(p.ats.checks.length >= 8);
  assert.ok(p.ats.checks.every((c) => ["pass", "warn", "fail"].includes(c.status) && c.detail));
  // Missing portfolio/LinkedIn in a text-only resume should surface as a warning, not a crash.
  const bare = parseResumeText("I know React.");
  assert.ok(bare.ats.score < p.ats.score);
  assert.ok(bare.ats.checks.some((c) => c.status === "fail"));
});

test("seniority bands are deterministic", () => {
  assert.equal(detectSeniority(0, []), "Fresher / student");
  assert.equal(detectSeniority(1, ["Intern"]), "Junior (1-2 years)");
  assert.equal(detectSeniority(5, ["Software Engineer"]), "Mid-senior (4-8 years)");
  assert.equal(detectSeniority(9, ["Senior Engineer"]), "Senior (8+ years)");
  assert.equal(detectSeniority(3, ["Engineering Manager"]), "Lead / manager");
  assert.equal(detectSeniority(2, ["Staff Engineer"]), "Principal / leadership");
});

test("empty and garbage input never throws", () => {
  for (const input of ["", null, undefined, "   ", 12345, "!!!@#$"]) {
    const p = parseResumeText(input);
    assert.equal(p.empty, true);
    assert.deepEqual(p.skills, []);
    assert.equal(typeof p.ats.score, "number");
  }
});

test("profile strength is a weighted 0-100 with factors", () => {
  const p = parseResumeText(RESUME);
  assert.ok(p.profileStrength.value > 0 && p.profileStrength.value <= 100);
  assert.ok(p.profileStrength.factors.length >= 5);
  assert.ok(p.profileStrength.factors.every((f) => typeof f.value === "number"));
});

test("atsChecks handles missing sections", () => {
  const result = atsChecks({
    text: "hello world",
    parsed: { yearsFromDates: 0, experience: [] },
    sections: {},
    contact: { email: "" },
    skills: [],
    achievements: { quantifiedCount: 0 },
    verbs: { count: 0, used: [] },
  });
  assert.ok(result.score < 40);
  assert.equal(result.checks.find((c) => c.label === "Contact information").status, "fail");
});
