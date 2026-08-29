# Technical Design Document (TDD) v1 — Additive Gamified AI Career Platform

> **Non-goals / Constraints (hard)**
- **No redesign of existing architecture**: existing folders, routes, controllers, services, and models must remain.
- **No rewriting existing APIs**: keep payload contracts compatible.
- **Additive only**: all new features added via new folders/files/collections/endpoints.
- **Backward compatible**: existing collections remain compatible; new collections reference existing documents.

---

## SECTION 1 — Current Architecture Mapping (where new features fit)

### 1.1 Frontend mapping (React)
**Folder: `frontend/interview-prep-ai/src/`**

- **Routing / page entry**
  - `src/App.jsx`
    - Existing: defines animated routes for `/dashboard`, `/interview-prep/:sessionId`, `/career-assistant/*`.
    - New (additive): add new routes for progression/gamification pages (e.g., `/progress`, `/missions`, `/profile`, `/rewards`, `/leaderboards`, `/career-city`, `/interview-missions/:id`). Existing routes unchanged.

- **State / auth**
  - `src/context/userContext.jsx`
    - Existing: loads user profile on startup using `API_PATHS.AUTH.GET_PROFILE`.
    - New: keep unchanged; add additive “progress” state retrieval via new endpoints (optionally create a new context `gamificationContext` without touching existing).

- **Existing UI pages to reuse as gamification “content”**
  - `src/pages/Home/Dashboard.jsx`
    - Existing: lists sessions + summary stats.
    - Additive: new UI sections (daily mission card, city overview) on top of existing dashboard content.
  - `src/pages/InterviewPrep/InterviewPrep.jsx`
    - Existing: question list, pinning, notes (pin+note endpoints), explanation drawer.
    - Additive: mission UI wrapper (quest runner shell) and reward receipt after completion criteria.
  - `src/pages/CareerAssistant/CareerAssistantHub.jsx`
    - Existing: entry to assistant modes.
    - Additive: map assistant modes to City buildings, show unlock states.
  - `src/pages/CareerAssistant/pages/*`
    - Existing: Interview Coach / Resume Reviewer / Project Reviewer / Career Advisor / HR pages.
    - Additive: integrate mission completion triggers and AI Coach score extraction screens.

- **Existing services**
  - `src/services/authServices.js`
    - Keep unchanged.
  - `src/services/careerAssistantServices.js`
    - Keep unchanged.
  - Add new service module(s): `src/services/gamificationServices.js`, `src/services/leaderboardServices.js`, `src/services/coachServices.js`, `src/services/companyServices.js`.

- **Existing utilities**
  - `src/utils/apiPaths.js`, `src/utils/axiosInstance.js`
    - Additive: extend with new API paths.
  - `src/utils/helper.js`, `src/utils/uploadImage.js` can be reused.

### 1.2 Backend mapping (Express)
**Folder: `backend/`**

- **Server entry**
  - `backend/server.js`
    - Existing: mounts `/api/auth`, `/api/sessions`, `/api/questions`, `/api/career-assistant`, `/api/ai/*`.
    - New (additive): mount new gamification routes under `/api/gamification`, `/api/missions`, `/api/leaderboards`, `/api/rewards`, `/api/coach`, `/api/skill-tree`, `/api/city`.

- **Auth middleware**
  - `backend/middlewares/authMiddleware.js`
    - Existing: `protect` middleware.
    - New: reuse `protect` for new endpoints.

- **Core existing controllers/services**
  - `backend/controllers/sessionController.js`
    - Existing: creates sessions + fetches/persists.
    - Additive integration points: after session creation, enqueue event ingestion (via service call) to award small XP (without changing response).
  - `backend/controllers/questionController.js`
    - Existing: add questions, pin toggle, note update.
    - Additive: when pin toggled / note updated, record gamification events.
  - `backend/controllers/aiController.js`
    - Existing: AI question generation and explanation generation.
    - Additive: explanation generation event ingestion.
  - `backend/controllers/careerAssistantController.js`
    - Existing: interview coach, resume reviewer, project reviewer, career advisor, HR start/answer.
    - Additive: after generating reports/conversations, record events; optionally compute normalized coach scores in a new AI Coach Engine.

- **Existing models**
  - `backend/models/User.js`
  - `backend/models/Session.js`
  - `backend/models/Question.js`
  - `backend/models/CareerAssistantReport.js`
  - `backend/models/CareerAssistantConversation.js`

