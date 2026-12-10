const mongoose = require("mongoose");

// A single extracted requirement/skill entry produced by the JD Decoder.
const skillItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: "Tools and Technologies" },
    detail: { type: String, default: "" },
  },
  { _id: false }
);

const hiddenRequirementSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const importantRequirementSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    reason: { type: String, default: "" },
  },
  { _id: false }
);

const interviewRoundSchema = new mongoose.Schema(
  {
    round: { type: String, required: true },
    // 'possible' | 'reported' | 'confirmed' — never presented as confirmed company facts.
    likelihood: {
      type: String,
      enum: ["possible", "reported", "confirmed"],
      default: "possible",
    },
    rationale: { type: String, default: "" },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    topic: { type: String, default: "" },
    difficulty: { type: String, default: "medium" },
  },
  { _id: false }
);

const factorSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    value: { type: Number, required: true },
    weight: { type: Number, required: true },
  },
  { _id: false }
);

const jobAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // --- Identity / overview ---
    jobTitle: { type: String, default: "" },
    companyName: { type: String, default: "" },
    department: { type: String, default: "" },
    experienceRequirement: { type: String, default: "" },
    employmentType: { type: String, default: "" },
    location: { type: String, default: "" },
    workArrangement: { type: String, default: "" },

    // --- Raw input ---
    rawJobDescription: { type: String, default: "" },
    inputSource: {
      type: String,
      enum: ["paste", "upload", "url", "manual"],
      default: "paste",
    },
    inputReference: {
      filename: { type: String, default: "" },
      url: { type: String, default: "" },
      // sha256 of title+company+text — powers duplicate-request protection.
      hash: { type: String, default: "", index: true },
    },

    // --- Structured extraction (explicit vs inferred kept separate) ---
    requiredSkills: [skillItemSchema],
    preferredSkills: [skillItemSchema],
    programmingLanguages: { type: [String], default: [] },
    frameworks: { type: [String], default: [] },
    databases: { type: [String], default: [] },
    cloudDevOps: { type: [String], default: [] },
    softSkills: { type: [String], default: [] },
    education: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    responsibilities: { type: [String], default: [] },
    deliverables: { type: [String], default: [] },
    keywords: { type: [String], default: [] },
    hiddenRequirements: [hiddenRequirementSchema],
    inferredInterviewTopics: { type: [String], default: [] },

    // --- Advanced intelligence ---
    complexityScore: {
      score: { type: Number, default: 0 },
      level: { type: String, default: "" },
      explanation: { type: String, default: "" },
      factors: [factorSchema],
    },
    roleCategory: {
      name: { type: String, default: "" },
      explanation: { type: String, default: "" },
    },
    experienceAssessment: {
      level: { type: String, default: "" },
      explanation: { type: String, default: "" },
    },
    mostImportantRequirements: [importantRequirementSchema],
    interviewRounds: [interviewRoundSchema],
    technicalQuestions: [questionSchema],
    hrQuestions: { type: [String], default: [] },
    resumeKeywords: { type: [String], default: [] },

    analysisStatus: {
      type: String,
      enum: ["ready", "edited"],
      default: "ready",
    },
    disclaimer: {
      type: String,
      default:
        "Interview rounds, hidden requirements and generated questions are AI-inferred predictions for preparation only — not confirmed company facts.",
    },
    promptVersion: { type: String, default: "" },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

jobAnalysisSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("JobAnalysis", jobAnalysisSchema);
