# Product Design Document (PDD) v1 — Gamified AI Career Platform (Additive & Backward-Compatible)

> **Scope**: Redesign and extend the existing *Interview Prep AI* app into a modern gamified AI Career Platform. **No existing feature will be removed, rewritten, or broken.** All new functionality is additive and must remain backward compatible with current routes and collections.

---

## 0) Executive Summary
This PDD defines a premium, addictive gamified experience that layers a complete career progression system on top of your existing capabilities:

- **Interview Prep sessions** (existing): now become **missions, quests, timed rounds, and boss fights**.
- **Career assistant modes** (existing): now become **Career City buildings**, gated by progression.
- **AI Coach** (new additive): converts existing AI outputs and HR evaluations into a consistent **score breakdown + improvement plan**, then awards **XP/coins/badges**.
- **Progression & reward economy** (new additive): XP/levels/coins/streaks/daily+weekly+monthly missions, skill trees, company unlocks, season pass, treasure chests.
- **Leaderboards** (new additive): ranked ladders powered by HR conversation performance and mission completions.

The platform is designed for **1M+ users**, **thousands of concurrent AI calls**, and future scaling (mobile, voice, multiplayer, subscriptions).

---

## 1) Current Architecture Review (Baseline)

### Strengths
1. **Modular frontend pages** aligned to product “modes”
   - Dashboard, InterviewPrep (sessions), CareerAssistant hub pages.
2. **Backend route organization**
   - Auth, sessions, questions, career assistant endpoints.
3. **Persisted learning artifacts**
   - Sessions + questions + notes + pins already stored in MongoDB.
4. **AI generation uses JSON-first handling**
   - `generateInterviewQuestions` and `generateConceptExplanation` enforce JSON parsing patterns.
5. **Stateful HR interviewer conversation**
   - `CareerAssistantConversation` stores ordered Q/A + evaluation for multi-turn flow.

### Weaknesses / Gaps
1. **No user progression primitives**
   - No XP/coins/streak/missions/reward economy exists.
2. **No standardized scoring model across assistants**
   - AI outputs are saved as flexible objects; HR evaluation isn’t normalized for leaderboards.
3. **No activity/event log abstraction**
   - To award rewards consistently, you need a unified notion of “actions that earn points”.
4. **No profile caching model**
   - `UserContext` fetches profile only; progression data won’t fit without dedicated endpoints.
5. **Navigation IA is currently minimal**
   - New IA must be additive without breaking existing routes.

---

## 2) New Product Vision (Additive Layer)

### 2.1 Product Identity
**Interview Quest** — *Your AI-powered career progression system.*

- Combines **practice depth** (LeetCode-like structure)
- with **learning missions** (Duolingo loop)
- and **professional career coaching** (LinkedIn Learning + Notion-style progress artifacts)
- with **ranked competition** (interviewing.io vibe)
- and **social proof & portfolios** (GitHub contributions metaphor).

### 2.2 Core Philosophy
1. **Practice beats content**: every screen leads to an action.
2. **Progress is visible and earned**: XP, streaks, upgrades, unlocked content.
3. **AI is a sparring partner**: coaching produces structured feedback.
4. **Career is a journey of systems**: skill trees + company unlocks + city buildings.

---

## 3) User Journey

### 3.1 End-to-End Journey
1. **Onboarding** (additive page/flow)
   - Choose target role, current level, skill focus tags.
   - Establish progression baseline.
2. **First daily mission**
   - Mission card selects the best existing mode: InterviewPrep session or one of assistant modes.
3. **Quest execution**
   - Users do timed rounds and/or boss fights.
4. **AI Coach results + reward claim**
   - Scores, improvement suggestions, XP, coins, badges, chest unlock.
5. **Career City expansion**
   - Completed missions upgrade buildings and unlock new modes/companies.
6. **Leaderboard ladder**
   - HR rounds (ranked interviews) update a ladder for that season.

### 3.2 User Journey Diagram (ASCII)
```
[Onboarding]
     |
     v
[Daily Mission Card] --> (select best mode)
     |                         |
     v                         v
[Quest Runner]           [Career City Building]
     |                         |
     v                         v
[AI Coach Results] <------- [Reports/Conversations]
     |
     v
[Reward Claim + Level Up]
     |
     v
[Skill Tree + Company Unlock]
     |
     v
[Leaderboards / Season Pass]
```

---