- **New additive backend modules**
  - `backend/controllers/gamificationController.js`
  - `backend/controllers/missionController.js`
  - `backend/controllers/coachController.js`
  - `backend/controllers/leaderboardController.js`
  - `backend/controllers/rewardController.js`
  - `backend/services/xpEngine.js`
  - `backend/services/rewardEngine.js`
  - `backend/services/missionEngine.js`
  - `backend/services/leaderboardEngine.js`
  - `backend/services/aiCoachEngine.js`
  - `backend/services/eventIngestionService.js`
  - `backend/services/notificationEngine.js` (optional for future)
  - `backend/middlewares/claimMiddleware.js` (optional additive)
  - `backend/utils/gamification/*` prompt templates for scoring normalization.

### 1.3 Summary: exact fit locations
- **Event ingestion** hooks into existing controllers *after successful operations*.
- **Progress computations** live in new engines and are exposed via new endpoints.
- **AI Coach** uses existing AI outputs stored in `CareerAssistantReport` and `CareerAssistantConversation`, producing standardized score breakdown used for rewards & leaderboards.

---

## SECTION 2 — Folder Structure (after adding gamification)

Below is an additive folder structure aligned to existing conventions.

### 2.1 Updated frontend folder structure
**Existing**: `frontend/interview-prep-ai/src/` (unchanged)

**Add NEW**:
- `frontend/interview-prep-ai/src/pages/Gamification/`
  - `Missions.jsx`
  - `QuestRunner.jsx` (shared shell)
  - `Rewards.jsx`
  - `Achievements.jsx`
  - `Leaderboards.jsx`
  - `Progress.jsx`
  - `Profile.jsx`
  - `CareerCity.jsx`
- `frontend/interview-prep-ai/src/components/Gamification/`
  - `MissionCard.jsx`
  - `DailyRewardCard.jsx`
  - `QuestRunnerShell.jsx`
  - `BossBattlePanel.jsx`
  - `RankedRoundBanner.jsx`
  - `XPBar.jsx`
  - `LevelUpModal.jsx`
  - `ChestOpeningModal.jsx`
  - `RewardReceipt.jsx`
  - `AchievementCard.jsx`
  - `LeaderboardCard.jsx`
  - `SkillTree.jsx`
  - `CompanyCard.jsx`
  - `SeasonPassPanel.jsx`
  - `CityMap.jsx`
  - `CityBuildingCard.jsx`
  - `CoachResults.jsx`
  - `ScoreBreakdown.jsx`
  - `ImprovementSuggestionsList.jsx`
- `frontend/interview-prep-ai/src/services/`
  - `gamificationServices.js`
  - `missionServices.js`
  - `coachServices.js`
  - `leaderboardServices.js`
  - `rewardServices.js`
  - `cityServices.js`
- `frontend/interview-prep-ai/src/context/`
  - `gamificationContext.jsx` (optional but recommended for shared state)

**Existing files to modify (additive changes only)**
- `src/App.jsx`
  - Add new routes (existing routes unchanged)
- `src/utils/apiPaths.js`
  - Add new API path constants
- `src/pages/Home/Dashboard.jsx`
  - Add city/mission UI sections without removing session list

### 2.2 Updated backend folder structure
**Existing**: `backend/` (unchanged)

**Add NEW**:
- `backend/routes/gamificationRoutes.js`
- `backend/routes/missionRoutes.js`
- `backend/routes/coachRoutes.js`
- `backend/routes/leaderboardRoutes.js`
- `backend/routes/rewardRoutes.js`
- `backend/routes/cityRoutes.js`
- `backend/services/eventIngestionService.js`
- `backend/services/xpEngine.js`
- `backend/services/rewardEngine.js`
- `backend/services/missionEngine.js`
- `backend/services/leaderboardEngine.js`
- `backend/services/aiCoachEngine.js`
- `backend/services/notificationEngine.js` (optional)
- `backend/controllers/` new controllers listed above
- `backend/models/`
  - add new gamification models (see DB section)
- `backend/utils/gamification/`
  - rubric schemas, parsing helpers, scoring formatters

**Existing files to modify (additive only)**
- `backend/server.js`
  - mount new routes
- Existing controllers (session/question/ai/careerAssistant)
  - call event ingestion service after successful actions

---

## SECTION 3 — Database Design (every new MongoDB collection)

> Existing collections remain unchanged. New collections are additive and reference existing documents.

### 3.1 `UserProgress`
**Purpose**: fast read model of XP/level/coins/streak and unlock flags.

