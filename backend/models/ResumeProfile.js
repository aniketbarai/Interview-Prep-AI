const mongoose = require("mongoose");

// A resume uploaded/pasted once and reused across every step of the Career
// Intelligence flow. Only the extracted text + derived profile are stored —
// the original file is never persisted.
const skillHitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: "" },
    mentions: { type: Number, default: 0 },
    inSkillsSection: { type: Boolean, default: false },
    inExperience: { type: Boolean, default: false },
    inProjects: { type: Boolean, default: false },
    evidence: { type: String, default: "" },
  },
  { _id: false }
);

const atsCheckSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    status: { type: String, enum: ["pass", "warn", "fail"], default: "warn" },
    detail: { type: String, default: "" },
    weight: { type: Number, default: 1 },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fileName: { type: String, default: "" },
    source: { type: String, enum: ["upload", "paste"], default: "upload" },
    text: { type: String, required: true },
    wordCount: { type: Number, default: 0 },

    profile: {
      name: { type: String, default: "" },
      headline: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      github: { type: String, default: "" },
      portfolio: { type: String, default: "" },
      years: { type: Number, default: 0 },
      yearsFromDates: { type: Number, default: 0 },
      seniority: { type: String, default: "" },
      skills: [skillHitSchema],
      categories: [
        {
          name: String,
          count: Number,
          skills: { type: [String], default: [] },
          _id: false,
        },
      ],
      experience: [
        {
          role: String,
          company: String,
          dates: String,
          _id: false,
        },
      ],
      education: {
        degrees: [{ degree: String, detail: String, _id: false }],
        institution: { type: String, default: "" },
      },
      certifications: { type: [String], default: [] },
      projects: [
        {
          title: String,
          summary: String,
          quantified: Boolean,
          _id: false,
        },
      ],
      achievements: {
        items: { type: [String], default: [] },
        quantified: { type: [String], default: [] },
        quantifiedCount: { type: Number, default: 0 },
      },
      languages: { type: [String], default: [] },
      keywords: { type: [String], default: [] },
      sectionsPresent: { type: [String], default: [] },
    },

    ats: {
      score: { type: Number, default: 0 },
      passed: { type: Number, default: 0 },
      warnings: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
      checks: [atsCheckSchema],
      actions: { type: [String], default: [] },
    },

    profileStrength: {
      value: { type: Number, default: 0 },
      level: { type: String, default: "" },
      factors: [
        {
          label: String,
          value: Number,
          weight: Number,
          _id: false,
        },
      ],
    },
  },
  { timestamps: true }
);

resumeSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("ResumeProfile", resumeSchema);