## 4) Information Architecture (Redesign, Additive)
We keep existing routes functioning, but add a **new navigation framework** that can coexist:

- Existing routes remain:
  - `/dashboard`
  - `/interview-prep/:sessionId`
  - `/career-assistant/*`
- New additive routes recommended:
  - `/progress`
  - `/achievements`
  - `/leaderboards`
  - `/rewards`
  - `/profile`
  - `/career-city`
  - `/interview-missions/:missionId`
  - `/company/:companyKey`

### 4.1 Navigation Diagram (ASCII)
```
                 ┌──────────────────────────┐
                 │  Top / Side Navigation   │
                 │                           │
                 │  Career City     Profile   │
                 │  Missions        Progress  │
                 │  Interview Coach Achievements│
                 │  Leaderboards    Rewards   │
                 │                           │
                 └──────────┬───────────────┘
                            |
                            v
                    [Additive pages]

Existing pages remain accessible:
/dashboard, /interview-prep/:id, /career-assistant/*
```

### 4.2 Navigation IA by Destination
- **Dashboard** (existing): upgraded into a city/mission hub (additive UI, still showing sessions)
- **Interview Flow** (existing session pages): presented as mission runner
- **Career Assistant** (existing modes): mapped to City buildings and mission types
- **Profile** (new): progression snapshot + contributions calendar
- **Progress** (new): XP/levels, skill tree, company unlocks
- **Achievements** (new): badges, titles, milestones
- **Leaderboards** (new): season rankings
- **Rewards** (new): coins, chests, season pass
- **Settings** (new/additive): energy preferences, notifications, privacy

---

## 5) Gamification System (Complete Design)

### 5.1 Design Goals
- Make practice feel **inevitable** daily.
- Provide **clear progression** with low cognitive load.
- Ensure gamification logic is **consistent** across existing features.
- Keep reward awarding deterministic enough for fairness.

---

## 5.2 Core Systems Overview

### 5.2.1 XP (Experience Points)
**Why**: provides the primary progression backbone.

**What problem**: without XP, users don’t feel cumulative progress across modes.

**Engagement improvement**:
- Levels drive daily motivation.
- XP bars create “almost there” completion moments.

**Integration**:
- Award XP when:
  - session created
  - questions pinned/notes added
  - AI explanation generated
  - HR interview rounds completed
  - resume/project/career advisor reports reviewed

#### XP Flow Diagram (ASCII)
```
[User Action]
  - complete mission
  - answer HR round
  - generate explanation
        |
        v
[Event Log (Additive)]
        |
        v
[XP Engine]
        |
        v
[User Progress Update]
        |
        v
[AI Coach Summary + Level Up UI]
```

### 5.2.2 Levels
**Why**: provides long-term narrative growth.

**Problem solved**: prevents “flat” usage; gives meaning.

**Engagement**: unlocks buildings/companies and skill tree nodes.

**Integration**:
- Levels computed from cumulative XP (server-side).

### 5.2.3 Coins (Soft Currency)
**Why**: enables a reward economy without real money.

**Problem**: XP alone doesn’t create “collecting” or trade-offs.

**Engagement**:
- Coins spend on chest rerolls, cosmetic titles, or extra attempts.

**Integration**:
- Coins are awarded alongside XP.

### 5.2.4 Energy System (Optional, recommended for MVP later)
**Why**: creates session pacing and “resource planning”.

**Problem**: without constraints, users burn out or game the system.

**Engagement improvement**:
- Energy regenerates → encourages daily return.

**Integration**:
- Wrap quest attempts in energy checks.

### 5.2.5 Streaks
**Why**: habit formation.

**Problem**: users forget daily practice.

**Engagement**:
- Streak multipliers on XP.

**Integration**:
- Track per user timezone; reward daily missions completion.

### 5.2.6 Daily Rewards
**Why**: immediate gratification.

**Problem**: users need a “reason to open app today”.

**Engagement**:
- Daily check-in with small, consistent rewards.

**Integration**:
- Daily reward claim uses existing auth; new endpoint/DB.

### 5.2.7 Daily Missions / Weekly Missions / Monthly Challenges
**Why**: structured goals.

**Problem**: random usage doesn’t teach systematically.

**Engagement**:
- Missions are tailored to skill tags and progression.

**Integration**:
- Mission types map to existing features:
  - Interview mission → uses InterviewPrep (session/questions)
  - Coach mission → uses AI explanation generation
  - Resume mission → uses resume reviewer
  - Project mission → uses project reviewer
  - HR ranked mission → uses HR conversation

