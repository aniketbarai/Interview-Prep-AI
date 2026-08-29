# AI Interview Prep — Setup Steps + End-to-End Flows (Beginner Doc)

> This document teaches a beginner **how to set up the app** and **how the AI-driven features flow** from UI → backend → AI provider → database → UI.

---

## 0) What you are building (in 1 minute)
This project is an AI-powered interview preparation platform.

Main AI features:
- **Interview Coach / Question mode**: AI generates interview-style answers/coaching.
- **Resume review & Project review**: user uploads resume, AI reviews it.
- **Career advisor**: AI gives roadmap and skill gaps.
- **HR Interviewer (multi-turn chat)**: AI asks questions, evaluates answers, then asks the next question.

Core reliability idea:
- The AI is instructed to return **ONLY JSON**.
- Backend parses JSON and sends structured data to the frontend.

---

## 1) Pre-requisites (beginner checklist)
Install:
- Node.js (LTS recommended)
- MongoDB (local or Atlas)
- npm

Create accounts (if needed):
- **OpenRouter / OpenAI-compatible provider**: you need an API key.

Optional but common:
- Firebase (only if you want Google login)
- Brevo (email notifications)

---

## 2) Folder structure you will use
Top level:
- `backend/` → Express server + AI calls + MongoDB models
- `frontend/` → React app (Vite) + UI

---

## 3) Setup backend (Express)
### Step 1: Create backend `.env`
Create a file:
- `backend/.env`

Add at least these:
```env
PORT=5000
MONGO_URI=YOUR_MONGODB_CONNECTION_STRING
JWT_SECRET=YOUR_JWT_SECRET
OPENROUTER_API_KEY=YOUR_OPENROUTER_KEY
```

Notes:
- If `OPENROUTER_API_KEY` is missing, AI features will fail (backend throws an error when AI endpoints are called).

### Step 2: Install dependencies
Run (from project root or by `cd backend`):
```bash
cd backend
npm install
```

### Step 3: Start backend
```bash
npm run server
```

Backend will listen on `http://localhost:5000` (default).

---

## 4) Setup frontend (React)
### Step 1: Create frontend `.env`
Create file:
- `frontend/interview-prep-ai/.env`

Add:
```env
VITE_API_BASE_URL=http://localhost:5000
```

### Step 2: Install dependencies
```bash
cd frontend/interview-prep-ai
npm install
```

### Step 3: Start frontend
```bash
npm run dev
```

Open the displayed local URL in your browser.

---

## 5) Environment variables meaning (simple)
- `MONGO_URI`: where user/session/question data is stored
- `JWT_SECRET`: signs login tokens
- `OPENROUTER_API_KEY`: lets backend call the LLM for JSON outputs
- `VITE_API_BASE_URL`: where the frontend sends API requests

---

## 6) How requests flow (big picture)
Use this mental model:

**UI (React)** → **Axios** → **Express route** → **Controller** → **Service (AI call)** → **LLM** → **JSON parsing** → **MongoDB (when needed)** → **Controller response** → **UI update**

Diagram:
```text
[User action]
   |
   v
[React Page/Component]
   |
   v
[Frontend service (axios)]
   |
   v
[backend/routes/*]
   |
   v
[backend/controllers/*]
   |
   v
[backend/services/*]
   |
   v
[LLM via OpenRouter]
   |
   v
[JSON.parse + safety cleanup]
   |
   v
[MongoDB write/read]
   |
   v
[backend returns JSON]
   |
   v
[UI renders result]
```

---

## 7) AI flows you must teach (step-by-step)

### Flow A — Career Assistant: Interview Coach
**Use case:** user enters a role/experience/subject + a specific question.

1. **Frontend calls backend**
   - Endpoint: `POST /api/career-assistant/interview-coach`
   - Body includes: `role`, `experience`, `subject`, `question`

2. **Express route → controller**
   - File: `backend/controllers/careerAssistantController.js`
   - Controller calls `generateInterviewCoach(...)`

3. **Service builds prompt + calls LLM**
   - File: `backend/services/careerAssistantService.js`
   - It sends:
     - System: “Return ONLY valid JSON.”
     - User: role/experience/subject + question

4. **Backend parses JSON safely**
   - Service does markdown-fence cleanup and extracts `{ ... }`.
   - Then runs `JSON.parse()`.

5. **Backend stores result**
   - Creates a `CareerAssistantReport` document in MongoDB.

6. **Backend sends response to UI**
   - UI renders coaching output.

Key learning point for beginners:
- The LLM output is treated like an API response (structured JSON).

---

### Flow B — Career Assistant: Resume Review (upload)
**Use case:** user uploads resume PDF/DOCX → AI extracts text → reviews.

1. **Frontend uploads file**
   - Endpoint: `POST /api/career-assistant/resume-review`
   - Uses `multipart/form-data` with field name `resume`