- Fields
  - `userId: ObjectId (ref User, unique index)`
  - `currentLevel: Number`
  - `totalXP: Number`
  - `currentXPInLevel: Number`
  - `totalCoins: Number`
  - `energy: { current: Number, max: Number, regenAt: Date }` (optional MVP later)
  - `streak: { current: Number, lastClaimDate: Date }` (optional)
  - `seasonProgress: { seasonId: String, points: Number }` (optional)
  - `unlockedSkillNodeIds: [String]` or `[{ nodeId, unlockedAt }]`
  - `unlockedCompanyKeys: [{ companyKey, unlockedAt }]`
  - `titles: [String]` (or `[{ titleKey, unlockedAt }]`)
  - `version: Number`
- Indexes
  - unique: `userId`
  - compound: `seasonProgress.seasonId` + `userId` (if frequent)
- Validation rules
  - non-negative XP/coins
  - energy constraints current<=max
- Growth considerations
  - keep as small, read-optimized document
- Scalability
  - use background recompute jobs later if event replay grows

### 3.2 `GamificationEventLog`
**Purpose**: append-only event stream for awarding XP/coins, deriving achievements.

- Fields
  - `eventId: String (unique)`
  - `userId: ObjectId (ref User)`
  - `eventType: String` (enum)
  - `occurredAt: Date`
  - `source: { controller: String, route: String }`
  - `payloadPointers: { sessionId?, questionId?, reportId?, conversationId?, missionId? }`
  - `xpDelta: Number`
  - `coinDelta: Number`
  - `meta: { rubricVersion?, questType?, difficulty?, rankTier? }`
  - `idempotencyKey: String`
- Indexes
  - `userId + occurredAt`
  - `eventType`
  - unique: `eventId` or `idempotencyKey`
- Validation rules
  - enforce eventType mapping
  - xpDelta/coinDelta integers
- Growth considerations
  - high write volume; use TTL partitioning strategy later
- Scalability
  - partition by time in future via sharding (expected for 1M+ users)

### 3.3 `MissionCatalog`
**Purpose**: define mission types and mapping to existing modes.

- Fields
  - `missionId: String (unique)`
  - `type: daily|weekly|monthly`
  - `format: practice|coaching|ranked|boss`
  - `skillTags: [String]`
  - `mappedMode: InterviewPrep|ResumeReviewer|ProjectReviewer|CareerAdvisor|HRInterviewer|InterviewCoach`
  - `difficulty: Number`
  - `estimatedMinutes`
  - `rewardPlan: { xp: NumberRange, coins: NumberRange, chestChance }`
  - `createdAt/updatedAt`
- Indexes
  - type + difficulty + skillTags
- Validation
  - rewardPlan schema
- Scalability
  - can be managed by admin UI later

### 3.4 `UserMission`
**Purpose**: per-user mission state (active/completed/claimed).

- Fields
  - `userId`
  - `missionId`
  - `status: ACTIVE|COMPLETED|CLAIMED|EXPIRED`
  - `startsAt, completedAt, claimedAt, expiresAt`
  - `attemptCount, completionCriteriaMet: { ... }`
  - `rewardSnapshot: { xpGranted, coinsGranted, chestId? }`
  - `completionPointers: { sessionId?, reportId?, conversationId? }`
  - `idempotencyKey`
  - `createdAt/updatedAt`
- Indexes
  - unique compound: `userId + missionId + status` (or enforce at application level)
  - `userId + status`
  - `expiresAt`
- Scalability
  - small doc count per user/day

### 3.5 `AchievementCatalog` and `UserAchievement`
**Purpose**: define achievements and persist unlocked achievements.

- `AchievementCatalog`
  - `achievementId: String (unique)`
  - `name, description`
  - `criteria: JSON schema reference`
  - `rarity: common|rare|epic|legendary`
  - `badgeKey, titleKey?`
  - `rewardPlan`
- `UserAchievement`
  - `userId, achievementId (compound unique)`
  - `unlockedAt`
  - `sourceEventIds: [String]`
  - `metadata`
- Indexes
  - `userId + achievementId` unique

### 3.6 `RewardLedger`
**Purpose**: coin accounting with EARN/SPEND.

- Fields
  - `transactionId: String (unique)`
  - `userId`
  - `type: EARN|SPEND|ADJUST`
  - `coinDelta`
  - `reason: String`
  - `related: { missionId?, chestId?, xpEventId? }`
  - `createdAt`
- Indexes
  - `userId + createdAt`

### 3.7 `Chest` and `UserChest`
- `Chest`
  - `chestId`, `rarityTable`, `contentsRules`, `validUntil`
- `UserChest`
  - `userId, chestId, status: OPENABLE|OPENED|CONSUMED`
  - `openedAt`
  - `contentsResult: {...}`
  - `sourceEventIds`
- Indexes
  - `userId + status`