### 5.2.8 Badges, Achievements, Titles
**Why**: identity & pride.

**Problem**: no visible accomplishments.

**Engagement**:
- Badge unlock animations + profile badge display.

**Integration**:
- Achievements computed from event logs.

### 5.2.9 Skill Trees
**Why**: converts practice into a learning map.

**Problem**: current app doesn’t link questions to skills.

**Engagement**:
- Unlocking nodes creates curiosity.

**Integration**:
- Skills derived from mission context (role/topic focus).

### 5.2.10 Company Unlocks
**Why**: aspirational pathway.

**Problem**: users want a target.

**Engagement**:
- Company-specific company-mode content and difficulty.

**Integration**:
- Company unlocks gated by progression + skill nodes.

### 5.2.11 Season Pass
**Why**: time-based retention.

**Problem**: long-term drift.

**Engagement**:
- Seasonal questlines + exclusive cosmetics.

**Integration**:
- Weekly challenge adds progress; monthly resets.

### 5.2.12 Treasure Chests + Reward Economy
**Why**: “loot” moment.

**Problem**: rewards become repetitive unless packaged.

**Engagement**:
- Chest opening animations + surprise rarity.

**Integration**:
- Chest contents derived from coin/XP thresholds.

### 5.2.13 Combo System
**Why**: reward mastery consistency.

**Problem**: streak reward alone isn’t enough.

**Engagement**:
- Combos for skill-linked actions (e.g., pin + note + explanation on same skill).

**Integration**:
- Combo engine reads consecutive event sequences.

### 5.2.14 Special Events
**Why**: periodic novelty.

**Problem**: seasonal change needed to avoid stagnation.

**Engagement**:
- Limited-time missions, boss fights, themed badges.

**Integration**:
- Event calendar stored server-side.

---

## 6) Progression Ladder (Example Level System)

> Designed as a narrative ladder. Unlocks are additive to current content and mapped to skill trees + company mode.

### 6.1 Ladder
```
Beginner
  ↓
Student
  ↓
Intern
  ↓
Junior Engineer
  ↓
Software Engineer
  ↓
Senior Engineer
  ↓
Tech Lead
  ↓
Architect
  ↓
CTO
```

### 6.2 Level Unlocks (what changes at every tier)

#### Beginner (0–199 XP)
- Why: first onboarding motivation
- Unlocks:
  - Starter Quest (1 daily mission type)
  - Basic skill tree visibility
  - “Practice Relics” chest tier (common)

#### Student (200–599 XP)
- Unlocks:
  - Daily Missions (choose between 2 modes)
  - Skill tree node #1–3
  - Pin/Note mastery badges (new additive)

#### Intern (600–1199 XP)
- Unlocks:
  - Weekly Missions
  - Coaching scorecards accessible after missions

#### Junior Engineer (1200–2399 XP)
- Unlocks:
  - Timed rounds (mission format)
  - Combo system enabled (skill-tag sequences)

#### Software Engineer (2400–3999 XP)
- Unlocks:
  - Company Unlocks (early set)
  - Treasure chests rare tiers unlocked

#### Senior Engineer (4000–5999 XP)
- Unlocks:
  - Ranked HR ladder (seasonal)
  - Boss fights (multi-stage missions)

#### Tech Lead (6000–8999 XP)
- Unlocks:
  - Skill tree advanced nodes
  - Season pass premium track (still additive)

#### Architect (9000–12999 XP)
- Unlocks:
  - Company Mode depth (system design themes)
  - Advanced feedback loop: “improvement suggestions v2”

#### CTO (13000+ XP)
- Unlocks:
  - Meta career achievements
  - City district upgrades and title cosmetics

---

## 7) UX Wireframes & Flows (ASCII)

### 7.1 New Dashboard Wireframe (ASCII)

> Additive: keeps showing sessions/cards, but reorganizes the dashboard into missions + city.

