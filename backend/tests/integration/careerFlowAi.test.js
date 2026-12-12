// Integration test (flow-ai) — run with `npm run test:integration`.
// Uses stubbed persistence + stubbed AI; no Mongo/network required.
// Proves steps 2 → 5 produce correct, deterministic outputs end to end.
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
process.env.JWT_SECRET = "smoke-secret";
require("dotenv").config({ path: "/dev/null" });

const User = require("../../models/User");
const TEST_USER = { _id: new mongoose.Types.ObjectId(), name: "Smoke", email: "s@t.dev" };
User.findById = () => ({ select: async () => TEST_USER });

const store = { flows: [], analyses: [], researches: [], resumes: [] };
const oid = () => new mongoose.Types.ObjectId();
const asQuery = (value) => {
  const q = { sort: () => q, limit: () => q, select: () => q, populate: () => q,
    then: (r, j) => Promise.resolve(value).then(r, j), catch: (j) => Promise.resolve(value).catch(j) };
  return q;
};

// ---- stubs: models ----
const CareerFlow = require("../../models/CareerFlow");
const JobAnalysis = require("../../models/JobAnalysis");
const CompanyResearch = require("../../models/CompanyResearch");
const ResumeProfile = require("../../models/ResumeProfile");

CareerFlow.create = async (doc) => {
  const d = { _id: oid(), currentStep: 1, completedSteps: [], status: "in_progress", ...doc };
  d.save = async function () { const i = store.flows.findIndex(f => String(f._id) === String(this._id)); if (i >= 0) store.flows[i] = this; return this; };
  d.recomputeProgress = function () {
    let total = 0, done = 0;
    for (const day of this.preparation?.plan || []) { total += day.tasks.length; done += day.tasks.filter(t => t.completed).length; }
    this.preparation.completionPercentage = total ? Math.round((done / total) * 100) : 0; return this.preparation.completionPercentage;
  };
  store.flows.push(d); return d;
};
CareerFlow.findOne = (q) => asQuery(store.flows.find(f => String(f._id) === String(q._id)) || null);
CareerFlow.find = () => asQuery(store.flows);
CareerFlow.updateMany = async () => ({});

JobAnalysis.create = async (doc) => { const d = { _id: oid(), ...doc }; store.analyses.push(d); return d; };
JobAnalysis.findOne = async (q) => store.analyses.find(a => String(a._id) === String(q._id || q)) || null;
CompanyResearch.create = async (d) => { const x = { _id: oid(), ...d }; store.researches.push(x); return x; };
ResumeProfile.create = async (doc) => { const d = { _id: oid(), ...doc }; store.resumes.push(d); return d; };
ResumeProfile.findOne = async (q) => store.resumes.find(r => String(r._id) === String(q._id)) || null;
ResumeProfile.find = () => asQuery(store.resumes);