### 3.8 `LeaderboardSeason` and `LeaderboardEntry`
- `LeaderboardSeason`
  - `seasonId (string unique)`, `name`, `startAt`, `endAt`, `scoringModelVersion`
- `LeaderboardEntry`
  - `seasonId`, `userId (unique per season)`,
  - `rankScore`, `breakdown: { technical, communication, clarity, confidence }`
  - `updatedAt`
- Indexes
  - `seasonId + rankScore` desc
  - `seasonId + userId` unique

### 3.9 `SkillCatalog`, `SkillNode`, and `UserSkillProgress`
- `SkillCatalog`
  - `skillKey`, `displayName`, `description`
- `SkillNode`
  - `nodeId`, `skillKey`, `levelRequirement`, `prerequisites`, `unlockRewards`
- `UserSkillProgress`
  - `userId`, `nodeId`, `status`, `unlockedAt`
- Indexes
  - `userId + nodeId` unique

### 3.10 `CompanyCatalog` and `CompanyUnlock`
- `CompanyCatalog`
  - `companyKey`, `displayName`, `sector`, `styleTags`, `baseDifficulty`
- `CompanyUnlock`
  - `userId`, `companyKey`, `unlockedAt`, `districtLevel`
- Indexes
  - `userId + companyKey` unique

### 3.11 `CoachScore` (normalized AI Coach results)
**Purpose**: store rubric-based results for leaderboards and history.

- Fields
  - `scoreId: String (unique)`
  - `userId`
  - `source: { reportId?, conversationId? }`
  - `missionId?` or `questId?`
  - `rubricVersion`
  - `scores: { technical, communication, confidence, clarity, overall }`
  - `improvementSuggestions: [String]`
  - `xpGranted, coinsGranted`
  - `computedAt`
- Indexes
  - `userId + computedAt`
  - `source.reportId` and `source.conversationId`

---

## SECTION 4 — Backend Architecture (additive engines & business logic)

### 4.1 High-level module responsibilities

#### Controllers (API layer)
- Accept requests, validate inputs (additive middleware), call services.

#### Services (domain engines)
1. **Event Ingestion Service** (`eventIngestionService.js`)
   - Inputs: event type + pointers + optional derived metrics
   - Writes: `GamificationEventLog`
   - Triggers: XP/coin/achievement update pipeline (sync for MVP; async queue later)

2. **XP Engine** (`xpEngine.js`)
   - Translates events → xpDelta using rewardPlan + streak multipliers
   - Computes `UserProgress` level thresholds
   - Writes: update `UserProgress` and `GamificationEventLog` entries

3. **Reward Engine** (`rewardEngine.js`)
   - Coins awarding and ledger transactions
   - Daily rewards gating and claim idempotency
   - Chest generation

4. **Mission Engine** (`missionEngine.js`)
   - Daily/weekly mission selection
   - Completion criteria resolution (based on mission type)
   - Claim state transitions in `UserMission`

5. **Leaderboard Engine** (`leaderboardEngine.js`)
   - Updates `LeaderboardEntry` on mission/coach completion events
   - Normalizes rankScore from `CoachScore` or rubrics

6. **AI Coach Engine** (`aiCoachEngine.js`)
   - Converts existing AI outputs into structured rubric scoring
   - Generates improvement suggestions (structured)
   - Produces `CoachScore`

7. **Notification Engine** (`notificationEngine.js` optional)
   - Future: email/push for streak/daily reward reminders

### 4.2 Utilities (non-code spec)
- `response parsing helpers`: extract JSON safely (existing pattern in aiController)
- `rubric schema validation`: ensures scoring fields exist and within ranges
- `idempotency keys generator`: safe claim awarding

---

## SECTION 5 — API Design (endpoints only, additive)

> All endpoints use existing `protect` middleware for auth.

### 5.1 Progress & Profile
1. **GET** `/api/gamification/progress`
   - Purpose: return `UserProgress` summary
   - Request: none
   - Response: `{ level, totalXP, xpInLevel, coins, energy?, streak?, seasonProgress? }`
   - Errors: 401 (unauth)

2. **GET** `/api/gamification/skill-tree`
   - Purpose: return skill nodes unlocked + progress
   - Response: `{ skills: [...], unlockedNodes: [...], activePath? }`

3. **GET** `/api/gamification/company-unlocks`
   - Purpose: return unlocked companies and district levels

4. **GET** `/api/profile/portfolio`
   - Purpose: return achievements, interview history pointers, badges

### 5.2 Missions & Daily Rewards
5. **GET** `/api/missions/daily`
   - Purpose: return current daily mission card + status