```
┌───────────────────────────────────────────────────────┐
│  Interview Quest  |  Search (additive)  |  avatar   │
├───────────────────────────────────────────────────────┤
│  CITY STATUS (top)                                   │
│  [Energy] [Streak] [Level Badge] [Season %]         │
├───────────────────────────────────────────────────────┤
│  DAILY MISSION (left)        |  QUICK ACTIONS       │
│  ┌───────────────┐         ┌──────────────────────┐│
│  │ Mission Card   │         │ Resume Lab          ││
│  │ - Skill: SD     │         │ HR Round            ││
│  │ - Format: Boss  │         │ Project Viva       ││
│  │ - Reward: XP++  │         └──────────────────────┘│
│  └───────────────┘         │ Create Session (existing)│
│  [Start Mission] [Details] │ [Open Career Assistant]│
│  ───────────────────────────┤
│  CAREER CITY (center/right)│
│  ┌─────────────────────────┐
│  │  • Resume Lab (locked?) │
│  │  • Interview Arena      │
│  │  • HR Office            │
│  │  • Project Lab         │
│  └─────────────────────────┘
│
│  SESSION RECENT (existing) │
│  [Session cards as today]
└───────────────────────────────────────────────────────┘
```

**Section explanations**:
- **City Status**: replaces “random stats” with mission-relevant indicators.
- **Daily Mission**: the new primary CTAs.
- **Quick Actions**: shortcuts to existing Career Assistant modes.
- **Career City**: narrative mapping of assistants to buildings.
- **Session Recent**: preserves current workflow visibility.

### 7.2 Interview Flow Redesign — Missions, Boss Fights, Ranked Rounds

#### Interview Flow Diagram
```
[Mission Select]
      |
      v
[Quest Runner UI]
  - timer (optional)
  - ranked mode (HR ladder)
  - staged questions
      |
      v
[AI Coach Scoring]
      |
      v
[Reward + progression]
```

#### Mission Types (mapping to existing features)
1. **Practice Missions** → InterviewPrep session
2. **Coaching Missions** → generateConceptExplanation
3. **Ranked HR Rounds** → hrStart/hrAnswer conversation
4. **Company Boss Fights** → company-mode overlay using existing assistants

#### UX Flow: Ranked Interview (Boss Round)
- Pre-round screen: timer, expected skill tags, rank tier
- During: staged question prompts (existing HR convo UI used, additive)
- Post: AI Coach score breakdown + ladder update
- Rewards: XP/coins + chest

### 7.3 AI Coach Redesign (post-interview scoring)

#### Coach Score Screen Wireframe (ASCII)
```
┌───────────────────────────────────────────────────────┐
│  Interview Coach — Results                            │
├───────────────────────────────────────────────────────┤
│  Overall Score:  82  ★★★★☆                         │
│  XP Gained:  +240      Coins: +120                  │
├───────────────────────────────────────────────────────┤
│  Score Breakdown                                     │
│  [Technical]   88  bar ██████████                 │
│  [Communication]76 bar ████████                 │
│  [Confidence]  80  bar █████████                 │
│  [Clarity]      84  bar ██████████              │
├───────────────────────────────────────────────────────┤
│  Improvement Suggestions (tailored)                │
│  1) Use structured framework: Problem→Approach... │
│  2) Add 1 tradeoff per answer (conf→clarity)     │
│  3) Provide complexity + edge cases              │
├───────────────────────────────────────────────────────┤
│  Achievements Unlocked                              │
│  - Badge: Pin Mastery I                             │
│  - Title: “Quest Builder”                           │
├───────────────────────────────────────────────────────┤
│  [Open Chest] [Replay Mission] [View Progress]   │
└───────────────────────────────────────────────────────┘
```

**Why**: increases perceived value per action.

**Integration**: coach reads outputs already stored in reports/conversations; awards from event log.

### 7.4 Company Mode Design

#### Company Mode Diagram
```
[Company Hub]
   |
   v
[Company Challenge]
  - Google-style loops
  - Microsoft-style depth
  - Amazon-style tradeoffs
   |
   v
[Ranked Boss Round]
   |
   v
[AI Coach + Unlock progress]
```

#### Companies (initial unlocked set)
- Google, Microsoft, Amazon, Meta, Netflix, Adobe, Oracle, Apple

Unlock gating:
- Level gates first
- Skill-tree gates next (e.g., System Design nodes)
- Seasonal ladder bonus for top-tier companies

### 7.5 Career City (turn assistants into buildings)

#### Career City Diagram (ASCII)
```
                 . . .  District: Interview Arena  . . .
         [Interview Arena] ---- [Skill Tree Portal] ---- [AI Mentor]
                    |
District: Resume & Projects
         [Resume Lab]  [Project Lab]

District: HR & Culture
         [HR Office]

District: Career Center
         [Career Center] [Company Docks]
```

