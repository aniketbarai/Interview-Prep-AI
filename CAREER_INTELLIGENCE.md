# Career Intelligence Suite

Three interconnected premium modules inside IntervyoPrep — **JD Decoder**, **Skill Gap Radar**
and **Company Interview Intelligence** — plus a personalised preparation roadmap and a unified,
versioned Career Intelligence Report.

Frontend routes live under `/career-intelligence/*`; backend endpoints under
`/api/career-intelligence/*`. Everything reuses the existing stack (Express + Mongoose, JWT
`protect` auth, OpenRouter AI via `OPENROUTER_API_KEY`, multer/pdf-parse/mammoth uploads) — no
second auth system, DB connection or AI provider was introduced.

---

## 1. Features implemented

### Module 1 — JD Decoder (`/career-intelligence/jd-decoder`)
- Input: **paste text**, **PDF/DOCX upload** (text extracted server-side), **URL import**
  (SSRF-guarded fetch, HTML stripped to text), plus editable job-title/company fields. Extracted
  text is fully **editable before analysis**.
- AI extraction with explicit vs inferred separation: job title, company, department, experience,
  employment type, location/work arrangement, required + preferred skills (with per-skill required
  proficiency 0–5 and category), languages, frameworks, databases, cloud/DevOps, soft skills,
  education, certifications, responsibilities, deliverables, keywords, hidden/implied requirements,
  interview topics.
- Advanced intelligence: **JD Complexity Score (deterministic, factor-explained)**, skill
  distribution donut, required-vs-preferred comparison with filters, experience-level assessment,
  role-category detection, most important requirements, potential interview rounds (labelled
  `possible`/`reported`, never confirmed), technical + HR questions, resume keyword recommendations.
- Dashboard UI with collapsible sections, filters, save + export (Markdown/HTML).

### Module 2 — Skill Gap Radar (`/career-intelligence/skill-gap`)
- Data sources: uploaded resume (PDF/DOCX) or pasted profile text, manual skills, self-assessed
  proficiency, linked JD. **A resume mention never implies mastery** — bare mentions cap at level 2.
- Per skill: required vs estimated current proficiency (0–5 scale), evidence + evidence source,
  importance, clamped gap (`required − current`, 0–5), confidence, learning priority. All numbers
  are **deterministic** (`backend/utils/skillMath.js`); AI supplies explanations/recommendations only.
- Visualisations: radar chart (current vs required by category), skill-gap bar chart, priority
  matrix (quadrants), strengths/weakness cards, overall readiness score, per-skill progress meters.
  Verified results (self-assessment / interview evidence) are tagged separately from AI estimates.
- Recommendations per gap: meaning, why required, what you lack, learning topics, exercises,
  mini-project idea, interview questions, estimated hours, milestones.
- Self-assessment sliders recompute gaps/readiness instantly (dependent reports get flagged `stale`,
  never silently overwritten).

### Module 3 — Company Interview Intelligence (`/career-intelligence/company`)
- Inputs: company name, website, job title, location, optional interview date, optional linked JD.
- Research engine: SSRF-safe fetch of official pages (homepage, `/careers`, `/about`) → AI synthesis
  **with per-claim source attribution** (source title, URL, type, fetch date). Findings are labelled
  `verified` / `candidateReported` / `aiPredicted`; verified findings are **enforced to reference a
  real fetched source** (provenance is validated server-side).
- If no reliable sources are reachable the module transparently says so (`researchStatus: aiOnly`
  + disclaimer) instead of inventing facts.
- Company overview, products, mission/values, evidence-based tech stack, possible interview rounds
  (labelled possible/reported — never confirmed), role expectations, likely technical topics,
  6-category question bank (technical, HR, company, resume-based, project-based, questions to ask),
  preparation scorecard, source list.
- 7-day per-user research cache with explicit refresh.

### Connected workflow (Steps 1–10)
JD → decode → attach resume → skill gap → company research → unified report → roadmap → practice →
save performance/self-assessments → revisit everything from **Saved Reports**. Cross-module links
carry IDs via query params; regenerating one module flags dependent reports `stale`.

### Unified dashboard (`/career-intelligence`)
Overview with **real database values** (JDs analysed, companies researched, average readiness,
skills at required level, prep streak from actual activity dates, upcoming interview, roadmap
progress, rule-based recommended next action), plus suite sub-navigation: Overview · JD Decoder ·
Skill Gap Radar · Company Intelligence · Preparation Roadmap · Saved Reports.

