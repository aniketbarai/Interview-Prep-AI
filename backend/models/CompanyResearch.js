const mongoose = require("mongoose");

const sourceSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
    url: { type: String, required: true },
    // 'official' | 'careers' | 'engineeringBlog' | 'publication' | 'community' | 'aiGenerated'
    type: { type: String, default: "official" },
    publishedAt: { type: String, default: "" },
    fetchedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const findingSchema = new mongoose.Schema(
  {
    claim: { type: String, required: true },
    category: { type: String, default: "general" },
    // 'verified' (traceable to a fetched source) | 'candidateReported' | 'aiPredicted'
    sourceType: {
      type: String,
      enum: ["verified", "candidateReported", "aiPredicted"],
      default: "aiPredicted",
    },
    sourceIndex: { type: Number, default: -1 },
  },
  { _id: false }
);

const techStackItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    evidence: { type: String, default: "" },
    verified: { type: Boolean, default: false },
  },
  { _id: false }
);

const roundSchema = new mongoose.Schema(
  {
    round: { type: String, required: true },
    likelihood: {
      type: String,
      enum: ["possible", "reported", "confirmed"],
      default: "possible",
    },
    rationale: { type: String, default: "" },
  },
  { _id: false }
);

const questionBankSchema = new mongoose.Schema(
  {
    technical: { type: [String], default: [] },
    hr: { type: [String], default: [] },
    company: { type: [String], default: [] },
    resumeBased: { type: [String], default: [] },
    projectBased: { type: [String], default: [] },
    toAsk: { type: [String], default: [] },
  },
  { _id: false }
);

const scorecardItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, default: 0 },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const companyResearchSchema = new mongoose.Schema(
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
      default: null,
      index: true,
    },

    companyName: { type: String, required: true, trim: true },
    companyWebsite: { type: String, default: "" },
    jobTitle: { type: String, default: "" },
    location: { type: String, default: "" },
    targetInterviewDate: { type: Date, default: null },

    overview: {
      industry: { type: String, default: "" },
      businessModel: { type: String, default: "" },
      products: { type: [String], default: [] },
      mission: { type: String, default: "" },
      values: { type: [String], default: [] },
      summary: { type: String, default: "" },
    },
    roleExpectations: { type: [String], default: [] },
    likelyTechnicalTopics: { type: [String], default: [] },
    techStack: [techStackItemSchema],
    findings: [findingSchema],
    sources: [sourceSchema],
    potentialRounds: [roundSchema],
    generatedQuestions: questionBankSchema,
    scorecard: {
      overall: { type: Number, min: 0, max: 100, default: 0 },
      explanation: { type: String, default: "" },
      items: [scorecardItemSchema],
    },

    // 'full' (official sources fetched) | 'partial' | 'aiOnly' (no reliable sources)
    researchStatus: {
      type: String,
      enum: ["full", "partial", "aiOnly"],
      default: "aiOnly",
    },
    disclaimer: {
      type: String,
      default:
        "Predicted rounds and questions are AI-generated preparation aids. Only entries marked as verified are traceable to the listed sources.",
    },
    researchDate: { type: Date, default: Date.now },
    promptVersion: { type: String, default: "" },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

companyResearchSchema.index({ user: 1, createdAt: -1 });
companyResearchSchema.index({ user: 1, companyName: 1, researchDate: -1 });

module.exports = mongoose.model("CompanyResearch", companyResearchSchema);
