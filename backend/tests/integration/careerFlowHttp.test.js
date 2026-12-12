// Integration test (flow-http) — run with `npm run test:integration`.
// Uses stubbed persistence + stubbed AI; no Mongo/network required.
// DB is stubbed (no Mongo in this sandbox) — this validates routing, auth,
// validation, uploads and response shapes, not persistence.
const express = require("express");
const jwt = require("jsonwebtoken");
process.env.JWT_SECRET = process.env.JWT_SECRET || "smoke-secret";

// --- Stub mongoose model calls so no connection is needed ---
const mongoose = require("mongoose");
const User = require("../../models/User");

// The auth middleware loads the user from Mongo — stub that lookup.
const TEST_USER = { _id: new mongoose.Types.ObjectId(), name: "Smoke User", email: "smoke@test.dev" };
User.findById = () => ({ select: async () => TEST_USER });
const ResumeProfile = require("../../models/ResumeProfile");
const CareerFlow = require("../../models/CareerFlow");
const JobAnalysis = require("../../models/JobAnalysis");
const CompanyResearch = require("../../models/CompanyResearch");

const oid = () => new mongoose.Types.ObjectId();
require("dotenv").config({ path: "/dev/null" });
const store = { resumes: [], flows: [] };

ResumeProfile.create = async (doc) => { const d = { _id: oid(), ...doc, createdAt: new Date() }; store.resumes.push(d); return d; };
ResumeProfile.find = () => ({ sort: () => ({ limit: () => ({ select: async () => store.resumes } ) }) });
ResumeProfile.findOne = async (q) => store.resumes.find(r => String(r._id) === String(q._id)) || null;
CareerFlow.create = async (doc) => { const d = { _id: oid(), completedSteps: [], currentStep: 1, status: "in_progress", ...doc, save: async function(){ return this; } }; store.flows.push(d); return d; };
CareerFlow.updateMany = async () => ({});
const chain = (val) => ({ sort: () => chain(val), limit: () => chain(val), select: () => chain(val), then: (resolve) => resolve(val) });
CareerFlow.find = () => chain([]);
const realFindOne = CareerFlow.findOne;
CareerFlow.findOne = async (q) => (await realFindOne(q));
// Chainable thenable — mirrors a Mongoose Query (await + .sort/.select/build).
const asQuery = (value) => {
  const q = {
    sort: () => q, limit: () => q, select: () => q, populate: () => q,
    then: (resolve, reject) => Promise.resolve(value).then(resolve, reject),
    catch: (reject) => Promise.resolve(value).catch(reject),
  };
  return q;
};
CareerFlow.findOne = (q) => asQuery(store.flows.find(f => String(f._id) === String(q._id)) || null);

JobAnalysis.findOne = async () => null;
CompanyResearch.create = async (d) => ({ _id: oid(), ...d });

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use("/api/career-intelligence/flow", require("../../routes/careerFlowRoutes"));
app.use((err, req, res, next) => { console.log("UNHANDLED:", err.message); res.status(500).json({ message: err.message }); });

const token = jwt.sign({ id: String(TEST_USER._id) }, process.env.JWT_SECRET, { expiresIn: "1h" });