6. **POST** `/api/missions/claim`
   - Purpose: claim completed mission reward
   - Body: `{ userMissionId or missionId, completionProofPointers? }`
   - Idempotency: `Idempotency-Key` header recommended

7. **GET** `/api/missions/weekly`
8. **GET** `/api/missions/monthly`

### 5.3 Quests / Mission Runner
9. **POST** `/api/quests/start`
   - Purpose: start a quest run record (maps to existing mode)
   - Body: `{ missionId, mappedMode, parameters }`

10. **POST** `/api/quests/complete`
   - Purpose: finalize completion and compute coach results if needed

11. **GET** `/api/quests/:questId`

### 5.4 AI Coach
12. **POST** `/api/coach/score`
   - Purpose: compute normalized rubric score
   - Body: `{ sourceType: report|conversation|payloadPointers, sourceId, rubricVersion }`

13. **GET** `/api/coach/:scoreId`

### 5.5 Leaderboards
14. **GET** `/api/leaderboards/seasons`
15. **GET** `/api/leaderboards/:seasonId/top?limit=50`
16. **GET** `/api/leaderboards/:seasonId/me`

### 5.6 Rewards & Chests
17. **POST** `/api/rewards/daily-claim`
18. **GET** `/api/rewards/chests`
19. **POST** `/api/rewards/chests/:chestId/open`
20. **GET** `/api/rewards/ledger`

### 5.7 Achievements
21. **GET** `/api/achievements/catalog`
22. **GET** `/api/achievements/unlocked`

### 5.8 City / Company Mode
23. **GET** `/api/city/state`
24. **GET** `/api/city/building/:buildingKey`

### 5.9 Versioning
- Add `v1` namespace if desired later; otherwise use additive routes directly.
- Store `rubricVersion` and `scoringModelVersion` to allow model migration.

### 5.10 Rate limits (planning)
- AI coach scoring and chat-like endpoints: restrict by userId.
- Claim endpoints: strict rate limiting per user to avoid replay.
- For AI coach score: add burst + cooldown limits.

---

## SECTION 6 — Frontend Architecture

### 6.1 Pages
- `src/pages/Gamification/Missions.jsx`
- `src/pages/Gamification/QuestRunner.jsx`
- `src/pages/Gamification/Rewards.jsx`
- `src/pages/Gamification/Achievements.jsx`
- `src/pages/Gamification/Leaderboards.jsx`
- `src/pages/Gamification/Progress.jsx`
- `src/pages/Gamification/Profile.jsx`
- `src/pages/Gamification/CareerCity.jsx`

### 6.2 Layouts
- Reuse existing `DashboardLayout` and `CareerAssistantPageLayout`.
- Additive: `AppNavigation` wrapper to include new links without breaking existing Navbar.

### 6.3 Components
- Use the component list from PDD (MissionCard, QuestRunnerShell, CoachResults, ChestOpeningModal, etc.)

### 6.4 Hooks
- `useGamificationProgress()`
- `useDailyMission()`
- `useLeaderboard(seasonId)`
- `useQuest(questId)`
- `useChest(chestId)`

### 6.5 Context / State management
- Additive `gamificationContext.jsx` OR local state + SWR-like pattern.
- Protected routes:
  - Keep existing router structure; add wrappers for new pages.

---

## SECTION 7 — Data Flow (diagrams)

### 7.1 Normalized event → XP → UI update
```
User Action
   |
   v
Existing Feature Controller (e.g., HR Answer / Pin / Explanation)
   |
   v
Event Ingestion Service (additive)
   |
   v
GamificationEventLog (write)
   |
   v
XP Engine + Reward Engine + Achievement Engine
   |
   v
UserProgress / RewardLedger / UserAchievement
   |
   v
Frontend fetches /api/gamification/progress
   |
   v
UI updates (XPBar, LevelUpModal)
```

### 7.2 AI Coach score computation flow
```
Existing report/conversation stored
   |
   v
POST /api/coach/score (additive)
   |
   v
AI Coach Engine
  - rubric normalization
  - suggestions extraction
   |
   v
CoachScore stored
   |
   v
Leaderboard Engine + XP Engine
   |
   v
Reward receipt + ladder update
```

### 7.3 Reward flow (chest)
```
Mission claimed
   |
   v
Reward Engine creates chest
   |
   v
User opens chest
   |
   v
UserChest result stored
   |
   v
Reward receipt + coins ledger update
```

---

## SECTION 8 — Gamification Engine (business rules)

### 8.1 XP calculations
- **Base XP** depends on mission type and difficulty.
- **Multipliers**
  - streak multiplier (optional for MVP2)
  - level-difficulty adjustment (to avoid inflation)