// ---- stubs: AI (force deterministic fallbacks) ----
const ai = require("../../services/careerIntelligence/aiClient");
let calls = 0;
ai.completeJson = async ({ system, validate }) => {
  calls++;
  const sys = String(system || "");
  let data;
  if (/resume strategist/i.test(sys)) {
    data = { summary: "AI summary.", standoutSkills: ["Node.js"], improvementAreas: ["Needs metrics"], careerTrajectory: "Backend track", suggestedRoles: ["Backend Engineer"], skillDepth: [{ name: "Node.js", level: "strong", reason: "production API" }], missingSignals: [] };
  } else if (/interview coach/i.test(sys)) {
    data = { summary: "AI gap summary", skills: [{ name: "Kubernetes", whyItMatters: "core", whatYouLack: "none", topics: ["pods", "services"], exercises: ["deploy"], miniProject: "Deploy a 3-tier app", interviewQuestions: ["What is a pod?"], estimatedHours: 12, milestones: ["m1"] }] };
  } else if (/company-research analyst/i.test(sys)) {
    data = { overview: "AI overview", mission: "AI mission", products: ["Product A"], values: ["Trust"], cultureSignals: ["Fast"], techStack: [{ name: "Go", evidence: "job page", verified: true }], recentSignals: [{ claim: "Raised Series B", sourceType: "verified", sourceIndex: 0 }, { claim: "Invented fact", sourceType: "verified", sourceIndex: 9 }], interviewProcess: [{ round: "System design", likelihood: "possible", rationale: "backend role" }], likelyTopics: ["scaling"], whyThisCompany: "AI why", questionsToAsk: ["Q1"] };
  } else if (/interview panel lead/i.test(sys)) {
    data = { technical: ["AI technical Q"], hr: ["AI hr Q"], company: ["AI company Q"], basedOnResume: ["AI resume Q"], systemDesign: ["AI design Q"], toAskInterviewer: ["AI ask Q"], behaviourNotes: ["AI note"], answerFrameworks: [{ question: "AI technical Q", framework: "STAR" }] };
  } else if (/study-plan coach/i.test(sys)) {
    // Deliberately misaligned: the titles do not match the real day-1 tasks, so
    // the enrichment must be rejected rather than merged by array position.
    data = { days: [{ day: 1, tasks: [{ title: "Unrelated task title", description: "AI polished description that is definitely longer than forty characters so it applies." }] }], checklist: ["AI checklist 1", "AI checklist 2", "AI checklist 3", "AI checklist 4", "AI checklist 5", "AI checklist 6"] };
  } else {
    data = {};
  }
  const cleaned = typeof validate === "function" ? validate(data) : data;
  return { data: cleaned, usage: { promptTokens: 10, completionTokens: 10 } };
};
const jdDecoder = require("../../services/careerIntelligence/jdDecoderService");
jdDecoder.decodeJobDescription = async ({ jdText }) => ({
  extraction: {
    jobTitle: "Senior Backend Engineer", companyName: "Acme Technologies", location: "Mumbai",
    experienceRequirement: "3-5 years", workArrangement: "Hybrid",
    requiredSkills: [
      { name: "Node.js", category: "Backend Development", detail: "", requiredProficiency: 4 },
      { name: "PostgreSQL", category: "Databases", detail: "", requiredProficiency: 4 },
      { name: "Kubernetes", category: "Cloud and DevOps", detail: "", requiredProficiency: 3 },
      { name: "GraphQL", category: "Backend Development", detail: "", requiredProficiency: 3 },
    ],
    preferredSkills: [{ name: "Redis", category: "Databases", detail: "", requiredProficiency: 2 }],
    programmingLanguages: ["JavaScript"], frameworks: [], databases: [], cloudDevOps: [],
    softSkills: [], education: ["Bachelor's degree in Computer Science"], certifications: [],
    responsibilities: ["Build APIs", "Own reliability"], deliverables: [], keywords: [],
    hiddenRequirements: [], inferredInterviewTopics: ["system design", "API design"],
    roleCategory: { name: "Backend", explanation: "" }, experienceAssessment: { level: "Mid", explanation: "" },
    mostImportantRequirements: [{ text: "Production Node.js experience", reason: "core stack" }],
    interviewRounds: [{ round: "DSA screen", likelihood: "possible", rationale: "common for the level" }],
    technicalQuestions: [], hrQuestions: [], resumeKeywords: [],
  },
  complexity: { score: 62, level: "Moderate", explanation: "4 required skills", factors: [{ label: "Required skills", value: 4, weight: 0.3 }] },
  usage: { promptTokens: 0, completionTokens: 0 }, promptVersion: "jd-decoder-v1",
});

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use("/flow", require("../../routes/careerFlowRoutes"));
app.use((err, req, res, next) => { console.log("UNHANDLED:", err.message); res.status(500).json({ message: err.message }); });

const RESUME = `ANIKET BARAI
Full Stack Developer | aniket@acme.io

Skills
JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, AWS, GraphQL

Experience
Software Engineer | Acme Technologies | Jan 2022 - Present
- Built a production Node.js API used by 12,000 users, cutting p95 latency by 40%.
- Designed and shipped a GraphQL gateway for the mobile app.

Projects
Interview Prep AI
- Built an AI interview platform in production with 500+ users.

Education
B.Tech in Computer Science, Mumbai University, 2020`;