const call = async (path, opts = {}) => {
  const res = await fetch(`http://127.0.0.1:5999${path}`, {
    ...opts,
    headers: { ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) },
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
};

const RESUME = `ANIKET BARAI
Full Stack Developer | aniket@acme.io | +91 98765 43210
github.com/aniketbarai

Skills
JavaScript, TypeScript, React, Node.js, PostgreSQL, Docker, AWS

Experience
Software Engineer | Acme Technologies | Jan 2022 - Present
- Built a production React dashboard used by 12,000 users, cutting load time by 40%.

Projects
Interview Prep AI
- Built an AI interview platform with 500+ users.

Education
B.Tech in Computer Science, Mumbai University, 2020`;

(async () => {
  const server = app.listen(5999);
  await new Promise(r => server.once("listening", r));
  const results = [];
  const check = (name, cond, extra = "") => { results.push(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`); };

  // 1. auth required
  let r = await call("/api/career-intelligence/flow");
  check("unauthenticated request is rejected", r.status === 401, `(got ${r.status})`);

  const auth = { Authorization: `Bearer ${token}` };

  // 2. resume too short → 400
  r = await call("/api/career-intelligence/flow/resume", { method: "POST", headers: auth, body: JSON.stringify({ resumeText: "hi" }) });
  check("short resume → 400 with message", r.status === 400 && /enough text/i.test(r.json?.message || ""), `(${r.status} ${r.json?.message})`);

  // 3. resume analysis (AI unavailable → deterministic fallback must still work)
  r = await call("/api/career-intelligence/flow/resume", { method: "POST", headers: auth, body: JSON.stringify({ resumeText: RESUME }) });
  const resumeId = r.json?.resume?._id;
  check("resume analysed (201)", r.status === 201, `(${r.status} ${JSON.stringify(r.json?.message || "")})`);
  check("profile parsed: skills detected", (r.json?.resume?.profile?.skills || []).length >= 6, `(${r.json?.resume?.profile?.skills?.length} skills)`);
  check("profile parsed: years", (r.json?.resume?.profile?.years || 0) > 3, `(${r.json?.resume?.profile?.years}y)`);
  check("ATS checks returned", (r.json?.resume?.ats?.checks || []).length >= 8, `(score ${r.json?.resume?.ats?.score})`);
  check("flow starts at step 2 and marks step 1 done",
    r.json?.flow?.currentStep === 2 && (r.json?.flow?.completedSteps || []).includes(1), `(step ${r.json?.flow?.currentStep})`);
  check("summary is always present (fallback)", !!r.json?.flow?.skillAnalysis?.summary);

  // 4. flow id from step 1
  const flow = r.json?.flow;
  if (!flow) { console.log(results.join("\n")); console.error("\nNo flow returned — aborting further checks."); server.close(); process.exit(1); }
  // stub: give the flow a save() so later steps can persist
  flow.save = async function () { return this; };

  // 5. gap before JD → 400 (ordered flow enforced)
  r = await call(`/api/career-intelligence/flow/${flow._id}/gap`, { method: "POST", headers: auth, body: "{}" });
  check("gap before JD is refused", r.status === 400 && /Step 2/i.test(r.json?.message || ""), `(${r.status} ${r.json?.message})`);

  // 6. preparation before gaps → 400
  r = await call(`/api/career-intelligence/flow/${flow._id}/preparation`, { method: "POST", headers: auth, body: "{}" });
  check("preparation before gaps is refused", r.status === 400 && /Skill Gap/i.test(r.json?.message || ""), `(${r.status})`);

  // 7. JD too short → 400
  r = await call(`/api/career-intelligence/flow/${flow._id}/jd`, { method: "POST", headers: auth, body: JSON.stringify({ jdText: "short" }) });
  check("short JD → 400", r.status === 400, `(${r.status})`);

  // 8. invalid flow id → 400 (not a 500)
  r = await call(`/api/career-intelligence/flow/not-an-id/jd`, { method: "POST", headers: auth, body: JSON.stringify({ jdText: "x".repeat(60) }) });
  check("invalid id → 400", r.status === 400, `(${r.status} ${r.json?.message})`);

  // 9. unknown flow id → 404
  r = await call(`/api/career-intelligence/flow/${oid()}/gap`, { method: "POST", headers: auth, body: "{}" });
  check("missing flow → 404", r.status === 404, `(${r.status})`);

  // 10. upload a fake non-PDF file → 400 (multer filter), never 500
  const fd = new FormData();
  fd.append("resume", new Blob(["hello"], { type: "text/plain" }), "resume.txt");
  r = await call("/api/career-intelligence/flow/resume", { method: "POST", headers: auth, body: fd });
  check("wrong file type → 400 with message", r.status === 400 && /PDF/i.test(r.json?.message || ""), `(${r.status} ${r.json?.message})`);

  // 11. SSRF guard on URL import
  r = await call(`/api/career-intelligence/flow/${flow._id}/jd/import-url`, { method: "POST", headers: auth, body: JSON.stringify({ url: "http://127.0.0.1:8080/admin" }) });
  check("URL import blocks private hosts", r.status === 400 && /Private|not allowed/i.test(r.json?.message || ""), `(${r.status} ${r.json?.message})`);

  // 12. self-assessment requires an existing gap analysis
  r = await call(`/api/career-intelligence/flow/${flow._id}/gap/self-assessment`, { method: "PATCH", headers: auth, body: JSON.stringify({ selfAssessments: { React: 4 } }) });
  check("self-assessment before analysis → 400", r.status === 400, `(${r.status})`);

  // 13. flow list endpoint shape
  r = await call("/api/career-intelligence/flow", { headers: auth });
  if (r.status !== 200) console.log("list debug:", JSON.stringify(r.json));
  check("flow list returns success shape", r.status === 200 && r.json?.success === true, `(${r.status})`);

  console.log(results.join("\n"));
  const failed = results.filter(x => x.startsWith("FAIL")).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  server.close();
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error("SMOKE ERROR", e); process.exit(1); });
