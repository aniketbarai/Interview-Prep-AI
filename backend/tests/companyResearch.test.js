// Unit tests — company research provenance rules.
// The hard rule: a "verified" claim must trace back to a page we actually
// fetched. This is what stops the AI from presenting invented company facts
// as confirmed. Run: node --test tests/   (from backend/)
const test = require("node:test");
const assert = require("node:assert/strict");

const ssrf = require("../utils/ssrfGuard");
const ai = require("../services/careerIntelligence/aiClient");

// The service destructures its dependencies at import time, so it must be
// re-required after the stubs are installed or the stubs are ignored.
const SERVICE = require.resolve("../services/careerIntelligence/companyResearchService");
const loadService = () => {
  delete require.cache[SERVICE];
  return require(SERVICE);
};
const { pickSourceUrls } = loadService();

const PAGE = (title) => ({
  url: "https://acme.test/",
  title,
  // Must exceed the 200-char minimum or the page is discarded.
  text: `${title}. `.repeat(60),
});

// AI output that *claims* verification for claims that may not exist.
const aiPayload = ({ verifiedIndex = 0 } = {}) => ({
  overview: { industry: "Developer tooling", businessModel: "SaaS", products: ["Acme CI"], mission: "Ship faster", values: ["Craft"], summary: "Acme builds CI tooling." },
  roleExpectations: ["Own backend services"],
  likelyTechnicalTopics: ["API design"],
  techStack: [{ name: "Go", evidence: "Careers page lists Go services", verified: true }],
  findings: [
    { claim: "Acme runs Go services", category: "stack", sourceType: "verified", sourceIndex: verifiedIndex },
    { claim: "Acme interviews in 4 rounds", category: "process", sourceType: "verified", sourceIndex: 42 },
  ],
  potentialRounds: [{ round: "Technical deep-dive", likelihood: "reported", rationale: "Backend role" }],
  generatedQuestions: { technical: ["Design a job queue"], hr: [], company: [], resumeBased: [], projectBased: [], toAsk: [] },
  scorecard: { overall: 70, explanation: "Solid", items: [{ name: "Stack fit", score: 70, note: "Node vs Go" }] },
});

const withStubs = async (fn) => {
  const originalFetch = ssrf.fetchTextFromUrl;
  const originalComplete = ai.completeJson;
  const stub = {
    fetch: async () => { throw new Error("unexpected fetch"); },
    ai: async () => ({ data: aiPayload(), usage: { promptTokens: 0, completionTokens: 0 } }),
    research: null,
  };
  try {
    stub.setFetch = (f) => { stub.fetch = f; };
    stub.setAi = (f) => { stub.ai = f; };
    ssrf.fetchTextFromUrl = (...args) => stub.fetch(...args);
    ai.completeJson = (...args) => stub.ai(...args);
    const { researchCompany } = loadService();
    return await fn(stub, researchCompany);
  } finally {
    ssrf.fetchTextFromUrl = originalFetch;
    ai.completeJson = originalComplete;
    delete require.cache[SERVICE];
  }
};

test("pickSourceUrls derives official homepage, careers and about pages", () => {
  const urls = pickSourceUrls("https://acme.test/jobs/backend");
  assert.ok(urls.includes("https://acme.test/"));
  assert.ok(urls.includes("https://acme.test/careers"));
  assert.ok(urls.includes("https://acme.test/about"));
  assert.equal(pickSourceUrls("not-a-url").length, 0);
  assert.equal(pickSourceUrls("").length, 0);
});

test("no reachable page → aiOnly, nothing marked verified", async () => {
  await withStubs(async ({ setFetch, setAi }, researchCompany) => {
    setFetch(async () => { throw new Error("blocked"); });
    setAi(async () => ({ data: aiPayload(), usage: { promptTokens: 1, completionTokens: 1 } }));

    const res = await researchCompany({ companyName: "Acme", companyWebsite: "https://acme.test" });
    assert.equal(res.researchStatus, "aiOnly");
    assert.deepEqual(res.sources, []);
    // Both claims fall back to aiPredicted because no source exists to cite.
    assert.deepEqual(res.findings.map((f) => f.sourceType), ["aiPredicted", "aiPredicted"]);
    assert.deepEqual(res.findings.map((f) => f.sourceIndex), [-1, -1]);
    assert.match(res.disclaimer, /AI-generated, unverified/);
    // Tech stack verification is downgraded too: nothing was fetched.
    assert.equal(res.techStack[0].verified, false);
  });
});