2. **Express route uses upload middleware**
   - `uploadResumeMiddleware` populates `req.file.buffer`

3. **Controller checks file exists**
   - If missing: returns 400

4. **Service parses resume to text**
   - `parseResumeToText(fileBuffer, originalFilename)`
   - PDF: uses `pdf-parse`
   - DOCX: uses `mammoth`

5. **Service builds prompt + calls LLM**
   - System: expert resume reviewer, ONLY JSON output
   - User: role/experience/subject + extracted resume text

6. **JSON parsing + MongoDB storage**
   - Stores output in `CareerAssistantReport`.

7. **UI renders report**

Beginner caution:
- Resume extraction can fail if file is not actually PDF/DOCX.

---

### Flow C — Career Assistant: Project Review
**Use case:** user enters project metadata + stack + optional github URL.

1. Frontend → `POST /api/career-assistant/project-review`
2. Controller validates required fields (title, description, stack)
3. Service calls LLM with `projectReviewerPrompt(...)`
4. JSON parsed and stored in `CareerAssistantReport`
5. UI displays review

---

### Flow D — Career Assistant: Career Advisor (roadmap)
**Use case:** user provides role/experience/skills and receives roadmap + gaps.

1. Frontend → `POST /api/career-assistant/career-advisor`
2. Controller calls `generateCareerAdvisor({ role, experience, skills })`
3. Service calls LLM and parses JSON
4. Stored in MongoDB as `CareerAssistantReport`

Important reliability rule:
- The frontend expects certain JSON keys.
- If LLM output keys don’t match, UI may show empty sections.

---

### Flow E — HR Interviewer: Multi-turn chat (stateful)
**Use case:** HR mock interview with evaluation after each answer.

This is the most important flow to teach because it shows how “state” is stored.

#### Part 1: Start HR interview
Endpoint: `POST /api/career-assistant/hr/start`

1. Frontend sends: `role`, `experience`, `subject`
2. Controller calls `generateHrStart(...)`
3. Service generates first HR question + a unique `conversationId`
4. Controller creates a `CareerAssistantConversation` document with:
   - `user` (owner)
   - `mode: "HR Interviewer"`
   - `conversationId`
   - `currentQuestionIndex`
   - `messages[]` containing the first question

#### Part 2: Submit answer
Endpoint: `POST /api/career-assistant/hr/answer`

1. Frontend sends:
   - `conversationId`
   - `userAnswer`

2. Controller finds conversation with:
   - `user: req.user._id`
   - `conversationId`

3. Controller calls `generateHrAnswerEvaluation(...)`
   - Service asks the LLM to evaluate the previous answer
   - Service generates the next question

4. Controller updates stored conversation:
   - updates the message at `previousQuestionIndex` with:
     - `userAnswer`
     - `evaluation`
   - pushes a new message for the next question
   - increments `currentQuestionIndex`

5. Backend returns:
   - evaluation
   - nextQuestion
   - currentQuestionIndex

#### Why this works
- Conversation state is stored in MongoDB.
- Next question generation depends on previous question index + user answer.

---

## 8) Core AI reliability mechanism (must teach)
In `backend/services/careerAssistantService.js`:
- JSON extraction steps:
  1. Remove ```json fences
  2. Remove ``` fences
  3. If extra text exists, slice from first `{` to end
  4. Fix trailing commas before `}` or `]`
  5. `JSON.parse()`

Beginner lesson:
- AI output is not guaranteed to be perfect JSON.
- Safety code reduces failures.

---

## 9) How to verify the setup quickly (smoke tests)
1. Start MongoDB
2. Start backend
3. Start frontend
4. Register/login
5. Call any AI feature:
   - Resume review (upload a small PDF)
   - HR start (then answer one question)

If AI fails immediately:
- Check `backend/.env` includes `OPENROUTER_API_KEY`.

---

## 10) “Teach it in order” lesson plan (recommended)
1. Explain repo structure: frontend vs backend
2. Explain environment variables
3. Explain request flow diagram
4. Teach Flow A (Interview Coach) — simplest non-upload
5. Teach Flow B (Resume Review) — file upload + parsing
6. Teach Flow E (HR Multi-turn) — state stored in MongoDB
7. Teach JSON-only reliability and why parsing exists

---

## 11) Quick cheat sheet: endpoints
- Interview Coach: `POST /api/career-assistant/interview-coach`
- Resume Review: `POST /api/career-assistant/resume-review`
- Project Review: `POST /api/career-assistant/project-review`
- Career Advisor: `POST /api/career-advisor`
- HR Start: `POST /api/career-assistant/hr/start`
- HR Answer: `POST /api/career-assistant/hr/answer`

---

## Final note
The key concept for beginners:
- **AI is used as a deterministic JSON API**.
- Backend controllers/services guarantee structured outputs and persistent conversation state.