**User flow**:
- Each building shows:
  - locked/unlocked state
  - mission types available
  - historical contribution stats
  - upgrade cost (coins/XP)

### 7.6 Profile Design
#### Profile Wireframe (ASCII)
```
┌───────────────────────────────────────────────────────┐
│ Avatar | Current Level | XP | Streak | Season Rank    │
├───────────────────────────────────────────────────────┤
│  Skills (skill tree summary)                          │
│  Achievements (badges grid)                           │
│  Interview History (mission timeline)                │
│  Contribution Calendar (GitHub-style)               │
│  Statistics (charts: XP, accuracy, notes)          │
├───────────────────────────────────────────────────────┤
│  [Edit Profile] [Settings] [Export Portfolio]       │
└───────────────────────────────────────────────────────┘
```

---

## 8) Data Architecture — Database Changes (Additive Only)

### 8.1 Principles
- Keep existing collections compatible.
- Add new collections for gamification.
- Use event-driven design to compute XP/coins without modifying existing session/report schemas.

### 8.2 New MongoDB Collections (suggested)
1. **`UserProgress`**
   - userId, currentLevel, totalXP, totalCoins, currentEnergy, skillTreeState, companyUnlocks, titles
   - `version` field for schema evolution

2. **`GamificationEventLog`**
   - userId, eventType (MISSION_COMPLETED, HR_ROUND_COMPLETED, PIN_TOGGLED, NOTE_UPDATED, REPORT_REVIEWED, EXPLANATION_GENERATED, SESSION_CREATED)
   - payload pointers (sessionId, questionId, conversationId, reportId)
   - xpDelta, coinDelta, comboId, streakDelta, createdAt

3. **`Mission`**
   - missionId, type (daily/weekly/monthly), skillTags, mappedMode (InterviewPrep / ResumeReviewer / HRInterviewer / etc.)
   - status per user via UserMission

4. **`UserMission`**
   - missionId, userId, status (ACTIVE/COMPLETED/CLAIMED/EXPIRED)
   - progress metrics (attempts, rounds completed)
   - reward snapshot (xp, coins, chestKey)

5. **`Achievement`** (definition catalog)
   - achievementId, name, criteria schema, rarity, badgeId

6. **`UserAchievement`**
   - userId, achievementId, unlockedAt, metadata (score thresholds, mission refs)

7. **`RewardLedger`** (coins economy)
   - userId, transactionId, type (EARN/SPEND), coinDelta, reason, createdAt

8. **`Chest`**
   - chestId, chestType, rarity table, contents rules

9. **`UserChest`**
   - userId, chestId, status, openedAt, contents (coins, items, tokens)

10. **`LeaderboardSeason`**
   - seasonId, name, start/end, leaderboard types

11. **`LeaderboardEntry`**
   - seasonId, userId, metric (rankScore), breakdown (technical/clarity etc.), updatedAt

12. **`Skill`** and **`SkillNode`**
   - definition of nodes and prerequisites

13. **`Company`** and **`CompanyUnlock`**
   - companyKey, difficulty modifiers, unlockedByLevel/minSkillNodes

14. **`XPLog`**
   - optional read-optimized log for charts and contribution calendars

### 8.3 Database Impact (compatibility)
- No changes required to existing `User`, `Session`, `Question`, `CareerAssistantReport`, `CareerAssistantConversation`.
- New tables reference existing documents by ID.
- If later you want to add lightweight fields to `User`, it must be additive and default-safe.

---

## 9) API Architecture — Additive Endpoints (No Code)

> Current endpoints must continue working: `/api/auth/*`, `/api/sessions/*`, `/api/questions/*`, `/api/career-assistant/*`, and `/api/ai/*`.

### 9.1 New API Endpoint Categories

#### 9.1.1 Progress & Profile
- `GET /api/gamification/progress` (returns level, XP, coins, energy, streak)
- `GET /api/gamification/skill-tree` (nodes unlocked + progress)
- `GET /api/gamification/company-unlocks`
- `GET /api/profile/portfolio` (summary: badges, history pointers)

#### 9.1.2 Missions & Daily Rewards
- `GET /api/missions/daily` (mission card data)
- `POST /api/missions/claim` (claim reward for completed mission)
- `GET /api/missions/weekly`
- `GET /api/missions/monthly`