test("two reachable pages → full status and a verified claim keeps its source", async () => {
  await withStubs(async ({ setFetch, setAi }, researchCompany) => {
    let n = 0;
    setFetch(async () => {
      n += 1;
      if (n > 2) throw new Error("only two pages");
      return PAGE(`Acme page ${n}`);
    });
    setAi(async () => ({ data: aiPayload({ verifiedIndex: 0 }), usage: { promptTokens: 1, completionTokens: 1 } }));

    const res = await researchCompany({ companyName: "Acme", companyWebsite: "https://acme.test" });
    assert.equal(res.researchStatus, "full");
    assert.equal(res.sources.length, 2);
    // Valid citation survives; the out-of-range index is downgraded.
    assert.equal(res.findings[0].sourceType, "verified");
    assert.equal(res.findings[0].sourceIndex, 0);
    assert.equal(res.findings[1].sourceType, "aiPredicted");
    assert.equal(res.findings[1].sourceIndex, -1);
    assert.match(res.disclaimer, /Only entries marked as verified/);
  });
});

test("a single reachable page → partial status", async () => {
  await withStubs(async ({ setFetch, setAi }, researchCompany) => {
    let n = 0;
    setFetch(async () => {
      n += 1;
      if (n > 1) throw new Error("rest blocked");
      return PAGE("Acme home");
    });
    setAi(async () => ({ data: aiPayload(), usage: { promptTokens: 1, completionTokens: 1 } }));

    const res = await researchCompany({ companyName: "Acme", companyWebsite: "https://acme.test" });
    assert.equal(res.researchStatus, "partial");
    assert.equal(res.sources.length, 1);
    assert.match(res.disclaimer, /Only entries marked as verified/);
  });
});

test("thin pages are discarded rather than counted as sources", async () => {
  await withStubs(async ({ setFetch, setAi }, researchCompany) => {
    setFetch(async () => ({ url: "https://acme.test/", title: "Acme", text: "too short" }));
    setAi(async () => ({ data: aiPayload(), usage: { promptTokens: 1, completionTokens: 1 } }));

    const res = await researchCompany({ companyName: "Acme", companyWebsite: "https://acme.test" });
    assert.equal(res.researchStatus, "aiOnly");
    assert.equal(res.sources.length, 0);
  });
});

test("no website given skips fetching entirely", async () => {
  await withStubs(async ({ setFetch, setAi }, researchCompany) => {
    setFetch(async () => { throw new Error("should never be called"); });
    setAi(async () => ({ data: aiPayload(), usage: { promptTokens: 1, completionTokens: 1 } }));

    const res = await researchCompany({ companyName: "Acme" });
    assert.equal(res.researchStatus, "aiOnly");
    assert.equal(res.sources.length, 0);
  });
});

// ---------------------------------------------------------------------------
// JD decoder — deterministic requirement extraction (no AI required).
// ---------------------------------------------------------------------------
const { inferSkillsFromText } = require("../services/careerIntelligence/jdDecoderService");

test("JD extraction finds years, education, work arrangement and skills", () => {
  const jd = [
    "Senior Backend Engineer — Acme Technologies (Hybrid, Mumbai)",
    "Requirements: 4-6 years of professional experience building Node.js services.",
    "Bachelor's degree in Computer Science or equivalent.",
    "You will work with PostgreSQL, Redis and Kubernetes.",
    "Nice to have: Go, Terraform.",
  ].join("\n");
  const r = inferSkillsFromText(jd);

  assert.equal(r.experienceRequirement, "4-6 years");
  assert.equal(r.workArrangement, "Hybrid");
  assert.match(r.education[0], /Bachelor/i);

  const byName = Object.fromEntries(r.skills.map((s) => [s.name, s]));
  assert.ok(byName["Node.js"], "Node.js should be extracted");
  assert.ok(byName["Kubernetes"], "Kubernetes should be extracted");
  // Skills after the "nice to have" marker are preferred, before it required.
  assert.equal(byName["Go"].kind, "preferred");
  assert.equal(byName["Terraform"].kind, "preferred");
  assert.equal(byName["PostgreSQL"].kind, "required");
});

test("'internal' is not read as an internship", () => {
  const r = inferSkillsFromText("We are hiring for internal tools work on our platform team. Node.js required.");
  assert.equal(r.employmentType, "");
});

test("employment type and work arrangement are detected with word boundaries", () => {
  const cases = [
    ["This is an internship for 6 months with React.", "", "Internship"],
    ["Contract role, 12 months, Kubernetes.", "", "Contract"],
    ["Full-time position, hybrid in Mumbai.", "Hybrid", "Full-time"],
    ["Remote-first team, full time.", "Remote", "Full-time"],
    ["On-site in Bengaluru.", "On-site", ""],
  ];
  for (const [text, work, type] of cases) {
    const r = inferSkillsFromText(text);
    assert.equal(r.workArrangement, work, `work arrangement for: ${text}`);
    assert.equal(r.employmentType, type, `employment type for: ${text}`);
  }
});