- **Idempotency**
  - XP granted once per eventId/claim transaction.

### 8.2 Coin calculations
- coins are earned in parallel with XP, smaller magnitude than XP.
- coins spent tracked with RewardLedger.

### 8.3 Mission logic
- Mission selection:
  - daily chooses a mission aligned to user skill tags and level.
- Completion:
  - defined per mission format:
    - Practice → session created/updated/pinned enough
    - Coaching → explanation generated + optional follow-up note
    - Ranked → HR rounds completed or mission quest completed criteria
- Claim:
  - claim endpoint finalizes reward snapshot.

### 8.4 Achievement logic
- Achievements triggered by thresholds:
  - first pin, 10 pins, streak days, boss victory score thresholds, etc.
- Each achievement maps to criteria schema evaluated by a dedicated Achievement Resolver (part of event pipeline).

### 8.5 Leaderboard logic
- Use `CoachScore.overall` and mission difficulty as rank score.
- Store `rankScore` and breakdown for transparency.

### 8.6 Streak logic
- Based on user timezone and `claimedAt` date.
- Reset conditions: missed day claim.

### 8.7 Reward system
- Daily reward ladder: day1..dayN with increasing rewards.
- Weekly/monthly: higher rarity chest chances.

### 8.8 Chest system
- Chest rarity from reward plan.
- Chest contents drawn from weighted table.
- Track opened results in `UserChest`.

---

## SECTION 9 — AI Architecture

### 9.1 Prompt templates
Add additive prompt templates in `backend/utils/gamification/`:
- **Coach scoring rubric prompt**
  - Input: existing report/conversation text
  - Output: JSON scores {technical, communication, confidence, clarity, overall} + suggestions

### 9.2 Prompt builder
- Build with rubricVersion and scoring constraints.

### 9.3 OpenRouter integration
- Use existing OpenRouter client pattern from `backend/controllers/aiController.js`.
- Add additive wrapper service for coach scoring.

### 9.4 Response parser
- JSON cleanup + safe parse.
- Enforce score ranges 0..100.

### 9.5 JSON validation
- Validate required fields exist.

### 9.6 Score generator
- If AI returns incomplete output: fallback to conservative scoring and emit monitoring alert.

### 9.7 Retry logic
- Retry on transient failures (rate limit / 5xx).
- Max retries; exponential backoff.

### 9.8 Fallback models
- If primary model fails: use secondary OpenRouter model.

### 9.9 Caching strategy
- Cache coach scoring results per `{sourceId, rubricVersion}` in DB (via CoachScore record).
- Avoid re-scoring when already computed.

---

## SECTION 10 — Performance

### 10.1 Caching
- Progress endpoints should read from `UserProgress` (single doc).
- Leaderboard top lists cached per season window (future).
- AI coach scoring cached by `CoachScore` existence.

### 10.2 Lazy loading
- Heavy pages (SkillTree, Leaderboards) should fetch on visibility.

### 10.3 Pagination
- Ledger and leaderboards list: cursor/limit.

### 10.4 Database indexing
- Ensure indexes:
  - `GamificationEventLog.userId + occurredAt`
  - `UserChest.userId + status`
  - `LeaderboardEntry.seasonId + rankScore`

### 10.5 API optimization
- Separate “summary” endpoints from “history lists”.

### 10.6 Future queue system
- When AI load increases:
  - use background jobs for coach scoring and mission reward computation

---

## SECTION 11 — Security

### 11.1 JWT
- Existing `protect` is used.

### 11.2 Rate limiting
- Additive middleware for:
  - `/api/coach/score`
  - `/api/rewards/*open`
  - `/api/missions/claim`

### 11.3 Input validation
- Additive request validation middleware (Zod/other) recommended, but no code now.

### 11.4 Prompt injection prevention
- For coach scoring: sanitize any user-submitted text and enforce strict rubric output format.

### 11.5 File upload security
- Existing resume upload remains; ensure new features never require new file uploads.

### 11.6 API protection
- Ensure claim/quest endpoints validate that user owns referenced mission/quest.

---

## SECTION 12 — Deployment

### 12.1 Environments
- Local/dev: use `.env` with OPENROUTER + MONGO.
- Staging: separate database.
- Production: scaled resources.

### 12.2 Environment variables (additive)
- `COACH_RUBRIC_VERSION`
- `REWARD_BALANCE_VERSION`
- `OPENROUTER_MODEL_PRIMARY`, `OPENROUTER_MODEL_FALLBACK`
- `EVENT_AWARDING_SYNC_MODE` (sync vs async)