#### 9.1.3 Quests / Boss Battles
- `POST /api/quests/start` (create mission run record)
- `POST /api/quests/complete` (submit completion outcome)
- `GET /api/quests/:questId` (quest runner state)

#### 9.1.4 AI Coach
- `POST /api/coach/score` (compute structured coach scores from report/conversation)
- `GET /api/coach/:scoreId` (coach results)

#### 9.1.5 Leaderboards & Seasons
- `GET /api/leaderboards/seasons` (active seasons)
- `GET /api/leaderboards/:seasonId/top` (top N)
- `GET /api/leaderboards/:seasonId/me`

#### 9.1.6 Rewards & Chests
- `POST /api/rewards/daily-claim`
- `GET /api/rewards/chests`
- `POST /api/rewards/chests/:chestId/open`
- `GET /api/rewards/ledger`

#### 9.1.7 Achievements
- `GET /api/achievements/unlocked`
- `GET /api/achievements/catalog`

### 9.2 How additive integration works with existing endpoints
- Existing flows (session create, pin, note update, AI explanation, HR answers) should additionally call a **reward-awarding abstraction** (implemented in backend as new code) based on event logs.
- No breaking changes to existing request/response contracts.

---

## 10) Component Architecture — Frontend Additive Components
All components are additive; existing components can be reused visually.

### 10.1 Core UI Components
- `MissionCard`
- `DailyRewardCard`
- `QuestRunnerShell`
- `BossBattlePanel`
- `RankedRoundBanner`
- `XPBar`
- `LevelUpModal`
- `ChestOpeningModal`
- `BadgeUnlockedToast`
- `LeaderboardCard`
- `RewardEconomyPanel`
- `SkillTree`
- `CompanyCard`
- `SeasonPassPanel`
- `AchievementCard`

### 10.2 Coach & Scoring Components
- `AICoachResults`
- `ScoreBreakdownGauge`
- `ImprovementSuggestionsList`
- `CoachSummaryHeader`
- `CoachRadarChart` (optional)

### 10.3 Career City Components
- `CityMap`
- `CityBuildingCard`
- `DistrictSelector`
- `BuildingUnlockProgress`

### 10.4 Profile Components
- `ProfileHeader`
- `ContributionCalendar`
- `ProfileSkillsSummary`
- `InterviewHistoryTimeline`

### 10.5 Shared / Layout Components
- `AppNavigation` (new wrapper)
- `SecondaryNavTabs`
- `RewardReceipt` (post-completion)
- `EmptyStateIllustration`

---

## 11) Animations & Micro-interactions (Design Only)

### 11.1 Page transitions
- Keep existing Framer Motion transitions; add consistent animation tokens:
  - `page.enter` (blur+slide)
  - `page.exit` (fade+shrink)

### 11.2 Level up
- XPBar fills → pulse ring around level badge → confetti burst.

### 11.3 Chest opening
- Chest opens with swing animation → reveal rarity tier gradient.

### 11.4 Badge unlocked
- Badge flips in 3D → glow outline.

### 11.5 Mission completed
- Reward receipt slides from bottom with progress ring.

### 11.6 Confetti & visual feedback
- Use limited, non-distracting confetti (only on major unlocks).

---

## 12) Visual System (Color, Typography, Responsive)

### 12.1 Color system
- **Dark mode first** (matches modern professional tone).
- Primary gradient accents mapped to systems:
  - XP/Levels: amber/cyan gradient
  - Missions: violet/fuchsia
  - Coach results: emerald/teal
  - Danger: rose

### 12.2 Typography
- Use a clean sans for readability in dense cards.
- Type scale tokens:
  - H1: 36–44
  - H2: 22–28
  - Body: 14–16
  - Caption: 11–12

### 12.3 Mobile responsiveness
- Mission cards become a vertical stack.
- City map uses scrolling building list (instead of complex grid).
- Bottom navigation (additive) to support mobile.

---

## 13) Reward Economy (Anti-cheat + Fairness)

### 13.1 Ledger-based accounting
- Coins must be updated via ledger transactions.
- XP is additive via event log.

### 13.2 Idempotency
- Mission claim endpoints must be idempotent.
- Use `eventId`/`transactionId` to avoid double awarding.

### 13.3 AI scoring integrity
- Rank score computed from coach scoring schema.
- Store normalized breakdown for leaderboards.

---

## 14) UX Flows (Major Features)

### 14.1 Daily Mission Flow (User Story)
- **Why**: daily engagement.
- **Goal**: user completes 1 mission/day.

