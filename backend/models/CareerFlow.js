const mongoose = require("mongoose");

// One run of the guided Career Intelligence flow:
//   Step 1 Skill Analyzer (resume) → Step 2 JD Decoder → Step 3 Skill Gap Radar
//   → Step 4 Company Intelligence → Step 5 Preparation plan.
//
// The flow document is the single source of truth for the UI stepper: each
// step stores a reference to its saved artifact plus the computed numbers that
// downstream steps depend on, so revisiting a flow resumes exactly where the
// user stopped.

const matchedSkillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: "Tools and Technologies" },
    isCore: { type: Boolean, default: true },
    requiredProficiency: { type: Number, min: 0, max: 5, default: 3 },
    currentProficiency: { type: Number, min: 0, max: 5, default: 0 },
    gap: { type: Number, min: 0, max: 5, default: 0 },
    matched: { type: Boolean, default: false },
    confidence: { type: Number, min: 0, max: 100, default: 0 },
    evidenceSource: { type: String, default: "none" },
    verified: { type: Boolean, default: false },
    learningPriority: { type: Number, min: 0, max: 100, default: 0 },
    note: { type: String, default: "" },
    resourcePlan: {
      topics: { type: [String], default: [] },
      exercises: { type: [String], default: [] },
      miniProject: { type: String, default: "" },
      interviewQuestions: { type: [String], default: [] },
      estimatedHours: { type: Number, default: 0 },
      milestones: { type: [String], default: [] },
    },
  },
  { _id: false }
);

const questionBankSchema = new mongoose.Schema(
  {
    technical: { type: [String], default: [] },
    hr: { type: [String], default: [] },
    company: { type: [String], default: [] },
    basedOnResume: { type: [String], default: [] },
    systemDesign: { type: [String], default: [] },
    toAskInterviewer: { type: [String], default: [] },
    behaviourNotes: { type: [String], default: [] },
  },
  { _id: false }
);

const planTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    type: {
      type: String,
      enum: ["learn", "practice", "project", "mock", "review", "research"],
      default: "learn",
    },
    skill: { type: String, default: "" },
    estimatedMinutes: { type: Number, default: 45 },
    resourceHint: { type: String, default: "" },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    // Set when the user rewrites the description: their text must never be
    // overwritten by AI enrichment or by a plan regeneration.
    userEdited: { type: Boolean, default: false },
  },
  { _id: true }
);

const planDaySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true },
    date: { type: String, default: "" },
    phase: { type: String, default: "foundation" },
    phaseLabel: { type: String, default: "" },
    focus: { type: String, default: "" },
    tasks: [planTaskSchema],
    totalMinutes: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    progress: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const flowSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, default: "" },
    status: {
      type: String,
      enum: ["in_progress", "completed", "archived"],
      default: "in_progress",
    },
    currentStep: { type: Number, min: 1, max: 5, default: 1 },
    completedSteps: { type: [Number], default: [] },

    // --- Step 1: resume + self skill analysis ---
    resumeProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ResumeProfile",
      default: null,
    },
    skillAnalysis: {
      readiness: { type: Number, default: 0 },
      summary: { type: String, default: "" },
      standoutSkills: { type: [String], default: [] },
      improvementAreas: { type: [String], default: [] },
      careerTrajectory: { type: String, default: "" },
      atsScore: { type: Number, default: 0 },
      atsActions: { type: [String], default: [] },
      suggestedRoles: { type: [String], default: [] },
      profileStrength: { type: Number, default: 0 },
      analysedAt: { type: Date, default: null },
      aiEnriched: { type: Boolean, default: false },
    },

    // --- Step 2: JD ---
    jd: {
      jobAnalysis: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "JobAnalysis",
        default: null,
      },
      jobTitle: { type: String, default: "" },
      companyName: { type: String, default: "" },
      location: { type: String, default: "" },
      experienceRequirement: { type: String, default: "" },
      // Kept on the flow snapshot as well as on JobAnalysis so the Step 2 UI
      // stays accurate after a page reload without re-running the decode.
      workArrangement: { type: String, default: "" },
      employmentType: { type: String, default: "" },
      complexityScore: { type: Number, default: 0 },
      requiredCount: { type: Number, default: 0 },
      preferredCount: { type: Number, default: 0 },
      keyRequirements: { type: [String], default: [] },
      hiddenRequirements: [
        { text: String, explanation: String, _id: false },
      ],
      decodedAt: { type: Date, default: null },
    },

    // --- Step 3: skill gap radar ---
    gapAnalysis: {
      readiness: { type: Number, default: 0 },
      matchRate: { type: Number, default: 0 },
      coverage: {
        total: { type: Number, default: 0 },
        matched: { type: Number, default: 0 },
        missing: { type: Number, default: 0 },
        requiredTotal: { type: Number, default: 0 },
        requiredMatched: { type: Number, default: 0 },
      },
      experienceFit: {
        requiredYears: { type: Number, default: 0 },
        candidateYears: { type: Number, default: 0 },
        met: { type: Boolean, default: null },
        explanation: { type: String, default: "" },
      },
      educationFit: {
        required: { type: String, default: "" },
        candidate: { type: String, default: "" },
        met: { type: Boolean, default: null },
        explanation: { type: String, default: "" },
      },
      skills: [matchedSkillSchema],
      mustLearn: { type: [String], default: [] },
      quickWins: { type: [String], default: [] },
      strengths: { type: [String], default: [] },
      extras: { type: [String], default: [] },
      categories: [
        {
          name: String,
          currentAvg: Number,
          requiredAvg: Number,
          gapAvg: Number,
          skillCount: Number,
          _id: false,
        },
      ],
      summary: { type: String, default: "" },
      analysedAt: { type: Date, default: null },
      aiEnriched: { type: Boolean, default: false },
    },

    // --- Step 4: company intelligence ---
    company: {
      research: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CompanyResearch",
        default: null,
      },
      companyName: { type: String, default: "" },
      website: { type: String, default: "" },
      researchStatus: { type: String, default: "" },
      overview: { type: String, default: "" },
      mission: { type: String, default: "" },
      products: { type: [String], default: [] },
      values: { type: [String], default: [] },
      techStack: [
        { name: String, evidence: String, verified: Boolean, _id: false },
      ],
      cultureSignals: { type: [String], default: [] },
      recentSignals: [
        { claim: String, sourceType: String, sourceIndex: Number, _id: false },
      ],
      interviewProcess: [
        { round: String, likelihood: String, rationale: String, _id: false },
      ],
      likelyTopics: { type: [String], default: [] },
      sources: [
        {
          title: String,
          url: String,
          type: String,
          fetchedAt: Date,
          _id: false,
        },
      ],
      qaPreparation: { type: [Object], default: [] },
      targetInterviewDate: { type: Date, default: null },
      researchedAt: { type: Date, default: null },
      aiEnriched: { type: Boolean, default: false },
    },

    // --- Step 5: preparation plan ---
    preparation: {
      plan: [planDaySchema],
      questionBank: questionBankSchema,
      totalHours: { type: Number, default: 0 },
      requestsDays: { type: Number, default: 7 },
      hoursPerDay: { type: Number, default: 2 },
      targetInterviewDate: { type: Date, default: null },
      phases: [{ key: String, label: String, detail: String, days: [Number], _id: false }],
      checklist: { type: [String], default: [] },
      completionPercentage: { type: Number, min: 0, max: 100, default: 0 },
      generatedAt: { type: Date, default: null },
      regeneratedCount: { type: Number, default: 0 },
      aiEnriched: { type: Boolean, default: false },
    },

    // Token usage per AI step (cost visibility), keyed by step name.
    usage: { type: Object, default: {} },
    stale: { type: Boolean, default: false },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

flowSchema.index({ user: 1, updatedAt: -1 });

flowSchema.methods.recomputeProgress = function recomputeProgress() {
  let total = 0;
  let done = 0;
  for (const day of this.preparation?.plan || []) {
    day.progress = day.tasks.length
      ? Math.round((day.tasks.filter((t) => t.completed).length / day.tasks.length) * 100)
      : 0;
    day.completed = day.tasks.length > 0 && day.tasks.every((t) => t.completed);
    total += day.tasks.length;
    done += day.tasks.filter((t) => t.completed).length;
  }
  this.preparation.completionPercentage = total ? Math.round((done / total) * 100) : 0;
  return this.preparation.completionPercentage;
};

module.exports = mongoose.model("CareerFlow", flowSchema);