### 12.3 Logging & monitoring
- CorrelationId already exists in server.js.
- Add logs:
  - event ingestion counts
  - reward awarding idempotency failures
  - coach scoring cache hits/misses

### 12.4 Error tracking
- Add structured error reporting around AI JSON parsing.

---

## SECTION 13 — Sprint Plan (5 sprints)

> Assumes small team (1 FE, 1 BE, 1 QA/PM) and additive-only work.

### Sprint 1 — Gamification Foundation (collections + minimal APIs)
- Tasks
  - Create new MongoDB collections: `UserProgress`, `GamificationEventLog`
  - Add new routes: `/api/gamification/progress`
  - Create event ingestion service skeleton + integrate into 2–3 existing actions (pin, session create, explanation generate)
- Dependencies
  - DB connection stable
  - protect middleware works
- Estimated hours
  - BE: 24–32
  - FE: 6–12
- Risk
  - event idempotency mistakes
- Testing
  - unit tests for idempotent event ingestion (planned)
  - manual test awarding XP once

### Sprint 2 — Daily Missions + Leveling + Coach scoring screen (MVP)
- Tasks
  - Add mission catalog + user mission state: `MissionCatalog`, `UserMission`
  - Implement `/api/missions/daily`, `/api/missions/claim`
  - XP + level computation rules and `UserProgress` updates
  - Add additive `CoachScore` computation endpoint `/api/coach/score`
  - FE UI: daily mission card + quest runner wrapper + XPBar + reward receipt
- Dependencies
  - rubric prompt template ready
  - mapping between mission format and existing mode
- Estimated hours
  - BE: 28–40
  - FE: 18–28
- Risk
  - AI coach JSON inconsistency
- Testing
  - scoring validation + fallback behavior
  - claim idempotency tests

### Sprint 3 — Achievements + Skill tree basic + Career City (narrative layer)
- Tasks
  - Add `AchievementCatalog`, `UserAchievement`
  - Implement achievement unlock pipeline in event processing
  - Add `SkillCatalog` + `SkillNode` + `UserSkillProgress` (basic)
  - FE: Career City map with locked/unlocked buildings
- Dependencies
  - achievement criteria definitions
- Estimated hours
  - BE: 20–30
  - FE: 18–24
- Risk
  - skill node unlock logic drift vs XP
- Testing
  - compare event sequences → expected unlocks

### Sprint 4 — Weekly missions + Chests + Leaderboards season v1
- Tasks
  - Add weekly missions endpoint
  - Add `Chest`, `UserChest` + open endpoint
  - Add `LeaderboardSeason`, `LeaderboardEntry`
  - FE: Leaderboards + chest modal
- Dependencies
  - normalized coach score available
- Estimated hours
  - BE: 30–45
  - FE: 20–30
- Risk
  - leaderboard rank score consistency
- Testing
  - deterministic scoring by stored CoachScore

### Sprint 5 — Company unlocks + polish + hardening
- Tasks
  - Add `CompanyCatalog`, `CompanyUnlock`
  - Company Mode mapping from mission types
  - Performance: add indexes, cache hits
  - Security: rate limit + stricter authorization checks
  - UX: animations for level up, badge unlock
- Dependencies
  - progression ladder rules finalized
- Estimated hours
  - BE: 18–30
  - FE: 16–24
- Risk
  - production load from AI coach
- Testing
  - load test plan (future)
  - regression tests for existing routes

---

## SECTION 14 — Implementation Order (feature-by-feature map)

> For each feature: Frontend files, Backend files, Database changes, time/difficulty/priority.

### Feature A: XP/Level/Coins base loop
- Priority: P0
- Goal: show persistent progression
- Frontend
  - `src/pages/Gamification/Progress.jsx`
  - `src/components/Gamification/XPBar.jsx`
  - modify: `src/pages/Home/Dashboard.jsx` (add XP summary section)
- Backend
  - new: `backend/services/xpEngine.js`, `eventIngestionService.js`, `rewardEngine.js`
  - new routes: `backend/routes/gamificationRoutes.js`
- DB
  - add: `UserProgress`, `GamificationEventLog`
- Time: ~10–14 days
- Difficulty: Medium
- Dependencies: event ingestion integration

### Feature B: Daily Missions + Claim flow + Reward receipt
- Priority: P0
- Frontend
  - `src/pages/Gamification/Missions.jsx`
  - `src/components/Gamification/MissionCard.jsx`
  - `src/components/Gamification/RewardReceipt.jsx`
- Backend
  - new: `missionEngine.js`
  - new routes: `backend/routes/missionRoutes.js`
  - controller: `missionController`
- DB
  - add: `MissionCatalog`, `UserMission`, `RewardLedger` (coins)