**User Story**
- “As a user, when I open the app, I see one clear mission card and can start quickly and know what I’ll gain.”

**UX Flow**
1. Daily mission card appears
2. User taps Start
3. Quest runner loads mapped mode
4. After completion, show AI Coach results
5. Reward receipt appears and user claims

**Expected Backend Changes**
- Create new user daily mission on first daily open (or precomputed)
- Add claim endpoint
- Add event-based XP/coin awarding

**Expected Frontend Changes**
- New mission UI overlay
- Show reward receipt + coach summary

**Database Impact**
- Insert `UserMission`, `GamificationEventLog`, update `UserProgress`

**Risks**
- Double claim awarding
- Inconsistent mission completion definitions

**Mitigations**
- Idempotent claim
- Strict completion criteria with stored state

**Future Scalability**
- Personalized mission selection powered by skill graph

---

### 14.2 Ranked HR Ladder Flow
**User Story**
- “As a user, I want to compete in ranked HR rounds with fair scoring and see my position improve.”

**UX Flow**
1. Ladder banner shown in HR Office building
2. User starts ranked boss round
3. Each answer triggers evaluation
4. Final AI Coach score calculated
5. Ladder updates instantly

**Expected Backend Changes**
- LeaderboardSeason + LeaderboardEntry updates
- Normalized coach score schema

**Expected Frontend Changes**
- Ranked UI wrappers around existing HR pages
- Ladder cards and rank change animations

**Database Impact**
- Store season entry updates

**Risks**
- Scoring drift due to AI variability

**Mitigations**
- Use consistent rubric + scoring schema
- Store rubric version; re-score optionally

**Future Scalability**
- Multiplayer ghost replays and AI benchmarking

---

### 14.3 Career City Building Unlock Flow
**User Story**
- “As a user, I want my Career City to evolve as I practice, so I feel momentum.”

**UX Flow**
1. City shows locked/unlocked buildings
2. When user reaches unlock criteria → building unlock animation
3. Building displays mission types available

**Expected Backend Changes**
- Compute company/building unlocks from progress

**Expected Frontend Changes**
- CityMap UI + building unlock state renderer

**Database Impact**
- Update `UserProgress`, store unlocks in `CompanyUnlock` or `UserBuilding`

**Risks**
- Unlock timing mismatch vs XP events

**Mitigations**
- Unlock computed server-side on event processing

**Future Scalability**
- District expansion with limited seasonal themes

---

## 15) Component-level Integration with Existing Project

### 15.1 Existing endpoints integration points
- When users:
  - create sessions → award small XP
  - generate explanation → reward learning XP
  - pin question → reward knowledge consolidation
  - complete HR answers/rounds → award ranked XP + ladder updates
  - submit resume/project/career advisor → award report-reviewed XP

### 15.2 Backward compatibility strategy
- Do not change existing response payloads.
- Add new endpoints for progress/leaderboards.
- Add additive background processing via new middleware/service.

---

## 16) Expected Backend Changes (High Level, Additive)

### 16.1 New services (conceptual)
- **Event Ingestion Service**: records events whenever existing actions occur
- **XP Engine**: computes XP delta and streak/combos
- **Reward Engine**: coins, chests, daily reward gating
- **Coach Scoring Engine**: normalizes scoring for technical/communication/confidence/clarity
- **Leaderboard Engine**: seasonal scoring rollups

### 16.2 Reusability
- Rubric-driven scoring schema reusable for future voice mode.

---

## 17) Risks & Mitigations

1. **AI output variability affects fairness**
   - Mitigation: consistent rubric schema + rubric versioning + normalization.
2. **Reward double-awarding**
   - Mitigation: idempotent event processing + transactionId/claim state.
3. **Performance cost from many AI calls**
   - Mitigation: caching explanations, rate limits, queue processing (future).
4. **Complexity explosion**
   - Mitigation: MVP limits mission types; incremental rollout.
5. **User trust issues** (AI scoring feels arbitrary)
   - Mitigation: show rubric-based breakdown + improvement suggestions.

---

## 18) Open Questions (Decisions to finalize)
1. **Scoring rubric**: exact weighting for technical vs communication vs confidence vs clarity.
2. **Rank metric**: absolute score vs percentile vs normalized ladder points.
3. **Energy model**: needed in MVP or deferred.
4. **Company Mode mapping**: which mission types correspond to each company theme.
5. **Season length**: 2 weeks vs 4 weeks.
6. **Mobile nav**: bottom nav vs hamburger.