### Preparation roadmap (`/career-intelligence/roadmap`)
Deterministic 7/14/30-day plans built from gaps × importance × daily time budget (interview date
aware; final third shifts to mock drills; every 7th day consolidates). Tasks can be **completed,
edited and rescheduled**; progress rolls up per day and overall; regenerate rebuilds from current
gaps.

### Reports (`/career-intelligence/reports`)
Unified Career Intelligence Report (executive summary, role summary, readiness, research summary,
sources, possible rounds, technical + HR questions, checklist, roadmap summary, gap-based practice
sessions) — **append-only versioning** (v1, v2, … preserved). Exports: Markdown / HTML / JSON.
Paginated lists of every saved analysis with open/delete.

---

## 2. Files created and modified

**Backend — created**
- `models/JobAnalysis.js`, `models/SkillAssessment.js`, `models/CompanyResearch.js`,
  `models/PreparationRoadmap.js`, `models/CareerReport.js`
- `services/careerIntelligence/aiClient.js` (OpenRouter client: JSON hardening, schema validation,
  retries + backoff, AbortController timeouts, token accounting, untrusted-data wrapping)
- `services/careerIntelligence/jdDecoderService.js`, `skillGapService.js`,
  `companyResearchService.js`, `roadmapService.js`, `careerReportService.js`
- `utils/safeJson.js`, `utils/skillMath.js`, `utils/jdScoring.js`, `utils/ssrfGuard.js`,
  `utils/careerPrompts.js` (versioned prompts)
- `controllers/careerIntelligenceController.js`, `routes/careerIntelligenceRoutes.js`
- `tests/skillMath.test.js`, `tests/jdScoring.test.js`, `tests/ssrfGuard.test.js`

**Backend — modified**
- `middlewares/rateLimitMiddleware.js` (was a Phase-1 placeholder → real sliding-window limiter)
- `server.js` (route mounting + CORS `PATCH` method), `package.json` (test script)

**Frontend — created**
- `src/services/careerIntelligenceServices.js`
- `src/pages/CareerIntelligence/` — `CareerIntelligenceLayout.jsx`, `OverviewPage.jsx`,
  `JDDecoderPage.jsx`, `SkillGapRadarPage.jsx`, `CompanyIntelligencePage.jsx`, `RoadmapPage.jsx`,
  `SavedReportsPage.jsx`, `components/ui.jsx`, `components/charts.jsx`, `components/exporters.js`

**Frontend — modified**
- `src/App.jsx` (nested `/career-intelligence` routes), `src/components/layouts/Navbar.jsx` and
  `Footer.jsx` (Career Intelligence nav link), `src/pages/CareerAssistant/CareerAssistantHub.jsx`
  (suite entry banner)
- Theme migration: all remaining orange/amber UI recolored to the brand teal
  (`#08A48D` / `#068270` / `#0dc4a8`) across 12 files incl. `index.css` tokens and `premium-*` classes.

---

## 3. Database changes (MongoDB — all additive)

| Collection | Purpose | Key indexes |
|---|---|---|
| `jobanalyses` | Decoded JDs + complexity + intelligence | `{user, createdAt}`, `{user, inputReference.hash}` |
| `skillassessments` | Gap radar results + self-assessments | `{user, createdAt}`, `{user, jobAnalysis}` |
| `companyresearches` | Research findings + sources + questions | `{user, createdAt}`, `{user, companyName, researchDate}` |
| `preparationroadmaps` | Day/task plans + progress | `{user, createdAt}`, `{user, jobAnalysis}` |
| `careerreports` | Versioned unified reports | `{user, jobAnalysis, version}` |

Ownership is enforced on every query (`findOne({_id, user: req.userId})`); deleting a JD cascades
to its dependent records. Resumes are not duplicated — only a 1,500-char excerpt is stored.

## 4. New environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `CAREER_AI_MODEL` | no | `openrouter/free` | Model override for the suite's AI calls |
| `COMPANY_RESEARCH_CACHE_DAYS` | no | `7` | Company research cache freshness |

Everything else reuses existing vars (`OPENROUTER_API_KEY`, `MONGO_URI`, `JWT_SECRET`, Firebase
vars, `FRONTEND_URL`). **No secrets are committed.**

## 5. API endpoints (all JWT-protected)