- Time: ~2–3 weeks
- Difficulty: High
- Dependencies: XP base + mission mapping

### Feature C: AI Coach score breakdown after missions
- Priority: P0
- Frontend
  - `src/components/Gamification/CoachResults.jsx`
  - `src/components/Gamification/ScoreBreakdown.jsx`
- Backend
  - new: `aiCoachEngine.js`, `coachController`
  - endpoint: `/api/coach/score`
- DB
  - add: `CoachScore`
- Time: ~2–3 weeks
- Difficulty: High
- Dependencies: rubric templates

### Feature D: Achievements + Badges + Titles (light)
- Priority: P1
- Frontend
  - `src/pages/Gamification/Achievements.jsx`
  - `src/components/Gamification/AchievementCard.jsx`
- Backend
  - new: `achievement resolver` inside event pipeline
- DB
  - add: `AchievementCatalog`, `UserAchievement`
- Time: ~10–15 days
- Difficulty: Medium
- Dependencies: event log

### Feature E: Career City (visual unlock map)
- Priority: P1
- Frontend
  - `src/pages/Gamification/CareerCity.jsx`
  - `src/components/Gamification/CityMap.jsx`
  - `src/components/Gamification/CityBuildingCard.jsx`
- Backend
  - new: `cityRoutes.js` + service mapping unlocks
- DB
  - add: `CompanyCatalog`, `CompanyUnlock` (if used as building unlock proxy)
- Time: ~1.5–2 weeks
- Difficulty: Medium

### Feature F: Weekly missions, chests, leaderboards
- Priority: P2
- Frontend
  - `Leaderboards.jsx`, `Rewards.jsx`, `ChestOpeningModal.jsx`
- Backend
  - `leaderboardEngine.js`, `rewardEngine.js` enhancements
- DB
  - add: `Chest`, `UserChest`, `LeaderboardSeason`, `LeaderboardEntry`
- Time: ~3–4 weeks
- Difficulty: High

### Feature G: Skill trees + deeper skill-based company unlocks
- Priority: P2
- Frontend
  - `SkillTree.jsx` + `Progress.jsx` integration
- Backend
  - skill unlock logic
- DB
  - add: `SkillCatalog`, `SkillNode`, `UserSkillProgress`
- Time: ~3 weeks
- Difficulty: High

---

## SECTION 15 — Risk Analysis (and mitigations)

### 15.1 Technical Risks
1. **Event idempotency & double-awarding**
   - Mitigation: strict unique idempotency keys and claim idempotency.
2. **AI coach variability causing inconsistent scoring**
   - Mitigation: rubric versioning; normalize output; clamp and validate ranges.
3. **Write-heavy event logs impacting performance**
   - Mitigation: indexes, sharding strategy later; periodic rollups.
4. **Leaderboards recompute complexity**
   - Mitigation: update incremental with stored CoachScore.

### 15.2 AI Risks
1. **JSON parsing failures**
   - Mitigation: strong parser, retry, fallback scoring, store raw outputs for debugging.
2. **Prompt injection in user text**
   - Mitigation: sanitize inputs; enforce instruction hierarchy; validate output schema.

### 15.3 Database Risks
1. **Unbounded growth of event log**
   - Mitigation: TTL or partitioning; rollups into UserProgress.
2. **Index bloat**
   - Mitigation: keep minimal indexes for MVP; monitor query patterns.

### 15.4 Performance Risks
- AI calls can bottleneck.
- Mitigation: cache coach scoring, throttle endpoints, future job queue.

### 15.5 Security Risks
- Unauthorized claim of missions/chests.
- Mitigation: check ownership on every endpoint.

---

## Appendices

### A) Assumptions
- Existing content actions can be mapped to mission completion criteria.
- Coach scoring can be computed from stored reports/conversations.

### B) Open Questions (engineering decision list)
- Exact scoring rubric weights for overall.
- Whether mission claim requires proof pointers or server-side validation.
- Season length and leaderboard reset schedule.

### C) Recommended Development Order (implementation order)
1. Event ingestion + UserProgress
2. Daily mission + claim + XP/coins
3. AI Coach normalized scoring + reward receipt
4. Achievements + Career City
5. Weekly missions + chests + leaderboards
6. Skill trees + company unlock depth

### D) MVP vs Nice-to-Have
- MVP: progress + daily missions + coach scoring + level up + minimal badges + city landing.
- Nice-to-have: energy system, combo system, season pass UI depth, advanced chests rarities.

### E) Future Vision (2–3 years)
- Real-time voice interviews, multiplayer ladders, subscription tiers, and portfolio publishing.