---

## 19) Assumptions
- Existing HR conversation and report outputs can be parsed into structured coach metrics.
- Current app already has consistent user authentication and session ownership checks.
- Additive endpoints will be secured with the existing `protect` middleware.

---

## 20) Recommended Development Order (Scalable Rollout)

### Stage A — Foundation (must-have)
1. **Gamification data model**: create new collections (progress, events, missions)
2. **Event logging**: additive event ingestion tied to existing user actions
3. **XP + coins awarding**: minimal rules (no combo/season yet)
4. **Progress endpoints**: `/progress`, `/rewards` basic

### Stage B — Experience (MVP)
5. **Daily mission card**
6. **Quest runner wrapper** (interview missions map to existing pages)
7. **AI Coach results screen** (score breakdown + suggestions)
8. **Level up and badge unlock UI**

### Stage C — Expansion (Phase 2)
9. Skill trees, company unlocks
10. Leaderboards season scaffolding
11. Treasure chests

### Stage D — Retention systems (Phase 3/4)
12. Weekly/monthly missions
13. Combo system + streak multipliers
14. Season pass + special events
15. Multiplayer/ghosts (future)

---

## 21) MVP vs Nice-to-Have

### MVP (recommended)
- Daily mission system (single mission type + mapped mode)
- XP/coins + level progression
- AI Coach score breakdown + improvement suggestions
- Badge unlocks (limited set)
- Career City landing page (static building unlock states)
- Progress endpoints + UI cards

### Nice-to-have (after MVP)
- Weekly/monthly missions
- Energy system
- Combo system
- Full skill trees and prerequisites graph
- Company-mode depth per company
- Season pass visuals
- Treasure chests rarity system
- Leaderboards ranking UI

---

## 22) Feature Prioritization Matrix (Why/Impact)

1. **AI Coach Results** — high perceived value; enables scoring and rewards.
2. **Daily Missions + XP** — drives daily engagement and habit.
3. **Career City** — narrative wrapper for existing assistants.
4. **Badges/Titles** — identity and shareable pride.
5. **Leaderboards** — social pressure & return.
6. **Skill Trees/Company Unlocks** — long-term retention.

---

## 23) Development Roadmap (Phased + Estimates)

> Estimates are planning-level for a typical small startup team. Complexity assumes server-side event processing and AI scoring normalization.

### Phase 1 (MVP — 4–6 weeks)
**Deliverables**
- `UserProgress` + `GamificationEventLog` collections
- Event ingestion integration points
- `/api/gamification/progress`
- Daily mission endpoint + UI mission card
- XP/coins leveling logic
- AI Coach result screen (compute structured scores)
- Level up modal + badge unlock toast
- Career City landing view (unlock states)

**Complexity**: Medium

**Dev time**: ~4–6 weeks

### Phase 2 (Engagement Expansion — 6–8 weeks)
- Weekly missions
- Skill tree (basic)
- Company unlocks (basic set)
- Treasure chests (simple)
- Leaderboards season scaffolding

**Complexity**: High

**Dev time**: ~6–8 weeks

### Phase 3 (Retention Systems — 8–12 weeks)
- Monthly challenges
- Combo system
- Streak multipliers
- Season pass UI
- Special events calendar

**Complexity**: High

**Dev time**: ~8–12 weeks

### Phase 4 (Scale & Advanced — ongoing)
- Multiplayer mode hooks
- Voice interview simulation
- Guild/friends
- Advanced AI caching and queue processing

**Complexity**: Very High

**Dev time**: ongoing

---

## 24) Future Vision (2–3 years)
1. **Voice + real-time AI interviews**
2. **Multiplayer ladders**: ghost replays, live leaderboards
3. **Personalized career academies** per skill trajectory
4. **Subscription tiers**: advanced scoring, premium company challenges, extra energy
5. **Portfolio publishing**: share “career city achievements” and proof artifacts

---

## 25) Conclusion
This PDD transforms the existing Interview Prep AI app into a scalable, premium gamified career platform by layering a complete progression/reward system and narrative UI (Career City) on top of your already robust interview and coaching capabilities.

All additions are additive/backward compatible:
- Existing routes and data collections remain compatible.
- New logic lives in new collections/endpoints.
- Users experience a cohesive modern “game loop” without breaking current functionality.