```
POST   /api/career-intelligence/jd/analyze            # decode + save (dedupe-protected)
POST   /api/career-intelligence/jd/upload             # PDF/DOCX → text (8MB, type-checked)
POST   /api/career-intelligence/jd/import-url         # SSRF-guarded URL → text
GET    /api/career-intelligence/jd                    # paginated list
GET    /api/career-intelligence/jd/:id
PATCH  /api/career-intelligence/jd/:id                # manual edits before/after analysis
DELETE /api/career-intelligence/jd/:id                # cascades dependents

POST   /api/career-intelligence/skill-gap             # assess (JSON or multipart resume)
GET    /api/career-intelligence/skill-gap
GET    /api/career-intelligence/skill-gap/:id
PATCH  /api/career-intelligence/skill-gap/:id         # self-assessment → deterministic recompute

POST   /api/career-intelligence/company/research      # cached unless refresh=true
GET    /api/career-intelligence/company
GET    /api/career-intelligence/company/:id

POST   /api/career-intelligence/roadmap               # generate 7/14/30-day plan
GET    /api/career-intelligence/roadmap
GET    /api/career-intelligence/roadmap/:id
PATCH  /api/career-intelligence/roadmap/:id/tasks/:taskId   # complete/edit/reschedule
POST   /api/career-intelligence/roadmap/:id/regenerate

POST   /api/career-intelligence/report                # versioned unified report
GET    /api/career-intelligence/report                # paginated
GET    /api/career-intelligence/report/:id
GET    /api/career-intelligence/report/:id/export     # ?format=md|html|json (attachment)

GET    /api/career-intelligence/overview              # real stats for the dashboard
```

AI-heavy routes are rate limited (15 AI calls / 10 min / user; research 8 / 10 min).

## 6. AI integrations

Single provider — the app's existing **OpenRouter** client (`OPENROUTER_API_KEY`), wrapped by
`services/careerIntelligence/aiClient.js`:
- structured JSON outputs with schema validation + coercion (never trusted raw),
- prompt versioning (`jd-decoder-v1`, `skill-gap-v1`, `company-research-v1`, `roadmap-enrich-v1`,
  `career-report-v1`) persisted on each document,
- retries with backoff, 90s AbortController timeouts, token accounting stored per document,
- 28k-char input truncation, untrusted-data markers + injection-defense system rules,
- scores are deterministic (`skillMath`, `jdScoring`); AI provides explanations/estimates only,
- graceful degradation: every AI call has a deterministic fallback so flows never hard-fail.

## 7. Testing results

- `npm test` (backend): **18/18 passing** — gap clamping, readiness weighting, priority matrix,
  resume-mention ≠ mastery, self-assessment authority, category rollups, complexity scoring
  determinism, JSON hardening (fences/trailing commas), SSRF matrix (private IPv4/IPv6, schemes,
  credentials, metadata hosts), HTML stripping.
- `node --check` on all 21 backend files: clean.
- `npm run build` (frontend): **0 errors** (Vite 8 / Tailwind v4).
- Manual verification of every route/link target and CORS method coverage (`PATCH` added).

## 8. Deployment instructions

1. **Backend (Render):** deploy from `main` — no new required env vars (optionally set
   `CAREER_AI_MODEL`, `COMPANY_RESEARCH_CACHE_DAYS`). Mongoose creates the new collections
   automatically on first write.
2. **Frontend (Vercel):** deploy from `main` — new routes are client-side under
   `/career-intelligence/*`.
3. Local dev: `npm run dev` in `backend/` (needs `.env`) and `npm run dev` in
   `frontend/interview-prep-ai/`.

## 9. Remaining limitations

- **Company research** fetches only same-host official pages (homepage/about/careers). No third-party
  search API is wired — when those pages are unreachable, the module runs in transparent `aiOnly`
  mode. A search API (Serp/Tavily/Brave) can be added to `companyResearchService` later.
- **URL import** is best-effort SSRF-hardened (DNS-preflight + redirect re-validation) but does not
  pin resolved IPs for the actual connection (TOCTOU DNS rebinding) — acceptable at current scale.
- **Interview-history evidence** in the skill model accepts a signal hook; mining past session data
  automatically is future work.
- **Rate limiting** is in-memory (single-instance). Use Redis for horizontal scaling.
- **Dark theme**: the suite matches the app's existing light theme only.
- **E2E/unit coverage for the frontend** is manual + build-gated; backend logic has node:test units.
- DOCX/PDF extraction relies on mammoth/pdf-parse text layer (scanned PDFs with no text layer are
  rejected with a clear error).
