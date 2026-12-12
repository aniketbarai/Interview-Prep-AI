// Module 3 service — Company Interview Intelligence.
// Research pipeline: SSRF-safe fetch of official public pages → AI synthesis
// with per-claim source attribution. Verified findings must map to a fetched
// source; everything else is explicitly labeled AI-predicted. When no reliable
// sources can be reached the module says so instead of inventing facts.

const {
  PROMPT_VERSION,
  companyResearchSystem,
  companyResearchUser,
} = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");
const { fetchTextFromUrl } = require("../../utils/ssrfGuard");
const { asNumber, asStringArray } = require("../../utils/safeJson");

const MAX_SOURCES = 4;
const SOURCE_PAGE_CHARS = 9000;

const pickSourceUrls = (website) => {
  let base;
  try {
    base = new URL(website);
  } catch {
    return [];
  }
  const origin = base.origin;
  // Prefer official homepage + official careers page on the same host.
  return [origin + "/", `${origin}/careers`, `${origin}/about`, base.toString()].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );
};

const collectSources = async (website) => {
  const candidates = pickSourceUrls(website).slice(0, MAX_SOURCES);
  const sources = [];
  for (const url of candidates) {
    try {
      const page = await fetchTextFromUrl(url);
      if (!page.text || page.text.length < 200) continue;
      sources.push({
        title: page.title || url,
        url: page.url,
        type: /careers/i.test(url) ? "careers" : "official",
        publishedAt: "",
        fetchedAt: new Date(),
        text: page.text.slice(0, SOURCE_PAGE_CHARS),
      });
    } catch (error) {
      console.warn(`[company-research] could not fetch ${url}: ${error?.message || error}`);
    }
  }
  return sources;
};

const validateResearch = (data) => {
  if (!data || typeof data !== "object") throw new Error("Research returned no object");
  const str = (v, max = 800) => String(v || "").trim().slice(0, max);
  const arr = (v, max = 30) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, 400)) : []);

  return {
    overview: {
      industry: str(data.overview?.industry, 150),
      businessModel: str(data.overview?.businessModel, 500),
      products: arr(data.overview?.products, 20),
      mission: str(data.overview?.mission, 500),
      values: arr(data.overview?.values, 15),
      summary: str(data.overview?.summary, 2000),
    },
    roleExpectations: arr(data.roleExpectations, 15),
    likelyTechnicalTopics: arr(data.likelyTechnicalTopics, 20),
    techStack: (Array.isArray(data.techStack) ? data.techStack : [])
      .filter((t) => t && t.name)
      .map((t) => ({
        name: str(t.name, 100),
        evidence: str(t.evidence, 400),
        verified: !!t.verified,
      }))
      .slice(0, 25),
    findings: (Array.isArray(data.findings) ? data.findings : [])
      .filter((f) => f && f.claim)
      .map((f) => ({
        claim: str(f.claim, 600),
        category: str(f.category, 100) || "general",
        sourceType: ["verified", "candidateReported", "aiPredicted"].includes(f.sourceType)
          ? f.sourceType
          : "aiPredicted",
        sourceIndex: asNumber(f.sourceIndex, -1, 100, -1),
      }))
      .slice(0, 40),
    potentialRounds: (Array.isArray(data.potentialRounds) ? data.potentialRounds : [])
      .filter((r) => r && r.round)
      .map((r) => ({
        round: str(r.round, 120),
        likelihood: ["possible", "reported", "confirmed"].includes(r.likelihood)
          ? r.likelihood
          : "possible",
        rationale: str(r.rationale, 500),
      }))
      .slice(0, 10),
    generatedQuestions: {
      technical: asStringArray(data.generatedQuestions?.technical, { max: 20, maxLen: 600 }),
      hr: asStringArray(data.generatedQuestions?.hr, { max: 15, maxLen: 600 }),
      company: asStringArray(data.generatedQuestions?.company, { max: 15, maxLen: 600 }),
      resumeBased: asStringArray(data.generatedQuestions?.resumeBased, { max: 15, maxLen: 600 }),
      projectBased: asStringArray(data.generatedQuestions?.projectBased, { max: 15, maxLen: 600 }),
      toAsk: asStringArray(data.generatedQuestions?.toAsk, { max: 15, maxLen: 600 }),
    },
    scorecard: {
      overall: asNumber(data.scorecard?.overall, 0, 100, 50),
      explanation: str(data.scorecard?.explanation, 1200),
      items: (Array.isArray(data.scorecard?.items) ? data.scorecard.items : [])
        .filter((i) => i && i.name)
        .map((i) => ({
          name: str(i.name, 120),
          score: asNumber(i.score, 0, 100, 50),
          note: str(i.note, 500),
        }))
        .slice(0, 10),
    },
  };
};

/**
 * Research a company. Pass `jdSummary` from the linked JobAnalysis to
 * personalise role expectations and questions.
 */
const researchCompany = async ({ companyName, companyWebsite, jobTitle, location, jdSummary }) => {
  const researchDate = new Date();
  const sourcePages = companyWebsite ? await collectSources(companyWebsite) : [];

  // Nothing reachable → transparent AI-only mode.
  const researchStatus = sourcePages.length
    ? sourcePages.length >= 2
      ? "full"
      : "partial"
    : "aiOnly";

  const sourceRecords = sourcePages.map((p) => ({
    title: p.title,
    url: p.url,
    type: p.type,
    publishedAt: p.publishedAt,
    fetchedAt: p.fetchedAt,
  }));

  const { data, usage } = await completeJson({
    system: companyResearchSystem(),
    user: companyResearchUser({
      companyName,
      website: companyWebsite,
      jobTitle,
      location,
      jdSummary: jdSummary ? String(jdSummary).slice(0, 6000) : "",
      sourcePages: sourcePages.map((p) => ({ url: p.url, title: p.title, text: p.text })),
      researchDate: researchDate.toISOString().slice(0, 10),
    }),
    maxTokens: 3200,
    retries: 2,
    validate: validateResearch,
  });

  // Provenance enforcement: verified findings must point at a real fetched source.
  const findings = data.findings.map((f) => {
    if (f.sourceType === "verified" && (f.sourceIndex < 0 || f.sourceIndex >= sourcePages.length)) {
      return { ...f, sourceType: "aiPredicted", sourceIndex: -1 };
    }
    return f;
  });

  const disclaimer =
    researchStatus === "aiOnly"
      ? "No reliable public sources could be retrieved for this company. The information below is AI-generated, unverified preparation material — treat it as predictions, not company facts."
      : "Predicted rounds and questions are AI-generated preparation aids. Only entries marked as verified are traceable to the listed sources.";

  // Provenance enforcement for stack claims: "verified" is only meaningful
  // when at least one page was actually fetched. With no sources there is
  // nothing to verify against, so every entry is downgraded.
  const techStack = data.techStack.map((t) =>
    sourcePages.length ? t : { ...t, verified: false }
  );

  return {
    researchStatus,
    sources: sourceRecords,
    findings,
    overview: data.overview,
    roleExpectations: data.roleExpectations,
    likelyTechnicalTopics: data.likelyTechnicalTopics,
    techStack,
    potentialRounds: data.potentialRounds,
    generatedQuestions: data.generatedQuestions,
    scorecard: data.scorecard,
    disclaimer,
    researchDate,
    promptVersion: PROMPT_VERSION.COMPANY_RESEARCH,
    usage,
  };
};

module.exports = { researchCompany, validateResearch, collectSources, pickSourceUrls };
