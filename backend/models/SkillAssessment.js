const mongoose = require("mongoose");

const recommendationSchema = new mongoose.Schema(
  {
    meaning: { type: String, default: "" },
    whyRequired: { type: String, default: "" },
    whatYouLack: { type: String, default: "" },
    learningTopics: { type: [String], default: [] },
    exercises: { type: [String], default: [] },
    miniProject: { type: String, default: "" },
    interviewQuestions: { type: [String], default: [] },
    estimatedHours: { type: Number, default: 0 },
    milestones: { type: [String], default: [] },
  },
  { _id: false }
);

const assessedSkillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "Tools and Technologies" },
    importance: { type: Number, min: 1, max: 5, default: 3 },
    requiredProficiency: { type: Number, min: 0, max: 5, default: 3 },
    currentProficiency: { type: Number, min: 0, max: 5, default: 0 },
    gap: { type: Number, min: 0, max: 5, default: 0 },
    learningPriority: { type: Number, min: 0, max: 100, default: 0 },
    confidence: { type: Number, min: 0, max: 100, default: 0 },
    evidence: { type: String, default: "" },
    evidenceSource: {
      type: String,
      enum: ["selfAssessed", "resume", "interviewHistory", "aiEstimated", "none"],
      default: "none",
    },
    // true only when backed by user self-assessment or real interview results.
    verified: { type: Boolean, default: false },
    recommendation: recommendationSchema,
  },
  { _id: false }
);

const categorySummarySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    currentAvg: { type: Number, default: 0 },
    requiredAvg: { type: Number, default: 0 },
    gapAvg: { type: Number, default: 0 },
    skillCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const factorSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    value: { type: Number, required: true },
  },
  { _id: false }
);

const skillAssessmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    jobAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobAnalysis",
      required: true,
      index: true,
    },

    resumeProvided: { type: Boolean, default: false },
    // Only a trimmed excerpt is kept — full resume lives with the user, not duplicated here.
    resumeExcerpt: { type: String, default: "" },

    skills: [assessedSkillSchema],
    categories: [categorySummarySchema],
    readinessScore: {
      value: { type: Number, min: 0, max: 100, default: 0 },
      explanation: { type: String, default: "" },
      factors: [factorSchema],
    },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    // [{ skill, importance, gap, quadrant }] — deterministic from numbers.
    priorityMatrix: { type: [Object], default: [] },

    // User overrides applied after generation (skill name -> proficiency 0-5).
    selfAssessments: { type: Map, of: Number, default: {} },

    promptVersion: { type: String, default: "" },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

skillAssessmentSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("SkillAssessment", skillAssessmentSchema);
