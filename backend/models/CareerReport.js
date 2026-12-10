const mongoose = require("mongoose");

// Unified Career Intelligence Report. Reports are append-only: regenerating
// bumps `version` and preserves every earlier version (never silently overwrites).
const careerReportSchema = new mongoose.Schema(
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
    skillAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SkillAssessment",
      default: null,
    },
    companyResearch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CompanyResearch",
      default: null,
    },
    roadmap: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PreparationRoadmap",
      default: null,
    },

    title: { type: String, default: "Career Intelligence Report" },
    version: { type: Number, default: 1 },

    reportData: {
      executiveSummary: { type: String, default: "" },
      roleSummary: { type: String, default: "" },
      requiredSkills: { type: [String], default: [] },
      readiness: {
        score: { type: Number, default: 0 },
        explanation: { type: String, default: "" },
      },
      researchSummary: { type: String, default: "" },
      sources: { type: [Object], default: [] },
      possibleRounds: { type: [Object], default: [] },
      technicalQuestions: { type: [String], default: [] },
      hrQuestions: { type: [String], default: [] },
      checklist: { type: [String], default: [] },
      roadmapSummary: { type: [Object], default: [] },
      practiceSessions: { type: [Object], default: [] },
    },

    // Set when one of the source modules is regenerated after this report.
    stale: { type: Boolean, default: false },

    promptVersion: { type: String, default: "" },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

careerReportSchema.index({ user: 1, jobAnalysis: 1, version: -1 });

module.exports = mongoose.model("CareerReport", careerReportSchema);