(async () => {
  const server = app.listen(5995);
  await new Promise(r => server.once("listening", r));
  const token = jwt.sign({ id: String(TEST_USER._id) }, process.env.JWT_SECRET);
  const auth = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const call = async (path, method = "GET", body = null) => {
    const res = await fetch(`http://127.0.0.1:5995${path}`, { method, headers: auth, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  const out = [];
  const check = (name, cond, extra = "") => out.push(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`);

  // STEP 1
  let r = await call("/flow/resume", "POST", { resumeText: RESUME });
  const flowId = r.json?.flow?._id;
  check("step 1: resume analysed", r.status === 201 && !!flowId);
  check("step 1: 9 skills parsed", (r.json?.resume?.profile?.skills || []).length >= 8, `(${r.json?.resume?.profile?.skills?.length})`);

  // STEP 2
  r = await call(`/flow/${flowId}/jd`, "POST", {
    jdText: "We are hiring a Senior Backend Engineer to own our Node.js and PostgreSQL services. You will design GraphQL APIs, operate Kubernetes workloads, and improve reliability. 3-5 years experience. Bachelor's degree in Computer Science required. Hybrid, Mumbai.",
  });
  check("step 2: JD decoded", r.status === 201 && r.json?.analysis?.requiredSkills?.length === 4, `(${r.status})`);
  check("step 2: flow records complexity + counts", r.json?.flow?.jd?.complexityScore === 62 && r.json?.flow?.jd?.requiredCount === 4);
  check("step 2: advanced to step 3", r.json?.flow?.currentStep === 3 && r.json?.flow?.completedSteps?.includes(2));
  // Requirement facts must survive on the flow snapshot, otherwise a page
  // reload loses them (JobAnalysis is only fetched on a fresh decode).
  check(
    "step 2: requirement facts are snapshotted onto the flow",
    "workArrangement" in (r.json?.flow?.jd || {}) && "employmentType" in (r.json?.flow?.jd || {}),
    `keys=${Object.keys(r.json?.flow?.jd || {}).join(",")}`
  );

  // STEP 3
  r = await call(`/flow/${flowId}/gap`, "POST", { days: 7, hoursPerDay: 2 });
  const gap = r.json?.gapAnalysis;
  check("step 3: gap analysis built", r.status === 200 && (gap?.skills || []).length === 5, `(${gap?.skills?.length} skills)`);
  const k8s = gap?.skills?.find(s => s.name === "Kubernetes");
  check("step 3: Kubernetes correctly reported missing", k8s?.matched === false && k8s?.currentProficiency === 0 && k8s?.gap === 3, `(gap ${k8s?.gap})`);
  const node = gap?.skills?.find(s => s.name === "Node.js");
  check("step 3: Node.js matched from production evidence", node?.matched === true && node?.currentProficiency >= 3, `(you ${node?.currentProficiency}/5)`);
  check("step 3: readiness computed 0-100", gap?.readiness > 0 && gap?.readiness < 100, `(${gap?.readiness}%)`);
  check("step 3: mustLearn lists core gaps", (gap?.mustLearn || []).length >= 1);
  check("step 3: fallback learning resources present", (gap?.skills || []).some(s => (s.resourcePlan?.topics || []).length > 0));
  check("step 3: experience fit evaluated", gap?.experienceFit?.requiredYears === 4, `(jd ${gap?.experienceFit?.requiredYears}y vs ${gap?.experienceFit?.candidateYears}y)`);

  // STEP 3b — self assessment overrides
  r = await call(`/flow/${flowId}/gap/self-assessment`, "PATCH", { selfAssessments: { Kubernetes: 5 } });
  const k8s2 = r.json?.gapAnalysis?.skills?.find(s => s.name === "Kubernetes");
  check("step 3b: self-assessment overrides estimate", k8s2?.currentProficiency === 5 && k8s2?.gap === 0 && k8s2?.verified === true);

  // STEP 4
  r = await call(`/flow/${flowId}/company/knowledge-only`, "POST", { companyName: "Acme Technologies" });
  check("step 4: company brief built (AI-only mode)", r.status === 200 && r.json?.company?.researchStatus === "aiOnly", `(${r.status})`);
  check("step 4: tech stack derived from JD", (r.json?.company?.techStack || []).length >= 3);
  check("step 4: predicted rounds carried over", (r.json?.company?.interviewProcess || []).length >= 1);
  check("step 4: advanced to step 5", r.json?.flow?.currentStep === 5);

  // STEP 5
  r = await call(`/flow/${flowId}/preparation`, "POST", { days: 7, hoursPerDay: 2 });
  const prep = r.json?.preparation;
  check("step 5: plan generated", r.status === 200 && (prep?.plan || []).length === 7, `(${prep?.plan?.length} days)`);
  check("step 5: every day has tasks", (prep?.plan || []).every(d => d.tasks.length > 0));
  check("step 5: question bank complete", ["technical", "hr", "company", "systemDesign", "toAskInterviewer"].every(k => (prep?.questionBank?.[k] || []).length > 0));
  check("step 5: checklist present", (prep?.checklist || []).length >= 6);
  // The model's descriptions are keyed to unrelated titles here, so none of
  // them may leak in — a positional merge used to attach the wrong text.
  check(
    "step 5: AI descriptions never attach to the wrong task",
    !(prep?.plan || []).some(d => d.tasks.some(t => t.description.startsWith("AI polished description"))),
    "leaked AI description"
  );
  check("step 5: flow marked completed", r.json?.flow?.status === "completed" && r.json?.flow?.completedSteps?.length === 5);

  // STEP 5b — task completion updates progress
  const taskId = prep.plan[0].tasks[0]._id;
  r = await call(`/flow/${flowId}/preparation/tasks/${taskId}`, "PATCH", { completed: true });
  check("step 5b: ticking a task updates progress", r.json?.preparation?.completionPercentage > 0, `(${r.json?.preparation?.completionPercentage}%)`);

  // EXPORT
  const res = await fetch(`http://127.0.0.1:5995/flow/${flowId}/preparation/export?format=md`, { headers: auth });
  const text = await res.text();
  check("export: markdown pack downloads", res.status === 200 && /# Preparation pack/.test(text) && text.length > 800, `(${text.length} chars)`);

  // AI-path assertions: enrichment applied, numbers untouched, provenance enforced
  const f = store.flows.find(x => String(x._id) === String(flowId));
  check("AI: step 1 narrative enriched", f?.skillAnalysis?.aiEnriched === true);
  check("AI: gap learning resources enriched", f?.gapAnalysis?.aiEnriched === true);
  check("AI: Kubernetes numbers NOT changed by AI", (() => {
    const k = f?.gapAnalysis?.skills?.find(s => s.name === "Kubernetes");
    return k?.requiredProficiency === 3 && k?.currentProficiency === 5; // 5 from the self-assessment step
  })());
  check("AI: verified claim without a real source is downgraded", (() => {
    const sig = f?.company?.recentSignals || [];
    const invented = sig.find(s => s.claim === "Invented fact");
    const real = sig.find(s => s.claim === "Raised Series B");
    return invented?.sourceType === "aiPredicted" && real?.sourceType === "aiPredicted";
  })(), "(no pages fetched → aiOnly, so both are predictions)");
  check("AI: question bank used model output", (f?.preparation?.questionBank?.technical || []).includes("AI technical Q"));
  check("AI: checklist from model", (f?.preparation?.checklist || []).includes("AI checklist 1"));
  check("AI: all five calls reached", calls >= 5, `(${calls} calls)`);

  console.log(out.join("\n"));
  const failed = out.filter(x => x.startsWith("FAIL")).length;
  console.log(`\n${out.length - failed}/${out.length} checks passed`);
  server.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("SMOKE ERROR", e); process.exit(1); });
